import { Suspense } from "react";
import { CompanyPlanSelection } from "@/components/billing/onboarding-plan-cards";

type SearchParams = Promise<{ confirm?: string | string[] }>;

async function BillingPlans({ searchParams }: { searchParams: SearchParams }) {
  return <CompanyPlanSelection confirming={(await searchParams).confirm === "1"} />;
}

export default function BillingStartPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <section className="mx-auto max-w-5xl space-y-6 bg-canvas">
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
