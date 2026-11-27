import { connection } from "next/server";
import { Suspense } from "react";
import { CancelSubscription } from "@/components/billing/cancel-subscription";
import type { SubStatus } from "@/generated/prisma/client";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { getPrisma } from "@/lib/db/client";

const formatDate = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeZone: "Asia/Kolkata",
});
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
    !cancellationRequested &&
    subscription.status !== "CANCELED" &&
    auth.context.permissions.includes("billing:manage");
  const nextCharge = cancellationRequested ? null : subscription.nextChargeAt;

  return (
    <div className="workspace-card workspace-pad space-y-5">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-sm text-muted">Plan</dt>
          <dd>{subscription.plan.name}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Status</dt>
          <dd>{labels[subscription.status]}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Trial ends</dt>
          <dd>{subscription.trialEnd ? formatDate.format(subscription.trialEnd) : "—"}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Next charge</dt>
          <dd>{nextCharge ? formatDate.format(nextCharge) : "—"}</dd>
        </div>
      </dl>
      {cancellationRequested && (
        <p role="status" className="text-sm text-muted">
          Cancellation requested.
        </p>
      )}
      {canCancel && <CancelSubscription trial={subscription.status === "TRIALING"} />}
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
