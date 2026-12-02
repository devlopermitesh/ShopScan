import { Suspense } from "react";
import { SiteNavigation, SiteNavigationLinks } from "@/components/layout/site-navigation";
import Link from "next/link";
import { QrMark } from "@/components/layout/qr-mark";
import { AuthControls } from "@/components/auth/auth-controls";
import { BrandLockup } from "@/components/layout/brand-lockup";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function SiteHeader({ authEnabled }: { authEnabled: boolean }) {
  return (
    <header className="site-header sticky top-0 z-20 border-b border-line bg-card/95 backdrop-blur">
      <div className="site-header-inner mx-auto flex min-h-[72px] max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
        <Link href="/" aria-label="StoreScan home" className="flex items-center rounded-control">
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

        <nav aria-label="Main" className="site-nav flex items-center gap-1">
          <Suspense fallback={<SiteNavigationLinks />}>
            <SiteNavigation />
          </Suspense>
        </nav>
        <div className="site-account flex items-center gap-2">
          <div className="site-desktop-theme">
            <ThemeToggle />
          </div>
          <AuthControls enabled={authEnabled} />
          <Suspense>
            <SiteNavigation mobile />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
