import Link from "next/link";
import type { ReactNode } from "react";

export function MarketingHeading({
  eyebrow,
  title,
  children,
  centered = false,
  id,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
  centered?: boolean;
  id?: string;
}) {
  return (
    <div className={centered ? "marketing-heading is-centered" : "marketing-heading"}>
      {eyebrow && <p className="marketing-kicker">{eyebrow}</p>}
      <h2 id={id}>{title}</h2>
      {children && <p className="marketing-description">{children}</p>}
    </div>
  );
}

export function MarketingActions({
  primary = "Get started",
  secondary = "Schedule a walkthrough",
  primaryHref = "/sign-up",
  secondaryHref = "/contact",
}: {
  primary?: string;
  secondary?: string;
  primaryHref?: string;
  secondaryHref?: string;
}) {
  return (
    <div className="marketing-actions">
      <Link href={primaryHref} className="marketing-button marketing-button-primary">
        {primary}
      </Link>
      <Link href={secondaryHref} className="marketing-button marketing-button-secondary">
        {secondary}
      </Link>
    </div>
  );
}

export function MarketingCta({
  eyebrow,
  title,
  children,
  accent = false,
  primary,
  primaryHref,
}: {
  eyebrow: string;
  title: string;
  children: ReactNode;
  accent?: boolean;
  primary?: string;
  primaryHref?: string;
}) {
  return (
    <section className={`marketing-cta marketing-reveal${accent ? " is-accent" : ""}`}>
      <span className="marketing-pill">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{children}</p>
      <MarketingActions primary={primary} primaryHref={primaryHref} />
    </section>
  );
}

export function MarketingSteps() {
  const steps = [
    [
      "Add your stores",
      "Create store locations and add your links for Instagram, Facebook, Google Reviews, or the web.",
    ],
    [
      "Print or order standees",
      "Download your store QR codes for acrylic countertop stands, window stickers, or table tents.",
    ],
    [
      "Watch the numbers roll in",
      "See which stores and channels drive scans, and compare activity across your locations.",
    ],
  ];
  return (
    <section className="marketing-section">
      <MarketingHeading eyebrow="Deployment" title="Up and running in three effortless steps">
        Use your existing counters and printed materials to put your digital channels within reach.
      </MarketingHeading>
      <ol className="marketing-grid marketing-grid-3">
        {steps.map(([title, text], index) => (
          <li key={title} className="marketing-card marketing-reveal">
            <span className="marketing-step" aria-hidden="true">
              0{index + 1}
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function QrIllustration({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <div className={`marketing-illustration ${className ?? ""}`}>{children}</div>;
}
