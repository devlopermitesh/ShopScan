"use client";

import { useState } from "react";
import { pricingPlans, yearlyPreviewMonths } from "@/features/billing/pricing-catalog";
import { ContactSales, PlanCard } from "./plan-card";

export function OnboardingPlanCards() {
  const [yearly, setYearly] = useState(false);
  const interval = yearly ? "year" : "month";

  return (
    <section className="space-y-5" aria-label="Preview plans">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <div
          className="inline-flex rounded-control border border-line bg-card p-1"
          role="group"
          aria-label="Billing frequency"
        >
          {(["Monthly", "Yearly"] as const).map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={yearly === (label === "Yearly")}
              onClick={() => setYearly(label === "Yearly")}
              className="min-h-9 cursor-pointer rounded-md px-4 text-sm font-medium text-muted hover:text-ink aria-pressed:bg-primary/15 aria-pressed:text-ink"
            >
              {label}
            </button>
          ))}
        </div>
        {yearly && <p className="text-sm text-muted">Two months free in the preview</p>}
      </div>
      <p className="sr-only" role="status">
        Showing {yearly ? "yearly" : "monthly"} preview pricing.
      </p>
      <div className="grid gap-4 md:grid-cols-3 lg:gap-5">
        {pricingPlans.map((plan) => (
          <PlanCard
            key={plan.code}
            name={plan.name}
            footprint={plan.footprint}
            audience={plan.audience}
            pricePaise={
              plan.monthly === null ? null : plan.monthly * 100 * (yearly ? yearlyPreviewMonths : 1)
            }
            period={interval}
            allocation={plan.allocation}
            features={plan.includes}
            featured={plan.code === "growth"}
            action={
              plan.monthly === null ? (
                <ContactSales />
              ) : (
                <p className="rounded-control border border-line bg-canvas px-4 py-2.5 text-center text-sm font-medium text-muted">
                  Checkout pending
                </p>
              )
            }
          />
        ))}
      </div>
    </section>
  );
}
