import Link from "next/link";

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <p className="public-eyebrow">404</p>
      <h1 className="mt-6 text-4xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-4 text-sm leading-7 text-muted">
        The page you requested does not exist. A scanned QR link with an inactive destination shows
        its own minimal status page instead.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary inline-flex items-center">
          Go home
        </Link>
        <Link href="/contact" className="btn-secondary inline-flex items-center">
          Contact
        </Link>
      </div>
    </section>
  );
}
