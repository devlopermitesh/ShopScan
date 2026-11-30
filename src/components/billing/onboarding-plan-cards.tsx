import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarDays, ShieldCheck, Sparkles } from "lucide-react";
import { AccessCodeDialog, TrialButton } from "@/app/(billing)/app/billing/start/plan-actions";
import { PaymentConfirmation } from "@/app/(billing)/app/billing/start/payment-confirmation";
import { hasAccess } from "@/features/billing/access";
import { parsePlanCapabilities } from "@/features/entitlements/capabilities";
import { formatPlanPrice, pricingPlans } from "@/features/billing/pricing-catalog";
import { getTestRazorpayConfig } from "@/features/billing/razorpay";
import {
  billingDate,
  CHECKOUT_VALIDITY_SECONDS,
  firstBillingTime,
} from "@/features/billing/trial-schedule";
import { authorize } from "@/lib/auth/context";
import { isClerkConfigured } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/client";
import { CancelSubscription } from "./cancel-subscription";
import { ContactSales, PlanCard } from "./plan-card";

function storeLimitOf(capabilities: unknown): number {
  try {
    return parsePlanCapabilities(capabilities).limits.stores;
  } catch {
    return 0;
  }
}

export async function CompanyPlanSelection({
  onboarding = false,
  confirming = false,
}: {
  onboarding?: boolean;
  confirming?: boolean;
}) {
  const auth = await authorize(null);
  if (!auth.ok) {
    if (!isClerkConfigured() || auth.response.status === 401) redirect("/sign-in");
    if (auth.reason === "ORGANIZATION_REQUIRED") redirect("/onboarding/company");
    return (
      <p className="card p-5" role="alert">
        Company details could not be loaded. Refresh to try again.
      </p>
    );
  }
  const { company, permissions } = auth.context;
  if (hasAccess(company)) redirect("/app");
  if (confirming) return <PaymentConfirmation />;

  const canManage = permissions.includes("billing:manage");
  const checkoutConfigured = Boolean(getTestRazorpayConfig());
  const subscription = company.subscription;
  const needsCancellation =
    subscription?.source === "RAZORPAY" &&
    (subscription.status === "PAUSED" || subscription.status === "PAST_DUE");
  const db = getPrisma();
  const [plans, pending] = await Promise.all([
    db.plan.findMany({
      where: { isPublished: true, currency: "INR" },
      orderBy: [{ name: "asc" }],
    }),
    subscription?.status === "PENDING"
      ? db.subscription.findFirst({
          where: { companyId: company.id, status: "PENDING" },
          select: { planId: true, checkoutExpiresAt: true },
        })
      : null,
  ]).catch(() => [null, null] as const);
  const orderedPlans = plans
    ? [...plans].sort(
        (a, b) =>
          storeLimitOf(a.capabilities) - storeLimitOf(b.capabilities) ||
          a.name.localeCompare(b.name),
      )
    : plans;

  const now = new Date();
  const openCheckout =
    pending && (!pending.checkoutExpiresAt || pending.checkoutExpiresAt > now) ? pending : null;
  const missing = pricingPlans.filter(
    (tier) =>
      tier.monthly !== null &&
      !orderedPlans?.some((plan) =>
        [plan.code.toLowerCase(), plan.name.trim().toLowerCase()].includes(tier.code),
      ),
  );
  return (
    <section aria-label="Subscription plans" className="space-y-5">
      {!onboarding && (
        <header className="space-y-3 border-b border-line pb-6">
          <div className="flex items-center justify-between gap-3">
            <p className="public-eyebrow">{company.name}</p>
            <button className="btn-secondary flex items-center gap-2" type="button">
              <Sparkles className="size-4 text-primary" />
              Ask AI
            </button>
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Choose a plan for your stores
          </h1>
          <p className="text-sm text-muted">One subscription covers your entire company.</p>
        </header>
      )}
      {!canManage && <p className="card p-4 text-sm">Ask your company admin to choose a plan.</p>}
      {needsCancellation && canManage && (
        <div className="card space-y-3 p-4">
          <p>Cancel your current subscription before choosing a new plan.</p>
          <CancelSubscription trial={false} />
        </div>
      )}
      {pending && (
        <p className="card p-4 text-sm" role="status">
          Already authorized in Razorpay?{" "}
          <Link
            className="font-medium underline underline-offset-4"
            href="/app/billing/start?confirm=1"
          >
            Check confirmation
          </Link>
        </p>
      )}
      {orderedPlans === null ? (
        <p role="alert" className="card p-5">
          Plans could not be loaded. Refresh to try again.
        </p>
      ) : (
        <>
          {missing.length > 0 && (
            <p className="text-sm text-muted" role="status">
              {missing.map((tier) => tier.name).join(" and ")} checkout is currently unavailable.
            </p>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            {orderedPlans.map((plan) => {
              const tier = pricingPlans.find((t) =>
                [plan.code.toLowerCase(), plan.name.trim().toLowerCase()].includes(t.code),
              );
              const limit = storeLimitOf(plan.capabilities);
              const resume = openCheckout?.planId === plan.id;
              const createdAt =
                resume && openCheckout.checkoutExpiresAt
                  ? new Date(
                      openCheckout.checkoutExpiresAt.getTime() - CHECKOUT_VALIDITY_SECONDS * 1000,
                    )
                  : now;
              const date = billingDate.format(firstBillingTime(createdAt) * 1000);
              return (
                <PlanCard
                  key={plan.id}
                  id={`plan-${tier?.code ?? plan.code}`}
                  name={plan.name}
                  footprint={`Up to ${limit.toLocaleString("en-IN")} ${limit === 1 ? "store" : "stores"}`}
                  pricePaise={plan.pricePaise}
                  audience={tier?.audience ?? "For your company workspace"}
                  features={tier?.monthly != null ? tier.includes.slice(1) : (tier?.includes ?? [])}
                  featured={tier?.code === "growth"}
                  action={
                    plan.pricePaise === null ? (
                      <ContactSales />
                    ) : (
                      <div className="space-y-3">
                        <div className="flex items-start gap-2 border-t border-line pt-4 text-sm leading-5">
                          <CalendarDays
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <div>
                            <p className="font-semibold">14-day free trial</p>
                            <p className="mt-1 text-muted">
                              {formatPlanPrice(plan.pricePaise)} monthly from {date}.
                            </p>
                          </div>
                        </div>
                        <TrialButton
                          canManageBilling={canManage}
                          checkoutAvailable={
                            checkoutConfigured &&
                            !needsCancellation &&
                            Boolean(plan.razorpayPlanId) &&
                            plan.pricePaise > 0
                          }
                          otherPlanPending={Boolean(openCheckout && !resume)}
                          resume={resume}
                          planId={plan.id}
                        />
                      </div>
                    )
                  }
                />
              );
            })}
          </div>
        </>
      )}
      <div className="flex items-start gap-3 rounded-control border border-line p-4 text-sm leading-5 text-muted">
        <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-positive" />
        <p>
          <strong className="text-ink">Razorpay Test Mode.</strong> For a future-dated trial, test
          card checkout may show a refundable ₹5 authorization. Razorpay shows the amount for your
          payment method before you confirm. Cancel during the trial to avoid the first monthly
          charge.
        </p>
      </div>
      {!plans?.some(
        (plan) => plan.code.toLowerCase() === "business" || plan.name.toLowerCase() === "business",
      ) && (
        <p className="text-center text-sm text-muted">
          Need a Business plan?{" "}
          <Link className="text-ink underline underline-offset-4" href="/contact#send-message">
            Contact sales
          </Link>
        </p>
      )}
      {!onboarding && (
        <div className="border-t border-line text-center text-sm text-muted">
          <AccessCodeDialog canManageBilling={canManage} />
        </div>
      )}
    </section>
  );
}
