import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { getPrisma } from "@/lib/db/client";
import "./workspace.css";

async function TenantWorkspace({ children }: { children: React.ReactNode }) {
  // Early authorization errors can generate a request ID before Clerk reads the request.
  await connection();
  const auth = await authorizeWorkspacePage(null);
  if (!auth.ok) {
    return (
      <p className="workspace-status" role="alert">
        The workspace could not be loaded. Refresh the page to try again.
      </p>
    );
  }

  const { company, companyId, orgRole, permissions } = auth.context;
  const count = await getPrisma()
    .store.count({ where: { companyId, deletedAt: null } })
    .catch(() => null);
  return (
    <DashboardShell
      company={company.name}
      count={count}
      demo={company.name === "StoreScan Dashboard Demo"}
      role={orgRole}
      canAddStores={permissions.includes("stores:write")}
      canReadLinks={permissions.includes("links:read")}
    >
      {children}
    </DashboardShell>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dashboard-workspace">
      <Suspense
        fallback={
          <p className="workspace-status" role="status">
            Loading workspace…
          </p>
        }
      >
        <TenantWorkspace>{children}</TenantWorkspace>
      </Suspense>
    </div>
  );
}
