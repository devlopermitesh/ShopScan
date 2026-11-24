import Image from "next/image";
import Link from "next/link";
import { AuthControls } from "@/components/auth/auth-controls";

const navigation = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/app", label: "Overview" },
] as const;

export function SiteHeader({ authEnabled }: { authEnabled: boolean }) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold tracking-tight text-ink"
        >
          <Image
            src="/assets/logo.png"
            alt=""
            width={28}
            height={29}
            className="h-7 w-7 object-contain"
            priority
          />
          Store<span className="text-primary">Scan</span>
        </Link>

        <nav aria-label="Main" className="flex flex-wrap items-center gap-x-1 gap-y-1">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link">
              {item.label}
            </Link>
          ))}
          <AuthControls enabled={authEnabled} />
        </nav>
      </div>
    </header>
  );
}
