import Link from "next/link";
import { CHANNEL_META } from "@/features/qr/channel-meta";

const steps = [
  {
    title: "Add a store",
    body: "Create a location and receive four default QR codes, one for each channel.",
  },
  {
    title: "Keep the printed link",
    body: "The short URL never changes. Update the destination when a campaign or page changes.",
  },
  {
    title: "Compare the results",
    body: "Review tenant-scoped analytics by date, store and channel with bot hits reported separately.",
  },
] as const;

const previewBars = [
  { label: "Store A", width: "78%" },
  { label: "Store B", width: "56%" },
  { label: "Store C", width: "41%" },
  { label: "Store D", width: "24%" },
] as const;

export default function HomePage() {
  return (
    <div className="space-y-16 py-8">
      <section className="grid gap-10 md:grid-cols-[1.2fr_1fr] md:items-center">
        <div>
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">
            In development
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
            Know which store brings the crowd
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            StoreScan gives every location four long-lived QR codes — Instagram, Facebook, Google
            Review and Website — so printed material stays the same while destinations can change.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/features" className="btn-primary inline-flex items-center">
              Explore features
            </Link>
            <Link href="/sign-up" className="nav-link border border-line inline-flex items-center">
              Get started
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted">
            This is a foundation build. No customer results, testimonials or deployment claims are
            shown.
          </p>
        </div>

        <div className="card p-6" aria-label="Interface preview">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Analytics preview</h2>
            <span className="rounded-control border border-line px-2 py-1 text-xs text-muted">
              DEMO
            </span>
          </div>
          <p className="mt-2 text-sm text-muted">
            Illustrative layout only — no customer data or measured scans.
          </p>
          <div className="mt-6 space-y-4">
            {previewBars.map((bar) => (
              <div key={bar.label}>
                <div className="flex justify-between text-xs text-muted">
                  <span>{bar.label}</span>
                  <span>Illustrative</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-canvas">
                  <div
                    aria-hidden="true"
                    className="h-2 rounded-full bg-primary"
                    style={{ width: bar.width }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 border-t border-line pt-4 text-xs text-muted">
            Human scans and raw hits are reported separately in the real dashboard.
          </p>
        </div>
      </section>

      <section aria-labelledby="channels-heading" className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            Four channels per store
          </p>
          <h2 id="channels-heading" className="mt-2 text-2xl font-semibold">
            One standee can cover every destination
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(CHANNEL_META).map(([channel, meta]) => (
            <div
              key={channel}
              className="card p-5"
              style={{ borderTopColor: meta.accent, borderTopWidth: 4 }}
            >
              <p className="font-semibold">{meta.label}</p>
              <p className="mt-2 text-sm text-muted">
                A stable printed link with a destination that can be edited later.
              </p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="steps-heading" className="space-y-5">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">How it works</p>
          <h2 id="steps-heading" className="mt-2 text-2xl font-semibold">
            From printed code to comparable numbers
          </h2>
        </div>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="card p-5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-white">
                {index + 1}
              </span>
              <h3 className="mt-4 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="card flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Ready to see your numbers?</h2>
          <p className="mt-2 text-sm text-muted">
            The pilot planning target is 24 stores and 96 QR codes. Capacity and pricing are not
            published claims.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/pricing" className="nav-link border border-line inline-flex items-center">
            Pricing status
          </Link>
          <Link href="/contact" className="btn-primary inline-flex items-center">
            Contact
          </Link>
        </div>
      </section>
    </div>
  );
}
