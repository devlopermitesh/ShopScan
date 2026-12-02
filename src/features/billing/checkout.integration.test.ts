import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Company, Plan } from "@/generated/prisma/client";
import type { TenantContext } from "@/lib/auth/context";
import { getPrisma } from "@/lib/db/client";
import { hasAccess } from "./access";
import { cancelSubscription, subscribe } from "./checkout";
import { parseRazorpayEvent } from "./razorpay-event";
import { drainRazorpayInbox, processRazorpayEvent, storeRazorpayEvent } from "./razorpay-inbox";
import type { BillingProvider } from "./razorpay";

const enabled = process.env.RUN_DB_TESTS === "1";
const suffix = Date.now().toString();
const checkoutId = `sub_BillingTest${suffix}`;
const razorpayPlanId = `plan_BillingTest${suffix}`;
const authorizationId = `auth${suffix}`;
const activeId = `active${suffix}`;
const staleId = `stale${suffix}`;

describe.skipIf(!enabled)("Razorpay checkout and inbox with PostgreSQL", () => {
  let company: Company;
  let plan: Plan;
  let admin: TenantContext;
  const now = new Date();
  const seconds = Math.floor(now.getTime() / 1000);
  const startAt = seconds + 14 * 24 * 60 * 60;
  const provider: BillingProvider = {
    keyId: "rzp_test_example",
    subscriptions: {
      create: vi.fn(),
      fetch: vi.fn(),
      cancel: vi.fn(async () => undefined),
    },
  };

  beforeAll(async () => {
    const prisma = getPrisma();
    company = await prisma.company.create({
      data: { clerkOrgId: `billing-it-${suffix}`, name: "Billing example" },
    });
    plan = await prisma.plan.create({
      data: {
        code: `billing-it-${suffix}`,
        name: "Integration plan",
        pricePaise: 99900,
        capabilities: { limits: { stores: 1 }, features: { customChannels: true } },
        isPublished: true,
        razorpayPlanId,
      },
    });
    admin = {
      company,
      companyId: company.id,
      userId: "user_test",
      orgId: company.clerkOrgId,
      orgRole: "org:admin",
      orgSlug: null,
      permissions: ["billing:manage"],
    };
  });

  afterAll(async () => {
    const prisma = getPrisma();
    await prisma.paymentEvent.deleteMany({ where: { providerSubId: checkoutId } });
    if (company) await prisma.subscription.deleteMany({ where: { companyId: company.id } });
    if (plan) await prisma.plan.delete({ where: { id: plan.id } });
    if (company) await prisma.company.delete({ where: { id: company.id } });
  });

  function signedEvent(type: string, createdAt: number, fields: Record<string, unknown>) {
    return parseRazorpayEvent({
      event: `subscription.${type}`,
      created_at: createdAt,
      payload: {
        subscription: {
          entity: {
            id: checkoutId,
            plan_id: razorpayPlanId,
            status: type,
            ...fields,
          },
        },
      },
    });
  }

  it("reserves checkout before calling Razorpay, rejects concurrent creation and reuses the ID", async () => {
    let finish!: (value: { id: string }) => void;
    let signalStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      signalStarted = resolve;
    });
    vi.mocked(provider.subscriptions.create).mockImplementationOnce(() => {
      signalStarted();
      return new Promise((resolve) => {
        finish = resolve;
      });
    });

    const first = subscribe(
      admin,
      plan.id,
      () => provider,
      () => now,
    );
    await started;
    try {
      await expect(
        subscribe(
          admin,
          plan.id,
          () => provider,
          () => now,
        ),
      ).rejects.toMatchObject({ status: 409 });
    } finally {
      finish({ id: checkoutId });
    }
    await expect(first).resolves.toEqual({ keyId: provider.keyId, subscriptionId: checkoutId });
    await expect(
      subscribe(
        admin,
        plan.id,
        () => provider,
        () => now,
      ),
    ).resolves.toMatchObject({ subscriptionId: checkoutId });
    expect(provider.subscriptions.create).toHaveBeenCalledExactlyOnceWith({
      plan_id: razorpayPlanId,
      total_count: 60,
      start_at: startAt,
      expire_by: seconds + 24 * 60 * 60,
      notes: { companyId: company.id, checkoutAttemptId: expect.any(String) },
    });
    const row = await getPrisma().subscription.findUnique({ where: { companyId: company.id } });
    expect(hasAccess({ subscription: row })).toBe(false);
  });

  it("replays a committed receipt left unprocessed after a crash and skips completed deliveries", async () => {
    const authorization = signedEvent("authenticated", seconds, {
      start_at: startAt,
      paid_count: 0,
    });
    const id = await storeRazorpayEvent(authorizationId, authorization);
    expect(id).toEqual(expect.any(String));

    // As if the server exited after returning 200, before 'after' was run.
    expect(await storeRazorpayEvent(authorizationId, authorization)).toBe(id);
    expect(await drainRazorpayInbox()).toMatchObject({ failed: 0 });
    expect(await storeRazorpayEvent(authorizationId, authorization)).toBeNull();
    expect(
      await getPrisma().subscription.findUnique({ where: { companyId: company.id } }),
    ).toMatchObject({
      status: "TRIALING",
      trialEnd: new Date(startAt * 1000),
    });
    await expect(subscribe(admin, plan.id, () => provider)).rejects.toMatchObject({ status: 409 });
  });

  it("preserves the newest subscription state and requests cycle-end cancellation once", async () => {
    const end = startAt + 30 * 24 * 60 * 60;
    const [id, duplicate] = await Promise.all([
      storeRazorpayEvent(
        activeId,
        signedEvent("charged", startAt, { paid_count: 1, current_end: end }),
      ),
      storeRazorpayEvent(
        activeId,
        signedEvent("charged", startAt, { paid_count: 1, current_end: end }),
      ),
    ]);
    expect(duplicate).toBe(id);
    await Promise.all([processRazorpayEvent(id!), processRazorpayEvent(duplicate!)]);
    const old = await storeRazorpayEvent(
      staleId,
      signedEvent("pending", startAt - 1, { paid_count: 0 }),
    );
    await processRazorpayEvent(old!);
    expect(
      await getPrisma().subscription.findUnique({ where: { companyId: company.id } }),
    ).toMatchObject({
      status: "ACTIVE",
      currentPeriodEnd: new Date(end * 1000),
    });

    await cancelSubscription(admin, () => provider);
    await cancelSubscription(admin, () => provider);
    expect(provider.subscriptions.cancel).toHaveBeenCalledExactlyOnceWith(checkoutId, true);
    expect(
      await getPrisma().subscription.findUnique({ where: { companyId: company.id } }),
    ).toMatchObject({
      status: "ACTIVE",
      cancelRequestedAt: expect.any(Date),
    });
  });
});
