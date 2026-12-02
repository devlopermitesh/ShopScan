import Link from "next/link";
import { connection } from "next/server";
import { LinksManager } from "@/components/qr/links-manager";
import { StoreEditor } from "@/components/analytics/store-editor";
import {
  numberLabel,
  WorkspaceHeading,
  WorkspaceNotice,
} from "@/components/analytics/workspace-ui";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { leaderboardQuerySchema } from "@/features/analytics/schemas";
import { getStoreDirectory } from "@/features/analytics/service";
import { listWorkspaceQrCodes } from "@/features/qr/service";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { flattenSearchParams } from "@/lib/search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function LinksPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const auth = await authorizeWorkspacePage("links:read");
  if (!auth.ok)
    return <WorkspaceNotice error>QR codes are unavailable for this account.</WorkspaceNotice>;

  const filters = flattenSearchParams(await searchParams);
  const items = await listWorkspaceQrCodes(auth.context).catch(() => null);
  const canReadReports = auth.context.permissions.includes("reports:read");
  const canAddStores = auth.context.permissions.includes("stores:write");
  const rows =
    canReadReports && items?.length
      ? await getStoreDirectory(
          auth.context,
          { ...leaderboardQuerySchema.parse({}), limit: items.length },
          1,
        )
          .then((data) => data.items)
          .catch(() => [])
      : [];
  const active = items?.filter((item) => item.storeActive && item.status === "ACTIVE").length ?? 0;
  const selectedStore = items?.find((item) => item.storeId === filters.store)?.storeId;

  return (
    <section className="workspace-stack">
      <WorkspaceHeading
        title="Links & QR codes"
        badge={
          items && (
            <>
              <span className="workspace-pill">{numberLabel(items.length)} QR codes</span>
              <span className="workspace-pill workspace-pill-positive">
                <span className="workspace-dot" />
                Active routing ({numberLabel(active)}/{numberLabel(items.length)})
              </span>
            </>
          )
        }
        description="Manage in-store QR destinations, short links, and printable assets."
        actions={
          <>
            {items?.length ? (
              <Link
                prefetch={false}
                download
                className="workspace-button workspace-button-secondary"
                href="/api/v1/qr-codes/download"
              >
                <WorkspaceIcon name="download" />
                Download all SVGs
              </Link>
            ) : null}
            {canAddStores && <StoreEditor />}
          </>
        }
      />
      {items ? (
        <LinksManager
          key={selectedStore ?? "fleet"}
          items={items}
          analytics={rows}
          canManageLinks={auth.context.permissions.includes("links:write")}
          selectedStore={selectedStore}
          initialSearch={filters.search}
        />
      ) : (
        <WorkspaceNotice error>
          QR links could not be loaded. Refresh the page to try again.
        </WorkspaceNotice>
      )}
    </section>
  );
}
