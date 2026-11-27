import { randomUUID } from "node:crypto";
import type { TenantContext } from "@/lib/auth/context";
import { getPrisma } from "@/lib/db/client";
import { hasAccess } from "./access";
import { lockCompany } from "./company-lock";
import { BillingError } from "./errors";
import { getRazorpay } from "./razorpay";

const DAY_SECONDS = 24 * 60 * 60;
const TRIAL_DAYS = 14;
const MONTHLY_CYCLES = 60;

type BillingActor = Pick<TenantContext, "orgRole" | "companyId">;

function assertBillingAdmin(context: BillingActor) {
  if (context.orgRole !== "org:admin") {
    throw new BillingError("UNAUTHORIZED", "Ask your account owner to choose a plan.", 403);
  }
}

export async function subscribe(
  context: BillingActor,
  planId: string,
  razorpay = getRazorpay,
  clock = () => new Date(),
) {
  assertBillingAdmin(context);
  const provider = razorpay();
  const prisma = getPrisma();
  const { companyId } = context;
  const now = clock();
  const plan = await prisma.plan.findUnique({ where: { id: planId } });
  if (
    !plan?.isPublished ||
    plan.currency !== "INR" ||
    plan.pricePaise === null ||
    plan.pricePaise <= 0 ||
    !plan.razorpayPlanId
  ) {
    throw new BillingError("BAD_REQUEST", "This plan is not available for checkout", 400);
  }

  const previous = await prisma.subscription.findUnique({ where: { companyId } });
  let expiredProviderId: string | null = null;
  if (
    previous?.status === "PENDING" &&
    previous.providerSubId &&
    previous.checkoutExpiresAt &&
    previous.checkoutExpiresAt <= now
  ) {
    const remote = await provider.subscriptions.fetch(previous.providerSubId);
    if (remote.status === "expired" || remote.status === "cancelled") {
      expiredProviderId = remote.id;
    }
  }

  const startAt = Math.floor(now.getTime() / 1000) + TRIAL_DAYS * DAY_SECONDS;
  const expiresAt = Math.floor(now.getTime() / 1000) + DAY_SECONDS;
  const attemptId = randomUUID();
  const reserved = await prisma.$transaction(async (tx) => {
    await lockCompany(tx, companyId);
    const subscription = await tx.subscription.findUnique({ where: { companyId } });
    if (hasAccess({ subscription }, now)) {
      throw new BillingError("CONFLICT", "This company already has access to a plan", 409);
    }

    if (subscription?.status === "PENDING" && subscription.providerSubId !== expiredProviderId) {
      if (
        subscription.planId === planId &&
        subscription.providerSubId &&
        (!subscription.checkoutExpiresAt || subscription.checkoutExpiresAt > now)
      ) {
        return { existingId: subscription.providerSubId };
      }
      throw new BillingError(
        "CONFLICT",
        "A checkout is already open. Resume it or wait for Razorpay to confirm it expired.",
        409,
      );
    }

    if (subscription?.status === "PENDING" && !subscription.providerSubId) {
      throw new BillingError("CONFLICT", "A checkout is being prepared. Try again shortly.", 409);
    }

    if (
      subscription?.source === "RAZORPAY" &&
      (subscription.status === "PAST_DUE" || subscription.status === "PAUSED")
    ) {
      throw new BillingError(
        "CONFLICT",
        "Cancel the existing Razorpay subscription before starting another plan.",
        409,
      );
    }

    const data = {
      planId,
      provider: "razorpay",
      providerSubId: null,
      source: "RAZORPAY",
      status: "PENDING",
      checkoutAttemptId: attemptId,
      checkoutExpiresAt: new Date(expiresAt * 1000),
      trialEnd: null,
      currentPeriodEnd: null,
      nextChargeAt: null,
      pastDueSince: null,
      canceledAt: null,
      cancelRequestedAt: null,
      providerEventAt: null,
      providerPaidCount: 0,
    } as const;
    await tx.subscription.upsert({
      where: { companyId },
      create: { companyId, ...data },
      update: data,
    });
    return { existingId: null };
  });

  if (reserved.existingId) {
    return { keyId: provider.keyId, subscriptionId: reserved.existingId };
  }

  // Keep the committed reservation if the create response is lost. This endpoint has no
  // provider idempotency key. A verified event can recover the ID through these notes.
  let providerSubId: string;
  try {
    const remote = await provider.subscriptions.create({
      plan_id: plan.razorpayPlanId,
      start_at: startAt,
      expire_by: expiresAt,
      total_count: MONTHLY_CYCLES,
      notes: { companyId, checkoutAttemptId: attemptId },
    });
    providerSubId = remote.id;
  } catch (error) {
    const rejected =
      error &&
      typeof error === "object" &&
      "statusCode" in error &&
      (error.statusCode === 400 || error.statusCode === 401 || error.statusCode === 403);
    if (rejected) {
      await prisma.subscription.updateMany({
        where: { companyId, checkoutAttemptId: attemptId, providerSubId: null },
        data: { status: "NONE", checkoutAttemptId: null, checkoutExpiresAt: null },
      });
    }
    const message = rejected
      ? "Razorpay could not start checkout. Please check your test configuration."
      : "Razorpay did not confirm the checkout request. Check again shortly.";
    throw new BillingError("INTERNAL", message, 502);
  }

  await prisma.subscription.updateMany({
    where: { companyId, checkoutAttemptId: attemptId, providerSubId: null },
    data: { providerSubId },
  });
  return { keyId: provider.keyId, subscriptionId: providerSubId };
}

export async function cancelSubscription(context: BillingActor, razorpay = getRazorpay) {
  assertBillingAdmin(context);
  const provider = razorpay();
  const { companyId } = context;

  return getPrisma().$transaction(
    async (tx) => {
      await lockCompany(tx, companyId);
      const subscription = await tx.subscription.findUnique({ where: { companyId } });
      if (!subscription?.providerSubId || subscription.source !== "RAZORPAY") {
        throw new BillingError("NOT_FOUND", "No Razorpay subscription to cancel", 404);
      }
      if (subscription.cancelRequestedAt || subscription.status === "CANCELED") {
        return { cancellationRequested: true };
      }

      // The provider rejects cycle-end cancellations before the first billing cycle.
      const atCycleEnd = subscription.status !== "TRIALING" && subscription.status !== "PENDING";
      try {
        await provider.subscriptions.cancel(subscription.providerSubId, atCycleEnd);
      } catch {
        throw new BillingError(
          "INTERNAL",
          "Razorpay could not confirm cancellation. Please try again.",
          502,
        );
      }

      await tx.subscription.update({
        where: { companyId },
        data: { cancelRequestedAt: new Date() },
      });
      return { cancellationRequested: true };
    },
    { timeout: 15_000 },
  );
}
