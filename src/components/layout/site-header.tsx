import Link from "next/link";
import { QrMark } from "@/components/layout/qr-mark";
import { AuthControls } from "@/components/auth/auth-controls";
import { BrandLockup } from "@/components/layout/brand-lockup";
import { ThemeToggle } from "@/components/layout/theme-toggle";

const navigation = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/app", label: "Overview" },
] as const;

export function SiteHeader({ authEnabled }: { authEnabled: boolean }) {
  return (
    <header className="site-header sticky top-0 z-20 border-b border-line bg-card/95 backdrop-blur">
      <div className="site-header-inner mx-auto flex min-h-[72px] max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
        <Link href="/" className="flex items-center rounded-control">
          <span className="site-brand-default">
            <BrandLockup priority />
          </span>
          <span className="home-brand">
            <span>
              <QrMark className="size-5" />
            </span>
            StoreScan
          </span>
        </Link>

        <div className="home-mobile-controls">
          <ThemeToggle />
          <details className="home-mobile-menu">
            <summary aria-label="Navigation menu">
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </summary>
            <nav aria-label="Mobile">
              {navigation.map(({ href, label }) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
              {authEnabled && <Link href="/sign-in">Sign in</Link>}
            </nav>
          </details>
        </div>

        <div className="site-header-controls flex flex-wrap items-center gap-2">
          <nav aria-label="Main" className="site-nav flex flex-wrap items-center gap-x-1 gap-y-1">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={item.href === "/app" ? "nav-link site-overview" : "nav-link"}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="site-account flex items-center gap-2">
            <ThemeToggle />
            <AuthControls enabled={authEnabled} />
          </div>
        </div>
      </div>
    </header>
  );
}
