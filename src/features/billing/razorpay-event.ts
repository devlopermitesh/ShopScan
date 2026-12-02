import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { Subscription, SubStatus } from "@/generated/prisma/client";

const eventTypes = [
  "subscription.authenticated",
  "subscription.activated",
  "subscription.charged",
  "subscription.pending",
  "subscription.halted",
  "subscription.cancelled",
  "subscription.completed",
  "subscription.paused",
  "subscription.resumed",
  "subscription.updated",
  "subscription.expired",
] as const;

const eventType = z.enum(eventTypes);
const timestamp = z.number().int().min(0).max(253402300799);
const optionalTimestamp = timestamp.nullable().optional();
const subscriptionEntity = z.object({
  id: z.string().regex(/^sub_[a-zA-Z0-9]+$/),
  plan_id: z.string().min(1),
  status: z.string(),
  paid_count: z.number().int().min(0).max(2147483647).optional(),
  start_at: optionalTimestamp,
  current_end: optionalTimestamp,
  charge_at: optionalTimestamp,
  notes: z
    .union([
      z.object({
        companyId: z.string().optional(),
        checkoutAttemptId: z.string().optional(),
      }),
      z
        .array(z.unknown())
        .length(0)
        .transform(() => null),
    ])
    .nullable()
    .optional(),
});

const webhookEnvelope = z.object({
  event: z.string().min(1).max(128),
  created_at: timestamp,
});

export const subscriptionEvent = webhookEnvelope.extend({
  event: eventType,
  payload: z.object({ subscription: z.object({ entity: subscriptionEntity }) }),
});

export type SubscriptionEvent = z.infer<typeof subscriptionEvent>;

export function verifyRazorpaySignature(body: Buffer, signature: string, secret: string) {
  if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
  return timingSafeEqual(
    createHmac("sha256", secret).update(body).digest(),
    Buffer.from(signature, "hex"),
  );
}

export function parseRazorpayEvent(value: unknown) {
  const envelope = webhookEnvelope.parse(value);
  if (!eventType.safeParse(envelope.event).success) return { envelope, subscription: null };
  return { envelope, subscription: subscriptionEvent.parse(value) };
}

type SubscriptionState = Pick<
  Subscription,
  | "status"
  | "trialEnd"
  | "currentPeriodEnd"
  | "nextChargeAt"
  | "pastDueSince"
  | "canceledAt"
  | "providerEventAt"
  | "providerPaidCount"
>;

const eventStatus = {
  "subscription.authenticated": "TRIALING",
  "subscription.activated": "ACTIVE",
  "subscription.charged": "ACTIVE",
  "subscription.pending": "PAST_DUE",
  "subscription.halted": "PAST_DUE",
  "subscription.cancelled": "CANCELED",
  "subscription.completed": "CANCELED",
  "subscription.paused": "PAUSED",
  "subscription.resumed": "ACTIVE",
  "subscription.expired": "EXPIRED",
} as const satisfies Record<Exclude<SubscriptionEvent["event"], "subscription.updated">, SubStatus>;

const snapshotStatus: Record<string, SubStatus> = {
  created: "PENDING",
  authenticated: "TRIALING",
  active: "ACTIVE",
  pending: "PAST_DUE",
  halted: "PAST_DUE",
  paused: "PAUSED",
  cancelled: "CANCELED",
  completed: "CANCELED",
  expired: "EXPIRED",
};

const statusOrder = {
  NONE: 0,
  PENDING: 0,
  TRIALING: 1,
  ACTIVE: 2,
  PAST_DUE: 3,
  PAUSED: 4,
  EXPIRED: 5,
  CANCELED: 5,
} satisfies Record<SubStatus, number>;

function date(timestamp: number | null | undefined) {
  return timestamp ? new Date(timestamp * 1000) : null;
}

export function projectSubscriptionEvent(
  current: SubscriptionState,
  event: SubscriptionEvent,
): SubscriptionState | null {
  const value = event.payload.subscription.entity;
  const incomingAt = new Date(event.created_at * 1000);
  if (current.providerEventAt && incomingAt < current.providerEventAt) return null;
  const status =
    event.event === "subscription.updated"
      ? Object.hasOwn(snapshotStatus, value.status)
        ? snapshotStatus[value.status]
        : null
      : eventStatus[event.event];
  if (!status) return null;
  const terminal = current.status === "CANCELED" || current.status === "EXPIRED";
  if (terminal && status !== current.status) return null;

  const paidCount = value.paid_count ?? current.providerPaidCount;
  if (paidCount < current.providerPaidCount) return null;
  const sameSecond = incomingAt.getTime() === current.providerEventAt?.getTime();
  if (
    sameSecond &&
    paidCount === current.providerPaidCount &&
    statusOrder[status] < statusOrder[current.status]
  ) {
    return null;
  }

  const trialEnd =
    status === "TRIALING" ? (date(value.start_at) ?? current.trialEnd) : current.trialEnd;
  const cycleEnd = date(value.current_end);
  let currentPeriodEnd = current.currentPeriodEnd;
  if (status === "ACTIVE" && cycleEnd) {
    currentPeriodEnd = cycleEnd;
  }
  if (status === "CANCELED" && cycleEnd && paidCount > current.providerPaidCount) {
    // A terminal snapshot can arrive before the last successful charge event.
    currentPeriodEnd = cycleEnd;
  }
  if (status === "CANCELED" && !currentPeriodEnd) {
    currentPeriodEnd = paidCount > 0 ? cycleEnd : trialEnd;
  }

  return {
    status,
    trialEnd,
    currentPeriodEnd,
    nextChargeAt:
      status === "CANCELED" || status === "EXPIRED" || status === "PAUSED"
        ? null
        : value.charge_at === undefined
          ? (current.nextChargeAt ?? (status === "TRIALING" ? trialEnd : null))
          : (date(value.charge_at) ?? (status === "TRIALING" ? trialEnd : null)),
    pastDueSince: status === "PAST_DUE" ? (current.pastDueSince ?? incomingAt) : null,
    canceledAt: status === "CANCELED" ? (current.canceledAt ?? incomingAt) : null,
    providerEventAt: incomingAt,
    providerPaidCount: paidCount,
  };
}
