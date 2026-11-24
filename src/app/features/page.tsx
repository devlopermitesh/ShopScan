import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";
import { CHANNEL_META } from "@/features/qr/channel-meta";

const features = [
  {
    title: "Four default QR codes per store",
    body: "Each new store receives Instagram, Facebook, Google Review and Website links with immutable slugs.",
  },
  {
    title: "Editable destinations",
    body: "Change where a printed code points without reprinting it. Destinations are validated before a redirect is served.",
  },
  {
    title: "Tenant-scoped analytics",
    body: "Overview, leaderboard, store detail, channel view and compare reports are scoped to the signed-in organization.",
  },
  {
    title: "Honest scan labels",
    body: "Raw hits include bots and previews. Estimated human scans exclude flagged bots and are never presented as verified people.",
  },
  {
    title: "Kolkata business dates",
    body: "Date filters use Asia/Kolkata business days with half-open ranges; charts and exports follow the same boundaries.",
  },
  {
    title: "CSV export",
    body: "Permission-gated exports use the active filters and escape spreadsheet formula triggers in text cells.",
  },
] as const;

export default function FeaturesPage() {
  return (
    <div className="space-y-10 py-8">
      <PageIntro
        eyebrow="Features"
        title="Built around stable printed links and comparable numbers"
        description="These capabilities are implemented in the current foundation build. Operational limits, pricing and hosted availability are not published yet."
      />

      <section aria-label="Feature list" className="grid gap-3 md:grid-cols-2">
        {features.map((feature) => (
          <article key={feature.title} className="card p-5">
            <h2 className="font-semibold">{feature.title}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">{feature.body}</p>
          </article>
        ))}
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-semibold">Default channels</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Object.entries(CHANNEL_META).map(([channel, meta]) => (
            <li key={channel} className="flex items-center gap-2 text-sm">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: meta.accent }}
              />
              {meta.label}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-muted">
          Channel names describe the four default QR slots, not an integration with those platforms.
        </p>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/pricing" className="nav-link border border-line inline-flex items-center">
          Pricing status
        </Link>
        <Link href="/contact" className="btn-primary inline-flex items-center">
          Ask a question
        </Link>
      </div>
    </div>
  );
}
