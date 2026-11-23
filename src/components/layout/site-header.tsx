import Link from "next/link";
import { AuthControls } from "@/components/auth/auth-controls";

export function SiteHeader({ authEnabled }: { authEnabled: boolean }) {
  return (
    <header className="border-b border-line bg-card">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-lg font-bold tracking-tight text-ink">
          Store<span className="text-primary">Scan</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          <Link href="/" className="nav-link">
            Home
          </Link>
          <Link href="/app" className="nav-link">
            Overview
          </Link>
          <AuthControls enabled={authEnabled} />
        </nav>
      </div>
    </header>
  );
}
