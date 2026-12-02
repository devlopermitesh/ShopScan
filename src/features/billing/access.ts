import type { Prisma, SubStatus } from "@/generated/prisma/client";
import {
  NO_PLAN_CAPABILITIES,
  parsePlanCapabilities,
  type PlanCapabilities,
} from "@/features/entitlements/capabilities";

export const PAST_DUE_GRACE_PERIOD_MS = 3 * 24 * 60 * 60 * 1000;

export const subscriptionAccessSelect = {
  status: true,
  source: true,
  trialEnd: true,
  pastDueSince: true,
  currentPeriodEnd: true,
  planId: true,
  plan: { select: { capabilities: true } },
} as const satisfies Prisma.SubscriptionSelect;

export type SubscriptionAccess = Prisma.SubscriptionGetPayload<{
  select: typeof subscriptionAccessSelect;
}>;

interface CompanyAccess {
  subscription:
    | (Pick<SubscriptionAccess, "status" | "pastDueSince"> &
        Partial<Pick<SubscriptionAccess, "source" | "trialEnd" | "currentPeriodEnd">>)
    | null;
}

export function hasAccess(company: CompanyAccess, now = new Date()): boolean {
  const subscription = company.subscription;
  if (!subscription) return false;

  switch (subscription.status) {
    case "TRIALING":
    case "ACTIVE":
      return true;
    case "CANCELED":
      return Boolean(subscription.currentPeriodEnd && now < subscription.currentPeriodEnd);
    case "PAST_DUE": {
      if (!subscription.pastDueSince) return false;
      // Grace extends an established entitlement. A first failed mandate cannot start one.
      if (
        subscription.source === "RAZORPAY" &&
        !subscription.trialEnd &&
        !subscription.currentPeriodEnd
      ) {
        return false;
      }
      const elapsed = now.getTime() - subscription.pastDueSince.getTime();
      return elapsed >= 0 && elapsed < PAST_DUE_GRACE_PERIOD_MS;
    }
    default:
      return false;
  }
}

export interface Entitlements {
  hasAccess: boolean;
  status: SubStatus;
  planId: string | null;
  capabilities: PlanCapabilities;
  limits: PlanCapabilities["limits"];
  features: PlanCapabilities["features"];
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  source: SubscriptionAccess["source"] | null;
}

export function getEntitlements(company: {
  subscription: SubscriptionAccess | null;
}): Entitlements {
  const { subscription } = company;
  const status: SubStatus = subscription?.status ?? "NONE";
  const capabilities = subscription
    ? parsePlanCapabilities(subscription.plan.capabilities)
    : NO_PLAN_CAPABILITIES;

  return {
    hasAccess: hasAccess(company),
    status,
    planId: subscription?.planId ?? null,
    capabilities,
    limits: capabilities.limits,
    features: capabilities.features,
    trialEndsAt: subscription?.trialEnd?.toISOString() ?? null,
    currentPeriodEnd: subscription?.currentPeriodEnd?.toISOString() ?? null,
    source: subscription?.source ?? null,
  };
}
