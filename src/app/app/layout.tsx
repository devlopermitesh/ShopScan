import { Suspense } from "react";
import { TenantGate } from "@/components/auth/tenant-gate";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardShell>
      <Suspense fallback={<p className="text-sm text-muted">Loading account…</p>}>
        <TenantGate>{children}</TenantGate>
      </Suspense>
    </DashboardShell>
  );
}
