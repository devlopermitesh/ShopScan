import Link from "next/link";
import type { ReactNode } from "react";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { formatPlanPrice } from "@/features/billing/pricing-catalog";

export const planLinkClass =
  "inline-flex min-h-11 w-full items-center justify-center rounded-control border border-line bg-card px-4 text-center text-sm font-semibold text-ink transition hover:border-primary hover:bg-primary/8";

export function ContactSales() {
  return (
    <Link href="/contact#send-message" className={planLinkClass}>
      Contact sales
    </Link>
  );
}

export function PlanCard({
  id,
  name,
  footprint,
  audience,
  pricePaise,
  period = "month",
  allocation,
  features,
  featured,
  action,
}: {
  id?: string;
  name: string;
  footprint: string;
  audience: string;
  pricePaise: number | null;
  period?: "month" | "year";
  allocation?: string;
  features: readonly string[];
  featured?: boolean;
  action: ReactNode;
}) {
  return (
    <article
      id={id}
      className={`flex min-w-0 scroll-mt-24 flex-col target:ring-2 target:ring-primary rounded-card border bg-card p-5 text-ink shadow-sm sm:p-6 ${
        featured ? "border-primary ring-1 ring-primary/25" : "border-line"
      }`}
    >
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-2">
        <span className="rounded-full border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-muted">
          {footprint}
        </span>
        {featured && (
          <span className="rounded-full bg-primary/15 px-2.5 py-1 text-xs font-semibold text-ink">
            Best value
          </span>
        )}
      </div>
      <h2 className="mt-4 text-xl font-semibold tracking-tight">{name}</h2>
      <p className="mt-1 min-h-10 text-sm leading-5 text-muted">{audience}</p>
      <p className="mt-4 flex flex-wrap items-baseline gap-x-1.5">
        <span className="text-3xl font-semibold tracking-tight tabular-nums">
          {pricePaise === null ? "Custom" : formatPlanPrice(pricePaise)}
        </span>
        {pricePaise !== null && <span className="text-sm text-muted">/ {period}</span>}
      </p>
      {allocation && (
        <p className="mt-4 flex items-center gap-2 rounded-control bg-canvas px-3 py-2.5 text-sm font-medium">
          <WorkspaceIcon name="qr" className="size-4 shrink-0 text-primary" />
          {allocation}
        </p>
      )}
      <ul className="mt-4 space-y-2.5 border-t border-line pt-4">
        {features.map((feature) => (
          <li key={feature} className="flex gap-2.5 text-sm leading-5 text-muted">
            <span aria-hidden="true" className="shrink-0 font-semibold text-positive">
              ✓
            </span>
            {feature}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-6">{action}</div>
    </article>
  );
}
