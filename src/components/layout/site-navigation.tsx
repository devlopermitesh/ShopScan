"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { ThemeToggle } from "./theme-toggle";

const navigation = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

export function SiteNavigationLinks({
  pathname,
  onNavigate,
}: {
  pathname?: string | null;
  onNavigate?: () => void;
}) {
  return navigation.map(({ href, label }) => (
    <Link
      key={href}
      href={href}
      className="nav-link site-nav-link"
      aria-current={pathname === href ? "page" : undefined}
      onNavigate={onNavigate}
    >
      {label}
    </Link>
  ));
}

export function SiteNavigation({ mobile = false }: { mobile?: boolean }) {
  const pathname = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);

  function closeMenu() {
    if (menu.current) menu.current.open = false;
  }

  if (!mobile) return <SiteNavigationLinks pathname={pathname} />;

  return (
    <div className="home-mobile-controls">
      <details
        key={pathname}
        ref={menu}
        className="home-mobile-menu"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menu.current?.open) {
            closeMenu();
            menu.current.querySelector("summary")?.focus();
          }
        }}
      >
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
          <SiteNavigationLinks pathname={pathname} onNavigate={closeMenu} />
          <div className="mobile-menu-theme">
            <span>Theme</span>
            <ThemeToggle />
          </div>
        </nav>
      </details>
    </div>
  );
}
