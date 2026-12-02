import Link from "next/link";
import { QrMark } from "@/components/layout/qr-mark";
import { BrandLockup } from "@/components/layout/brand-lockup";

const groups = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/pricing", label: "Pricing" },
      { href: "/sign-up", label: "Get started" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About" },
      { href: "/contact", label: "Contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy", label: "Privacy (draft)" },
      { href: "/terms", label: "Terms (draft)" },
      { href: "/refunds", label: "Refund & cancellation (draft)" },
    ],
  },
] as const;

export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-line bg-card">
      <div className="site-footer-inner mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <span className="site-brand-default">
            <BrandLockup />
          </span>
          <span className="home-brand">
            <span>
              <QrMark className="size-5" />
            </span>
            StoreScan
          </span>
          <p className="mt-4 max-w-xs text-sm leading-6 text-muted">
            Multi-store QR links, scan attribution, and analytics for Indian retailers.
            <span className="site-footer-build"> This is an in-development build.</span>
          </p>
          <span className="site-foundation public-chip mt-4">Foundation build</span>
        </div>

        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm font-semibold">{group.title}</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="hover:text-ink">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="site-footer-note border-t border-line px-4 py-5 text-center text-xs leading-5 text-muted">
        Plans, prices, policies and contact details are unverified in this build. Nothing here is an
        offer or published term.
      </div>
    </footer>
  );
}
