import { randomUUID } from "node:crypto";
import Razorpay from "razorpay";
import { expect, it } from "vitest";
import { getPrisma } from "@/lib/db/client";
import { cancelSubscription, subscribe } from "./checkout";
import { hasAccess } from "./access";

function isolatedProvider() {
  const database = new URL(process.env.DATABASE_URL!);
  if (
    database.hostname !== "localhost" ||
    database.pathname !== "/billing_test" ||
    !/^\/tmp\/shopscan-billing-[a-zA-Z0-9]+$/.test(database.searchParams.get("host") ?? "")
  ) {
    throw new Error("Use a disposable local billing_test PostgreSQL cluster");
  }
  const keyId = process.env.RAZORPAY_KEY_ID;
  if (!keyId?.startsWith("rzp_test_") || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay Test Mode credentials required");
  }
  return new Razorpay({ key_id: keyId, key_secret: process.env.RAZORPAY_KEY_SECRET });
}

// Opt-in smoke test. Keep the pending fixture for browser authorization until it expires.
it.skipIf(process.env.RUN_RAZORPAY_PROVIDER_TEST !== "1")(
  "resumes one real Test Mode subscription for the isolated company",
  async () => {
    const api = isolatedProvider();
    const db = getPrisma();
    const code = "storescan-test-starter";
    let plan = await db.plan.findUnique({ where: { code } });
    if (!plan) {
      let match;
      for (let skip = 0; ; skip += 100) {
        const page = await api.plans.all({ count: 100, skip });
        match = page.items.find(
          (p) =>
            p.period === "monthly" &&
            p.interval === 1 &&
            p.item.amount === 99900 &&
            p.item.currency === "INR" &&
            /starter/i.test(p.item.name ?? ""),
        );
        if (match || page.items.length < 100) break;
      }
      const remote =
        match ??
        (await api.plans.create({
          period: "monthly",
          interval: 1,
          item: { name: "StoreScan Test Starter", amount: 99900, currency: "INR" },
          notes: { purpose: "StoreScan isolated checkout verification" },
        }));
      plan = await db.plan.create({
        data: {
          code,
          name: "Starter",
          capabilities: { limits: { stores: 5 }, features: { customChannels: false } },
          pricePaise: 99900,
          isPublished: true,
          razorpayPlanId: remote.id,
        },
      });
    }
    const remotePlan = await api.plans.fetch(plan.razorpayPlanId!);
    expect(remotePlan).toMatchObject({
      period: "monthly",
      interval: 1,
      item: { amount: 99900, currency: "INR" },
    });
    const company = await db.company.create({
      data: {
        clerkOrgId: "billing-test-" + randomUUID(),
        name: "StoreScan isolated checkout test",
      },
    });
    const admin = { companyId: company.id, orgRole: "org:admin" };
    expect(await db.subscription.count({ where: { companyId: company.id } })).toBe(0);
    const first = await subscribe(admin, plan.id);
    expect(await subscribe(admin, plan.id)).toEqual(first);
    const remote = await api.subscriptions.fetch(first.subscriptionId);
    expect(remote).toMatchObject({
      status: "created",
      plan_id: plan.razorpayPlanId,
      notes: { companyId: company.id },
    });
    const rows = await db.subscription.findMany({ where: { companyId: company.id } });
    expect(rows).toHaveLength(1);
    expect(hasAccess({ subscription: rows[0] })).toBe(false);
    console.info("Isolated Test Mode subscription", first.subscriptionId);
  },
  60000,
);

const confirmationId = process.env.RAZORPAY_E2E_CONFIRM_SUBSCRIPTION;
it.skipIf(!confirmationId)(
  "verifies the genuine trial receipt, cancels at Razorpay and verifies the cancellation receipt",
  async () => {
    const api = isolatedProvider();
    const db = getPrisma();
    const local = await db.subscription.findUniqueOrThrow({
      where: { providerSubId: confirmationId! },
      include: { company: true, plan: true },
    });
    expect(local.company.clerkOrgId).toMatch(/^billing-test-/);
    const provider = await api.subscriptions.fetch(confirmationId!);
    expect(provider.notes?.companyId).toBe(local.companyId);
    expect(provider.plan_id).toBe(local.plan.razorpayPlanId);

    async function waitForEvent(type: string) {
      await expect
        .poll(
          async () =>
            db.paymentEvent.count({
              where: {
                provider: "razorpay",
                providerSubId: confirmationId!,
                eventType: type,
                processedAt: { not: null },
              },
            }),
          { timeout: 120000, interval: 2500 },
        )
        .toBeGreaterThan(0);
    }
    const row = () => db.subscription.findUniqueOrThrow({ where: { id: local.id } });
    await waitForEvent("subscription.authenticated");
    const trial = await row();
    expect(trial.trialEnd).toBeInstanceOf(Date);
    if (trial.status !== "CANCELED") {
      expect(trial.status).toBe("TRIALING");
      expect(hasAccess({ subscription: trial })).toBe(true);
      await cancelSubscription({ companyId: local.companyId, orgRole: "org:admin" });
    }
    await waitForEvent("subscription.cancelled");
    expect((await api.subscriptions.fetch(confirmationId!)).status).toBe("cancelled");
    const cancelled = await row();
    expect(cancelled.status).toBe("CANCELED");
    expect(cancelled.currentPeriodEnd).toEqual(trial.trialEnd);
    expect(hasAccess({ subscription: cancelled }, new Date(trial.trialEnd!.getTime() - 1))).toBe(
      true,
    );
    expect(hasAccess({ subscription: cancelled }, trial.trialEnd!)).toBe(false);
  },
  300000,
);
