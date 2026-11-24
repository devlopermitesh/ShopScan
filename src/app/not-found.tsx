import Link from "next/link";

export default function NotFound() {
  return (
    <section className="card mx-auto max-w-xl p-8 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-primary">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <p className="mt-3 text-sm text-muted">
        The page you requested does not exist. A scanned QR link with an expired or inactive
        destination shows its own branded status page instead.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary inline-flex items-center">
          Go home
        </Link>
        <Link href="/contact" className="nav-link border border-line inline-flex items-center">
          Contact
        </Link>
      </div>
    </section>
  );
}
