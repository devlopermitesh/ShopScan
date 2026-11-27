import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { SignOutButton } from "@clerk/nextjs";
import { CancelSubscription } from "@/components/billing/cancel-subscription";
import { ContactSales, PlanCard } from "@/components/billing/plan-card";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { hasAccess } from "@/features/billing/access";
import { pricingPlans } from "@/features/billing/pricing-catalog";
import { getTestRazorpayConfig } from "@/features/billing/razorpay";
import { authorize } from "@/lib/auth/context";
import { isClerkConfigured } from "@/lib/config/env";
import { getPrisma } from "@/lib/db/client";
import { AccessCodeDialog, TrialButton } from "./plan-actions";
import { PaymentConfirmation } from "./payment-confirmation";

type SearchParams = Promise<{ confirm?: string | string[] }>;

function storeFootprint(limit: number) {
  return `Up to ${limit.toLocaleString("en-IN")} ${limit === 1 ? "store" : "stores"}`;
}

async function BillingPlans({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const auth = await authorize(null);
  if (!auth.ok) {
    if (!isClerkConfigured() || auth.response.status === 401) redirect("/sign-in");
    if (auth.reason === "ORGANIZATION_REQUIRED") redirect("/onboarding/company");

    return (
      <p className="card p-6 text-muted" role="alert">
        Company details could not be loaded. Refresh the page to try again.
      </p>
    );
  }

  const { company, permissions } = auth.context;
  if (hasAccess(company)) redirect("/app");

  const canManageBilling = permissions.includes("billing:manage");
  const confirming = (await searchParams).confirm === "1";
  const checkoutConfigured = Boolean(getTestRazorpayConfig());
  if (confirming) return <PaymentConfirmation />;

  const needsCancellation =
    company.subscription?.source === "RAZORPAY" &&
    (company.subscription.status === "PAST_DUE" || company.subscription.status === "PAUSED");
  const plans = await getPrisma()
    .plan.findMany({
      where: { isPublished: true, currency: "INR" },
      select: {
        id: true,
        code: true,
        name: true,
        pricePaise: true,
        storeLimit: true,
        razorpayPlanId: true,
      },
      orderBy: [{ storeLimit: "asc" }, { name: "asc" }],
    })
    .catch(() => null);

  const featuredPlans = pricingPlans.map((catalogPlan) => ({
    catalogPlan,
    published:
      plans?.find((plan) => plan.code.toLowerCase() === catalogPlan.code) ??
      plans?.find((plan) => plan.name.trim().toLowerCase() === catalogPlan.code),
  }));
  const matchedIds = new Set(
    featuredPlans.flatMap(({ published }) => (published ? [published.id] : [])),
  );
  const otherPlans = plans?.filter((plan) => !matchedIds.has(plan.id)) ?? [];
  const hasCheckout = checkoutConfigured && !needsCancellation;

  return (
    <>
      <header className="space-y-5 border-b border-line pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="public-eyebrow">{company.name}</p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <SignOutButton redirectUrl="/sign-in">
              <button type="button" className="btn-secondary cursor-pointer">
                Sign out
              </button>
            </SignOutButton>
          </div>
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Choose a plan for your stores
          </h1>
          <p className="max-w-2xl text-sm leading-6 text-muted sm:text-base">
            Compare monthly plans. Available subscriptions start with a 14-day trial.
          </p>
        </div>
        {checkoutConfigured && (
          <p className="inline-flex rounded-full border border-line bg-card px-3 py-1 text-xs font-medium text-muted">
            Razorpay test mode
          </p>
        )}
      </header>
      {canManageBilling && needsCancellation && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
          <p>Cancel your existing subscription before starting a new one.</p>
          <CancelSubscription trial={false} />
        </div>
      )}
      {!canManageBilling && (
        <p className="card p-4 text-sm text-muted">Ask your account owner to choose a plan.</p>
      )}
      {plans === null && (
        <p className="card p-4 text-sm text-muted" role="alert">
          Checkout plans could not be loaded. Preview prices are shown below.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
        {featuredPlans.map(({ catalogPlan, published }) => {
          const pricePaise = published
            ? published.pricePaise
            : catalogPlan.monthly === null
              ? null
              : catalogPlan.monthly * 100;
          const footprint =
            published && pricePaise !== null
              ? storeFootprint(published.storeLimit)
              : catalogPlan.footprint;

          return (
            <PlanCard
              key={catalogPlan.code}
              name={published?.name ?? catalogPlan.name}
              footprint={footprint}
              audience={catalogPlan.audience}
              pricePaise={pricePaise}
              allocation={catalogPlan.allocation}
              features={
                catalogPlan.monthly === null ? catalogPlan.includes : catalogPlan.includes.slice(1)
              }
              featured={catalogPlan.code === "growth"}
              action={
                pricePaise === null ? (
                  <ContactSales />
                ) : published ? (
                  <TrialButton
                    canManageBilling={canManageBilling}
                    checkoutAvailable={hasCheckout && Boolean(published.razorpayPlanId)}
                    planId={published.id}
                  />
                ) : (
                  <p className="rounded-control border border-line bg-canvas px-4 py-2.5 text-center text-sm font-medium text-muted">
                    Preview · checkout unavailable
                  </p>
                )
              }
            />
          );
        })}
        {otherPlans.map((plan) => (
          <PlanCard
            key={plan.id}
            name={plan.name}
            footprint={storeFootprint(plan.storeLimit)}
            audience="Available for this workspace"
            pricePaise={plan.pricePaise}
            features={["Editable QR destinations", "Scan analytics by store and channel"]}
            action={
              plan.pricePaise === null ? (
                <ContactSales />
              ) : (
                <TrialButton
                  canManageBilling={canManageBilling}
                  checkoutAvailable={hasCheckout && Boolean(plan.razorpayPlanId)}
                  planId={plan.id}
                />
              )
            }
          />
        ))}
      </div>
      <div className="border-t border-line pt-2 text-center text-sm text-muted">
        <AccessCodeDialog canManageBilling={canManageBilling} />
      </div>
    </>
  );
}

export default function BillingStartPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section className="mx-auto max-w-6xl space-y-6 bg-canvas">
      <Suspense
        fallback={
          <p className="card p-6 text-muted" role="status">
            Loading plans…
          </p>
        }
      >
        <BillingPlans searchParams={searchParams} />
      </Suspense>
    </section>
  );
}
