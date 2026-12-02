"use client";

import Link from "next/link";
import { useState } from "react";

import {
  formatPlanPrice,
  pricingPlans,
  yearlyPreviewMonths,
} from "@/features/billing/pricing-catalog";

export function PricingPlans() {
  const [yearly, setYearly] = useState(false);

  return (
    <section className="pricing-plans" aria-label="Preview pricing plans">
      <div className="pricing-billing">
        <div className="marketing-segmented" role="group" aria-label="Billing frequency">
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>
            Monthly
          </button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>
            Yearly
          </button>
        </div>
        <span className="marketing-status">2 months free · preview</span>
      </div>
      <p className="sr-only" role="status">
        Showing {yearly ? "yearly" : "monthly"} preview pricing.
      </p>
      <div className="marketing-grid pricing-plan-grid">
        {pricingPlans.map((plan) => (
          <article
            key={plan.name}
            className={`marketing-card pricing-plan${plan.name === "Growth" ? " is-featured" : ""}`}
          >
            {plan.name === "Growth" && <span className="pricing-featured-label">Best value</span>}
            <div className="pricing-plan-head">
              <h2>{plan.name}</h2>
              <span>{plan.footprint}</span>
            </div>
            <p>{plan.audience}</p>
            <div className="pricing-amount">
              <div key={String(yearly)} className="pricing-amount-value">
                <strong>
                  {plan.monthly === null
                    ? "Custom"
                    : formatPlanPrice(plan.monthly * 100 * (yearly ? yearlyPreviewMonths : 1))}
                </strong>
                {plan.monthly !== null && <span> / {yearly ? "year" : "month"}</span>}
              </div>
              <p>
                {plan.monthly === null
                  ? "Tailored for your retail fleet"
                  : yearly
                    ? "Billed yearly in this preview"
                    : "Billed monthly in this preview"}
              </p>
            </div>
            <div className="marketing-panel pricing-allocation">
              <strong>{plan.allocation}</strong>
              <p>{plan.detail}</p>
            </div>
            <ul className="marketing-checklist">
              {plan.includes.map((feature) => (
                <li key={feature}>
                  <span aria-hidden="true">✓</span>
                  {feature}
                </li>
              ))}
              {plan.excludes.map((feature) => (
                <li key={feature} className="pricing-excluded">
                  <span aria-hidden="true">×</span>
                  <span>
                    <span className="sr-only">Unavailable in this preview tier. </span>
                    {feature}
                  </span>
                </li>
              ))}
            </ul>
            <Link
              href="/contact#send-message"
              className={`marketing-button ${plan.name === "Growth" ? "marketing-button-primary" : "marketing-button-secondary"}`}
            >
              {plan.name === "Business" ? "Contact sales" : `Ask about ${plan.name}`}
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
