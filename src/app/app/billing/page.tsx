import { connection } from "next/server";
import { CalendarDays, CreditCard } from "lucide-react";
import { Suspense } from "react";
import { CancelSubscription } from "@/components/billing/cancel-subscription";
import { billingDate as formatDate } from "@/features/billing/trial-schedule";
import type { SubStatus } from "@/generated/prisma/client";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { getPrisma } from "@/lib/db/client";

const labels = {
  NONE: "No subscription",
  PENDING: "Awaiting authorization",
  TRIALING: "Trial active",
  ACTIVE: "Active",
  PAST_DUE: "Past due",
  PAUSED: "Paused",
  CANCELED: "Canceled",
  EXPIRED: "Expired",
} satisfies Record<SubStatus, string>;

async function BillingDetails() {
  await connection();
  const auth = await authorizeWorkspacePage("billing:read");
  if (!auth.ok) {
    return (
      <p className="workspace-card workspace-pad" role="alert">
        Billing details are unavailable.
      </p>
    );
  }

  const subscription = await getPrisma()
    .subscription.findUnique({
      where: { companyId: auth.context.companyId },
      include: { plan: { select: { name: true } } },
    })
    .catch(() => null);

  if (!subscription) {
    return (
      <p className="workspace-card workspace-pad" role="alert">
        Billing details could not be loaded.
      </p>
    );
  }

  const cancellationRequested =
    subscription.cancelRequestedAt && subscription.status !== "CANCELED";
  const canCancel =
    subscription.source === "RAZORPAY" &&
    subscription.providerSubId &&
    subscription.status !== "CANCELED" &&
    auth.context.permissions.includes("billing:manage");
  const canceled = subscription.status === "CANCELED";
  const trialing = subscription.status === "TRIALING";
  const nextCharge =
    canceled || cancellationRequested
      ? null
      : (subscription.nextChargeAt ?? (trialing ? subscription.trialEnd : null));
  const endsAt = trialing ? subscription.trialEnd : subscription.currentPeriodEnd;
  const daysLeft =
    trialing && subscription.trialEnd
      ? Math.max(
          0,
          Math.ceil((subscription.trialEnd.getTime() - new Date().getTime()) / 86_400_000),
        )
      : null;

  return (
    <div className="workspace-card workspace-pad space-y-5">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <CreditCard aria-hidden="true" className="size-5 text-primary" />
        Company subscription
      </div>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-sm text-muted">Plan</dt>
          <dd>{subscription.plan.name}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Status</dt>
          <dd>{cancellationRequested ? "Cancellation requested" : labels[subscription.status]}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Trial remaining</dt>
          <dd>{daysLeft !== null ? `${daysLeft} ${daysLeft === 1 ? "day" : "days"}` : "—"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Next billing date</dt>
          <dd>{nextCharge ? formatDate.format(nextCharge) : "—"}</dd>
        </div>
      </dl>
      {(cancellationRequested || canceled) && (
        <p
          role="status"
          className="flex items-start gap-2 rounded-control border border-line p-3 text-sm text-muted"
        >
          <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
          <span>
            {canceled ? "Cancellation confirmed." : "Razorpay received your cancellation request."}{" "}
            {endsAt && `Workspace access continues until ${formatDate.format(endsAt)}.`}
          </span>
        </p>
      )}
      {canCancel && (
        <CancelSubscription
          trial={trialing}
          pending={Boolean(cancellationRequested)}
          accessUntil={endsAt ? formatDate.format(endsAt) : undefined}
        />
      )}
    </div>
  );
}

export default function BillingPage() {
  return (
    <section className="workspace-stack">
      <h1 className="workspace-title">Billing</h1>
      <Suspense
        fallback={
          <p className="workspace-card workspace-pad" role="status">
            Loading billing details…
          </p>
        }
      >
        <BillingDetails />
      </Suspense>
    </section>
  );
}
