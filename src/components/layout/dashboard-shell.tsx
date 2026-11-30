"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { QrMark } from "@/components/layout/qr-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AccountMenu } from "@/components/auth/account-menu";
import {
  GenerateQrDialog,
  type GenerateQrChannel,
  type GenerateQrStore,
} from "@/components/qr/generate-qr-dialog";
import type { QrCodeView } from "@/features/qr/types";
import { WorkspaceIcon, type WorkspaceIconName } from "./workspace-icon";

const navigation = [
  { href: "/app", label: "Dashboard", icon: "overview" },
  { href: "/app/stores", label: "Stores", icon: "store" },
  { href: "/app/links", label: "Links", icon: "qr" },
  { href: "/app/channels", label: "Channels", icon: "channel" },
  { href: "/app/settings", label: "Settings", icon: "settings" },
] as const satisfies ReadonlyArray<{ href: string; label: string; icon: WorkspaceIconName }>;

function DashboardLinks({ pathname }: { pathname: string }) {
  return navigation.map(({ href, label, icon }) => {
    const active = pathname === href || (href !== "/app" && pathname.startsWith(`${href}/`));
    return (
      <Link
        key={href}
        href={href}
        aria-current={pathname === href ? "page" : active ? "location" : undefined}
      >
        <WorkspaceIcon name={icon} />
        <span>{label}</span>
      </Link>
    );
  });
}

export function DashboardShell({
  children,
  company,
  count,
  demo,
  canAddStores,
  canReadLinks,
  role,
  generateStores,
  generateChannels,
  qrCodes,
}: {
  children: ReactNode;
  company: string;
  count: number | null;
  demo: boolean;
  canAddStores: boolean;
  canReadLinks: boolean;
  role: string | null;
  generateStores: GenerateQrStore[];
  generateChannels: GenerateQrChannel[];
  qrCodes: QrCodeView[];
}) {
  const pathname = usePathname();
  const title = pathname.startsWith("/app/channels/")
    ? "Channels"
    : (navigation.find(
        ({ href }) => href !== "/app" && (pathname === href || pathname.startsWith(`${href}/`)),
      )?.label ?? "Dashboard");

  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">
        <Link href="/" className="workspace-brand">
          <span>
            <QrMark />
          </span>{" "}
          StoreScan
        </Link>
        <nav className="workspace-nav" aria-label="Dashboard">
          <DashboardLinks pathname={pathname} />
        </nav>
        <div className="workspace-org">
          <span className="workspace-icon-box">
            <WorkspaceIcon name="store" />
          </span>
          <span>
            <strong>{company}</strong>
            <small>
              {role === "org:admin" ? "Admin" : role === "org:member" ? "Member" : "Organization"}
            </small>
          </span>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-topbar-title">
            <strong>{title}</strong>
            {count !== null && (
              <span className="workspace-pill">
                {count} retail {count === 1 ? "store" : "stores"}
              </span>
            )}
            {demo && <span className="workspace-pill workspace-demo">Demo data</span>}
          </div>
          <div className="workspace-actions">
            <ThemeToggle />
            {canAddStores ? (
              <GenerateQrDialog
                stores={generateStores}
                channels={generateChannels}
                qrCodes={qrCodes}
              />
            ) : canReadLinks ? (
              <Link
                className="workspace-button workspace-button-primary workspace-generate"
                aria-label="Manage QR codes"
                href="/app/links#store-deployments"
              >
                <WorkspaceIcon name="qr" />
                <span>Manage QR</span>
              </Link>
            ) : null}
            <AccountMenu />
          </div>
        </header>
        <div className="workspace-content">{children}</div>
      </div>
      <nav aria-label="Mobile dashboard" className="workspace-nav workspace-mobile-nav">
        <DashboardLinks pathname={pathname} />
      </nav>
    </div>
  );
}
