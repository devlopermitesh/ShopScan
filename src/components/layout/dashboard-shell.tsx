import Link from "next/link";

const navigation = [
  { href: "/app", label: "Overview" },
  { href: "/app/stores", label: "Stores" },
  { href: "/app/links", label: "Links" },
  { href: "/app/settings", label: "Settings" },
] as const;

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex w-full gap-6">
      <aside className="hidden w-60 shrink-0 md:block" aria-label="Dashboard navigation">
        <nav className="card sticky top-6 flex flex-col gap-1 p-3">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link">
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1 pb-20 md:pb-0">{children}</div>

      <nav
        aria-label="Mobile dashboard navigation"
        className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-card md:hidden"
      >
        {navigation.map((item) => (
          <Link key={item.href} href={item.href} className="nav-link flex-1 text-center">
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
