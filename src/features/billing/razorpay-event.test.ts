import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  projectSubscriptionEvent,
  subscriptionEvent,
  verifyRazorpaySignature,
} from "./razorpay-event";

const pending = {
  status: "PENDING",
  trialEnd: null,
  currentPeriodEnd: null,
  nextChargeAt: null,
  pastDueSince: null,
  canceledAt: null,
  providerEventAt: null,
  providerPaidCount: 0,
} as const;

function event(type: string, createdAt: number, fields: Record<string, unknown> = {}) {
  return subscriptionEvent.parse({
    event: `subscription.${type}`,
    created_at: createdAt,
    payload: {
      subscription: {
        entity: {
          id: "sub_Test",
          plan_id: "plan_Test",
          status: type,
          ...fields,
        },
      },
    },
  });
}

describe("Razorpay subscription events", () => {
  it("verifies the exact raw bytes and rejects changed or malformed signatures", () => {
    const raw = Buffer.from('{ "amount": 100, "currency": "INR" }\n');
    const signature = createHmac("sha256", "test-hook").update(raw).digest("hex");
    expect(verifyRazorpaySignature(raw, signature, "test-hook")).toBe(true);
    expect(
      verifyRazorpaySignature(Buffer.from(raw.toString().trim()), signature, "test-hook"),
    ).toBe(false);
    expect(verifyRazorpaySignature(raw, "not-hex", "test-hook")).toBe(false);
  });

  it("projects a verified authorization and first charge, and ignores a delayed failed charge", () => {
    const trial = projectSubscriptionEvent(pending, event("authenticated", 100, { start_at: 300 }));
    expect(trial).toMatchObject({ status: "TRIALING", trialEnd: new Date(300_000) });
    const active = projectSubscriptionEvent(
      trial!,
      event("charged", 300, { paid_count: 1, current_end: 500, charge_at: 500 }),
    );
    expect(active).toMatchObject({
      status: "ACTIVE",
      currentPeriodEnd: new Date(500_000),
      nextChargeAt: new Date(500_000),
    });
    expect(projectSubscriptionEvent(active!, event("pending", 299, { paid_count: 0 }))).toBeNull();
  });

  it("keeps the original grace start across failed retries and halts", () => {
    const failed = projectSubscriptionEvent(pending, event("pending", 100));
    expect(failed?.pastDueSince).toEqual(new Date(100_000));
    expect(projectSubscriptionEvent(failed!, event("halted", 200))).toMatchObject({
      status: "PAST_DUE",
      pastDueSince: new Date(100_000),
    });
  });

  it("uses paid count to order a failed retry and successful charge in the same second", () => {
    const failed = projectSubscriptionEvent(pending, event("pending", 100, { paid_count: 0 }));
    const paid = projectSubscriptionEvent(failed!, event("charged", 100, { paid_count: 1 }));
    expect(paid?.status).toBe("ACTIVE");
    expect(projectSubscriptionEvent(paid!, event("pending", 100, { paid_count: 0 }))).toBeNull();
  });

  it("reflects pauses, resumes, updates and completion", () => {
    const active = projectSubscriptionEvent(
      pending,
      event("activated", 100, { current_end: 500, paid_count: 1 }),
    );
    const paused = projectSubscriptionEvent(active!, event("paused", 200, { paid_count: 1 }));
    expect(paused).toMatchObject({ status: "PAUSED", nextChargeAt: null });
    const resumed = projectSubscriptionEvent(paused!, event("resumed", 300, { paid_count: 1 }));
    expect(resumed?.status).toBe("ACTIVE");
    const updated = projectSubscriptionEvent(
      resumed!,
      event("updated", 350, { status: "active", charge_at: 450 }),
    );
    expect(updated).toMatchObject({ status: "ACTIVE", nextChargeAt: new Date(450_000) });
    const complete = projectSubscriptionEvent(updated!, event("completed", 400));
    expect(complete).toMatchObject({
      status: "CANCELED",
      currentPeriodEnd: new Date(500_000),
      nextChargeAt: null,
    });
    expect(projectSubscriptionEvent(complete!, event("activated", 500))).toBeNull();
  });

  it("keeps access through the trial end if the owner cancels before the first charge", () => {
    const trial = projectSubscriptionEvent(pending, event("authenticated", 100, { start_at: 300 }));
    expect(
      projectSubscriptionEvent(trial!, event("cancelled", 200, { paid_count: 0 })),
    ).toMatchObject({
      status: "CANCELED",
      currentPeriodEnd: new Date(300_000),
      nextChargeAt: null,
    });
  });

  it("keeps the final paid period when completion arrives before its matching charge", () => {
    const active = projectSubscriptionEvent(
      pending,
      event("charged", 100, {
        paid_count: 1,
        current_end: 200,
      }),
    );
    const complete = projectSubscriptionEvent(
      active!,
      event("completed", 201, {
        paid_count: 2,
        current_end: 300,
      }),
    );
    expect(complete).toMatchObject({ status: "CANCELED", currentPeriodEnd: new Date(300_000) });
    expect(
      projectSubscriptionEvent(
        complete!,
        event("charged", 200, {
          paid_count: 2,
          current_end: 300,
        }),
      ),
    ).toBeNull();
  });
});
