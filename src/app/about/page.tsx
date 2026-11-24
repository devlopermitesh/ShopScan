import Link from "next/link";
import { PageIntro } from "@/components/marketing/page-intro";

export default function AboutPage() {
  return (
    <div className="space-y-10 py-8">
      <PageIntro
        eyebrow="About"
        title="A focused tool for multi-store QR measurement"
        description="StoreScan is being built as a single application for managing long-lived QR links and comparing scan patterns across locations."
      />

      <section className="grid gap-6 md:grid-cols-2">
        <article className="card p-6">
          <h2 className="text-lg font-semibold">The problem</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            Printed QR codes are expensive to replace, while campaign links need to change. Stores
            also need a simple way to see which location and channel is driving scans without
            pretending that every hit is a verified person.
          </p>
        </article>
        <article className="card p-6">
          <h2 className="text-lg font-semibold">The approach</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            One Clerk organization maps to one company. A company owns stores; each store gets four
            immutable channel slugs. Redirects stay public and fast, while analytics are read from
            tenant-scoped daily aggregates.
          </p>
        </article>
      </section>

      <section className="card p-6">
        <h2 className="text-lg font-semibold">How this build is labelled</h2>
        <ul className="mt-4 space-y-3 text-sm leading-6 text-muted">
          <li>
            Demo destinations use <code>example.com</code> and are not real customer links.
          </li>
          <li>Preview charts are illustrative and contain no measured scan figures.</li>
          <li>Legal and pricing pages are drafts until the required details are verified.</li>
          <li>Best-effort telemetry is not described as exactly-once event tracking.</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/features" className="btn-primary inline-flex items-center">
          See features
        </Link>
        <Link href="/contact" className="nav-link border border-line inline-flex items-center">
          Contact
        </Link>
      </div>
    </div>
  );
}
