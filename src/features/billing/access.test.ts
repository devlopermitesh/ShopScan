import { describe, expect, it } from "vitest";
import { getEntitlements, hasAccess, PAST_DUE_GRACE_PERIOD_MS } from "./access";

const now = new Date("2026-11-27T12:00:00Z");

describe("subscription access", () => {
  it.each([
    ["NONE", false],
    ["PENDING", false],
    ["TRIALING", true],
    ["ACTIVE", true],
    ["PAUSED", false],
    ["CANCELED", false],
    ["EXPIRED", false],
  ] as const)("%s grants access: %s", (status, expected) => {
    expect(hasAccess({ subscription: { status, pastDueSince: null } }, now)).toBe(expected);
  });

  it("keeps canceled subscriptions accessible only before their paid or trial end", () => {
    const currentPeriodEnd = new Date(now.getTime() + 1);
    const company = {
      subscription: { status: "CANCELED", pastDueSince: null, currentPeriodEnd },
    } as const;
    expect(hasAccess(company, now)).toBe(true);
    expect(hasAccess(company, currentPeriodEnd)).toBe(false);
  });

  it("grants past due access only within three days of the recorded transition", () => {
    const check = (pastDueSince: Date | null) =>
      hasAccess({ subscription: { status: "PAST_DUE", pastDueSince } }, now);

    expect(check(null)).toBe(false);
    expect(check(new Date(now.getTime() + 1))).toBe(false);
    expect(check(now)).toBe(true);
    expect(check(new Date(now.getTime() - PAST_DUE_GRACE_PERIOD_MS + 1))).toBe(true);
    expect(check(new Date(now.getTime() - PAST_DUE_GRACE_PERIOD_MS))).toBe(false);
  });

  it("denies Razorpay grace access when a failed event precedes trial or payment confirmation", () => {
    const subscription = {
      source: "RAZORPAY",
      status: "PAST_DUE",
      pastDueSince: now,
      trialEnd: null,
      currentPeriodEnd: null,
    } as const;
    expect(hasAccess({ subscription }, now)).toBe(false);
    expect(hasAccess({ subscription: { ...subscription, trialEnd: now } }, now)).toBe(true);
    expect(hasAccess({ subscription: { ...subscription, currentPeriodEnd: now } }, now)).toBe(true);
  });

  it("returns empty entitlements for a company without a subscription", () => {
    expect(getEntitlements({ subscription: null })).toEqual({
      hasAccess: false,
      status: "NONE",
      planId: null,
      capabilities: { limits: { stores: 0 }, features: { customChannels: false } },
      limits: { stores: 0 },
      features: { customChannels: false },
      trialEndsAt: null,
      currentPeriodEnd: null,
      source: null,
    });
  });

  it("exposes verified subscription metadata", () => {
    expect(
      getEntitlements({
        subscription: {
          status: "TRIALING",
          source: "RAZORPAY",
          pastDueSince: null,
          planId: "plan_starter",
          plan: {
            capabilities: { limits: { stores: 5 }, features: { customChannels: false } },
          },
          trialEnd: now,
          currentPeriodEnd: now,
        },
      }),
    ).toEqual({
      hasAccess: true,
      status: "TRIALING",
      source: "RAZORPAY",
      planId: "plan_starter",
      capabilities: { limits: { stores: 5 }, features: { customChannels: false } },
      limits: { stores: 5 },
      features: { customChannels: false },
      trialEndsAt: now.toISOString(),
      currentPeriodEnd: now.toISOString(),
    });
  });
});
