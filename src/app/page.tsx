import Link from "next/link";

export default function HomePage() {
  return (
    <div className="grid gap-10 py-8 md:grid-cols-[1.2fr_1fr] md:items-center">
      <section>
        <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-primary">
          Foundation build
        </p>
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">
          Know which store brings the crowd
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          StoreScan gives every location four long-lived QR codes — Instagram, Facebook, Google
          Review and Website — so printed material stays the same while destinations can change.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/app" className="btn-primary inline-flex items-center">
            Open overview
          </Link>
          <Link href="/api/health" className="nav-link border border-line inline-flex items-center">
            Health check
          </Link>
        </div>
      </section>

      <section className="card p-6" aria-label="Build status">
        <h2 className="text-lg font-semibold">What exists today</h2>
        <ul className="mt-4 space-y-3 text-sm text-muted">
          <li>Phases 0–2: foundation, tenant/store slice and dynamic QR links with redirects.</li>
          <li>Phase 3: tenant-scoped analytics dashboards, APIs and CSV export are implemented.</li>
          <li>Billing, public launch pages and mobile compatibility remain in later phases.</li>
        </ul>
        <p className="mt-5 text-xs text-muted">
          This page contains no customer names, scan figures, testimonials or deployment claims.
        </p>
      </section>
    </div>
  );
}
