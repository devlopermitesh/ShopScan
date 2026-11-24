import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";

export const metadata = {
  title: "Pricing — StoreScan",
  description: "Pricing status for the in-development StoreScan build.",
};

const planShapes = [
  {
    name: "Small fleet",
    audience: "For a first store group",
    badge: "Illustrative shape",
  },
  {
    name: "Multi-store",
    audience: "For several locations",
    badge: "Illustrative shape",
  },
  {
    name: "Wider rollout",
    audience: "For broader deployments",
    badge: "Illustrative shape",
  },
] as const;

const confirmationRows = [
  "Store count and QR allocation",
  "History window and exports",
  "Support and handover model",
  "Tax, invoicing and payment flow",
] as const;

const comparisonRows = [
  { capability: "Store locations", detail: "Boundary must be confirmed" },
  { capability: "Dynamic QR codes", detail: "Allowance must be confirmed" },
  { capability: "History window", detail: "Retention must be confirmed" },
  { capability: "CSV export", detail: "Availability must be confirmed" },
  { capability: "Support", detail: "Channels must be confirmed" },
] as const;

const faqs = [
  {
    question: "Are prices published?",
    answer:
      "No. This build does not show prices, discounts, plan limits or a billing cycle. Those details need verification before they can be published.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "No trial length or credit-card requirement is published here. Any future trial term must be confirmed against the real account and payment setup.",
  },
  {
    question: "What happens to printed QR codes if plans change?",
    answer:
      "No paid plans are active in this build. If billing is enabled later, the terms must state what happens to printed codes when a plan lapses before any code is issued commercially.",
  },
  {
    question: "When will these details be confirmed?",
    answer:
      "Plan boundaries, Razorpay capabilities, currency, GST and invoicing all need review before a public pricing page can be published.",
  },
] as const;

export default function PricingPage() {
  return (
    <div className="space-y-16 py-4">
      <PageIntro
        eyebrow="Pricing details"
        title="Plan details stay unpublished until they are verified"
        description="This page keeps the structure of a pricing page without presenting a price, allowance, trial, discount or availability claim."
      />

      <div className="flex justify-center" aria-label="Billing cycle status">
        <div className="inline-flex items-center rounded-full border border-line bg-card p-1.5 shadow-sm">
          <span className="rounded-full bg-canvas px-4 py-2 text-sm font-semibold">
            Billing cycle
          </span>
          <span className="px-4 py-2 text-sm text-muted">Not published</span>
        </div>
      </div>

      <section aria-label="Illustrative plan shapes" className="grid gap-4 lg:grid-cols-3">
        {planShapes.map((plan) => (
          <article key={plan.name} className="card flex flex-col p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{plan.name}</h2>
              <span className="public-chip">{plan.badge}</span>
            </div>
            <p className="mt-2 text-sm text-muted">{plan.audience}</p>

            <div className="mt-6 rounded-control border border-line bg-canvas p-5">
              <p className="text-3xl font-bold tracking-tight">—</p>
              <p className="mt-1 text-xs uppercase tracking-wide text-muted">Price not published</p>
            </div>

            <ul className="mt-6 flex-1 space-y-3 text-sm text-muted">
              {confirmationRows.map((row) => (
                <li key={row} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary"
                  />
                  <span>{row}</span>
                </li>
              ))}
            </ul>

            <Link
              href="/contact"
              className="btn-secondary mt-6 inline-flex items-center justify-center"
            >
              Ask about this shape
            </Link>
          </article>
        ))}
      </section>

      <section aria-labelledby="comparison-heading" className="space-y-5">
        <div className="mx-auto max-w-2xl text-center">
          <p className="public-eyebrow">Comparison structure</p>
          <h2 id="comparison-heading" className="mt-5 text-3xl font-bold tracking-tight">
            Every field still needs a reviewed answer
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            The rows mirror the questions a pricing table must answer. No cell is filled with an
            invented number.
          </p>
        </div>

        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-canvas text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-4 font-medium">Capability</th>
                <th className="px-5 py-4 font-medium">Small fleet</th>
                <th className="px-5 py-4 font-medium">Multi-store</th>
                <th className="px-5 py-4 font-medium">Wider rollout</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.capability} className="border-t border-line">
                  <td className="px-5 py-4">
                    <span className="font-medium">{row.capability}</span>
                    <span className="mt-1 block text-xs text-muted">{row.detail}</span>
                  </td>
                  <td className="px-5 py-4 text-muted">To confirm</td>
                  <td className="px-5 py-4 text-muted">To confirm</td>
                  <td className="px-5 py-4 text-muted">To confirm</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="faq-heading" className="space-y-5">
        <div className="mx-auto max-w-2xl text-center">
          <p className="public-eyebrow">Common inquiries</p>
          <h2 id="faq-heading" className="mt-5 text-3xl font-bold tracking-tight">
            Pricing questions we cannot answer yet
          </h2>
        </div>
        <div className="mx-auto grid max-w-3xl gap-3">
          {faqs.map((faq) => (
            <details key={faq.question} className="card p-5">
              <summary className="cursor-pointer font-semibold">{faq.question}</summary>
              <p className="mt-3 text-sm leading-6 text-muted">{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="card p-8 text-center">
        <p className="public-kicker">Pilot details</p>
        <h2 className="mt-2 text-2xl font-semibold">Ask before anything is published</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-muted">
          The pilot planning target is 24 stores and 96 QR codes. That is a scope note, not a plan
          limit, capacity guarantee or price.
        </p>
        <Link href="/contact" className="btn-primary mt-6 inline-flex items-center">
          Contact for pilot details
        </Link>
      </section>
    </div>
  );
}
