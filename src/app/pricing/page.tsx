import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";

export const metadata = {
  title: "Pricing — StoreScan",
  description: "Pricing status for the in-development StoreScan build.",
};

export default function PricingPage() {
  return (
    <div className="space-y-10 py-8">
      <PageIntro
        eyebrow="Pricing"
        title="Plans and limits are not published yet"
        description="This page intentionally contains no prices, free-tier allowances, trial length or discount claims. Those details require verification before launch."
      />

      <section className="card p-6" aria-label="Pricing status">
        <h2 className="text-lg font-semibold">What is known</h2>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
          <li>
            The pilot planning target is{" "}
            <span className="text-ink">24 stores and 96 QR codes.</span> This is a user-provided
            pilot scope, not a published plan limit or capacity guarantee.
          </li>
          <li>
            Billing is not implemented in this build. No payment provider, plan ID, invoice or trial
            term should be inferred from the interface.
          </li>
          <li>
            Any future pricing must be confirmed against the actual Razorpay account, currency, tax
            and invoicing requirements before being shown here.
          </li>
        </ul>
      </section>

      <section className="grid gap-3 md:grid-cols-2">
        <div className="card p-5">
          <h2 className="font-semibold">Before pricing is published</h2>
          <p className="mt-2 text-sm text-muted">
            Confirm plan boundaries, trial policy, payment capabilities, GST/invoicing and the legal
            entity that will offer the service.
          </p>
        </div>
        <div className="card p-5">
          <h2 className="font-semibold">Before QR codes are printed</h2>
          <p className="mt-2 text-sm text-muted">
            Confirm an owned HTTPS short-link domain and DNS/TLS setup. The local default is for
            development only.
          </p>
        </div>
      </section>

      <Link href="/contact" className="btn-primary inline-flex items-center">
        Contact for pilot details
      </Link>
    </div>
  );
}
