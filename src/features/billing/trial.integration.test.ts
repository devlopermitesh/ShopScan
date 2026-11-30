import { createHmac, randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { POST as webhook } from "@/app/api/webhooks/razorpay/route";
import { getPrisma } from "@/lib/db/client";
import { hasAccess } from "./access";
import { cancelSubscription, subscribe } from "./checkout";
import { drainRazorpayInbox } from "./razorpay-inbox";
import type { BillingProvider } from "./razorpay";

const callbacks = vi.hoisted(() => [] as Array<() => Promise<void>>);
vi.mock("next/server", () => ({
  connection: async () => undefined,
  after: (fn: () => Promise<void>) => callbacks.push(fn),
}));
vi.mock("./razorpay", () => ({
  getTestRazorpayConfig: () => ({ webhookSecret: "isolated-fixture-secret" }),
  getRazorpay: () => {
    throw new Error("Unexpected external call");
  },
}));

it.skipIf(process.env.RUN_DB_TESTS !== "1")(
  "recovers a failed signed confirmation and cancels a trial through signed webhooks",
  async () => {
    const db = getPrisma();
    const tag = randomUUID().replaceAll("-", "");
    const subId = "sub_" + tag;
    const planId = "plan_" + tag;
    const company = await db.company.create({ data: { name: "Isolated trial", clerkOrgId: tag } });
    const plan = await db.plan.create({
      data: {
        name: "Test plan",
        code: tag,
        pricePaise: 99900,
        capabilities: { limits: { stores: 5 }, features: { customChannels: false } },
        razorpayPlanId: planId,
        isPublished: true,
      },
    });
    const actor = { companyId: company.id, orgRole: "org:admin" };
    const cancel = vi.fn(async () => undefined);
    const provider: BillingProvider = {
      keyId: "rzp_test_fixture",
      subscriptions: { create: async () => ({ id: subId }), fetch: vi.fn(), cancel },
    };
    const read = () => db.subscription.findUniqueOrThrow({ where: { companyId: company.id } });
    const now = Math.floor(Date.now() / 1000);
    const start = now + 14 * 86400;
    function deliver(event: "authenticated" | "cancelled", valid = true) {
      const body = JSON.stringify({
        event: "subscription." + event,
        created_at: now + (event === "cancelled" ? 1 : 0),
        payload: {
          subscription: {
            entity: { id: subId, plan_id: planId, status: event, start_at: start, paid_count: 0 },
          },
        },
      });
      const signature = createHmac("sha256", valid ? "isolated-fixture-secret" : "wrong")
        .update(body)
        .digest("hex");
      return webhook(
        new Request("http://localhost/api/webhooks/razorpay", {
          method: "POST",
          headers: { "x-razorpay-signature": signature, "x-razorpay-event-id": tag + event },
          body,
        }),
      );
    }
    try {
      await subscribe(actor, plan.id, () => provider);
      expect((await deliver("authenticated", false)).status).toBe(400);
      expect(await db.paymentEvent.count({ where: { providerSubId: subId } })).toBe(0);
      expect(hasAccess({ subscription: await read() })).toBe(false);
      // Simulate a temporary plan mapping error in this fixture only.
      await db.plan.update({ where: { id: plan.id }, data: { razorpayPlanId: null } });
      expect((await deliver("authenticated")).status).toBe(200);
      await callbacks.shift()!();
      const receipt = await db.paymentEvent.findFirstOrThrow({ where: { providerSubId: subId } });
      expect(receipt.processedAt).toBeNull();
      expect(hasAccess({ subscription: await read() })).toBe(false);
      await db.plan.update({ where: { id: plan.id }, data: { razorpayPlanId: planId } });
      await drainRazorpayInbox();
      expect((await read()).status).toBe("TRIALING");
      expect(hasAccess({ subscription: await read() })).toBe(true);
      expect((await deliver("authenticated")).status).toBe(200);
      expect(callbacks).toHaveLength(0);
      expect(await db.paymentEvent.count({ where: { providerSubId: subId } })).toBe(1);

      await cancelSubscription(actor, () => provider);
      await cancelSubscription(actor, () => provider);
      expect(cancel).toHaveBeenCalledExactlyOnceWith(subId, false);
      expect((await read()).status).toBe("TRIALING");
      expect((await deliver("cancelled")).status).toBe(200);
      await callbacks.shift()!();
      const row = await read();
      expect(row.status).toBe("CANCELED");
      expect(hasAccess({ subscription: row }, new Date(start * 1000 - 1))).toBe(true);
      expect(hasAccess({ subscription: row }, new Date(start * 1000))).toBe(false);
    } finally {
      await db.paymentEvent.deleteMany({ where: { providerSubId: subId } });
      await db.subscription.deleteMany({ where: { companyId: company.id } });
      await db.plan.delete({ where: { id: plan.id } });
      await db.company.delete({ where: { id: company.id } });
    }
  },
);
