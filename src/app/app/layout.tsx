import { connection } from "next/server";
import { Suspense } from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { channelAccent } from "@/features/channels/meta";
import { listWorkspaceQrCodes } from "@/features/qr/service";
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
  const canAddStores = permissions.includes("stores:write");
  const [stores, channels, qrCodes] = await Promise.all([
    getPrisma()
      .store.findMany({
        where: { companyId, deletedAt: null },
        select: { id: true, name: true, city: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      })
      .catch(() => []),
    getPrisma()
      .channel.findMany({
        where: { companyId, archivedAt: null },
        select: { id: true, key: true, name: true, icon: true, archivedAt: true },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      })
      .catch(() => []),
    canAddStores ? listWorkspaceQrCodes(auth.context).catch(() => []) : Promise.resolve([]),
  ]);
  const count = stores.length;
  return (
    <DashboardShell
      company={company.name}
      count={count}
      demo={company.name === "StoreScan Dashboard Demo"}
      role={orgRole}
      canAddStores={canAddStores}
      canReadLinks={permissions.includes("links:read")}
      generateStores={stores}
      generateChannels={channels.map((channel) => ({
        id: channel.id,
        key: channel.key,
        name: channel.name,
        accent: channelAccent(channel.icon),
        archived: channel.archivedAt !== null,
      }))}
      qrCodes={qrCodes}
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
