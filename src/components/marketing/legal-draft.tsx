export function LegalDraftNotice() {
  return (
    <aside className="card mb-6 border-primary/40 bg-card p-5" role="note">
      <p className="text-sm font-semibold text-primary">DRAFT TEMPLATE — NOT AN EFFECTIVE POLICY</p>
      <p className="mt-2 text-sm text-muted">
        This page is a build artefact, not legal advice or a published policy. All bracketed fields
        must be completed and reviewed before launch. No service is being offered on these terms.
      </p>
    </aside>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-6 text-muted">{children}</div>
    </section>
  );
}

export function Placeholder({ children }: { children: React.ReactNode }) {
  return <span className="rounded bg-canvas px-1.5 py-0.5 text-ink">[{children}]</span>;
}
