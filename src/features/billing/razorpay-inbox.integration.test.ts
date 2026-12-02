import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";
import { getPrisma } from "@/lib/db/client";
import { processRazorpayEvent, storeRazorpayEvent } from "./razorpay-inbox";
import { parseRazorpayEvent } from "./razorpay-event";

const enabled = process.env.RUN_DB_TESTS === "1";
const suffix = randomUUID().replaceAll("-", "");
const externalId = `stale-event-${suffix}`;
const staleCompanyId = `company_stale_${suffix}`;
const staleSubscriptionId = `sub_stale${suffix}`;
const event = parseRazorpayEvent({
  event: "subscription.authenticated",
  created_at: 1795800000,
  payload: {
    subscription: {
      entity: {
        id: staleSubscriptionId,
        plan_id: "plan_U5Eh5Q2s1PLEIx",
        status: "active",
        notes: { companyId: staleCompanyId },
      },
    },
  },
});

describe.skipIf(!enabled)("stale Razorpay events (database)", () => {
  afterAll(async () => {
    await getPrisma().paymentEvent.deleteMany({
      where: { providerEventId: `razorpay:${externalId}` },
    });
  });

  it("does not grant access to a company id that no longer exists", async () => {
    const prisma = getPrisma();
    const inboxId = await storeRazorpayEvent(externalId, event);
    expect(inboxId).not.toBeNull();
    await processRazorpayEvent(inboxId!);

    expect(await prisma.subscription.count({ where: { companyId: staleCompanyId } })).toBe(0);
    expect(await prisma.subscription.count({ where: { providerSubId: staleSubscriptionId } })).toBe(
      0,
    );
  }, 30_000);
});
