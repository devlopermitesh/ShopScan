import Link from "next/link";
import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { StoreEditor } from "@/components/analytics/store-editor";
import { StoreRankTable } from "@/components/analytics/store-rank-table";
import {
  daysInPeriod,
  decimalLabel,
  numberLabel,
  WorkspaceNotice,
} from "@/components/analytics/workspace-ui";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/layout/workspace-icon";
import { leaderboardQuerySchema } from "@/features/analytics/schemas";
import {
  getStoreDirectory,
  listAnalyticsStores,
  listChannelOptions,
} from "@/features/analytics/service";
import { analyticsHref } from "@/features/analytics/tokens";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { flattenSearchParams } from "@/lib/search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function StoresPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const auth = await authorizeWorkspacePage("reports:read");
  if (!auth.ok)
    return (
      <WorkspaceNotice error>The store directory is unavailable for this account.</WorkspaceNotice>
    );

  const raw = flattenSearchParams(await searchParams);
  const parsed = leaderboardQuerySchema.safeParse({ ...raw, limit: 8 });
  const query = parsed.success ? parsed.data : leaderboardQuerySchema.parse({ limit: 8 });
  const requestedPage = Number(raw.page);
  const page = Number.isSafeInteger(requestedPage) ? requestedPage : 1;
  const [directory, legacy, channels] = await Promise.all([
    getStoreDirectory(auth.context, query, page).catch(() => null),
    query.cursor ? listAnalyticsStores(auth.context, query).catch(() => null) : null,
    listChannelOptions(auth.context).catch(() => []),
  ]);

  const rows = legacy?.items ?? directory?.items ?? [];
  const pages = directory
    ? [...new Set([1, directory.page - 1, directory.page, directory.page + 1, directory.pageCount])]
        .filter((index) => index > 0 && index <= directory.pageCount)
        .sort((a, b) => a - b)
    : [];
  const target = (index: number) =>
    analyticsHref("/app/stores", query, { page: index, cursor: undefined });
  const days = directory ? daysInPeriod(directory.period) : 1;
  const leading = directory?.leading;
  const codes = directory?.activeCodes ?? 0;
  const summaries: Array<{
    label: string;
    value: string;
    description: string;
    icon: WorkspaceIconName;
    detail?: string;
  }> = [
    {
      label: "Top scan cluster",
      value: leading && leading[1].scans > 0 ? leading[0] : "—",
      description: "City or cluster with the most estimated scans.",
      icon: "trend",
      detail:
        leading && leading[1].scans > 0
          ? `${numberLabel(leading[1].scans)} scans · ${decimalLabel(leading[1].scans / leading[1].count / days)} per store/day`
          : undefined,
    },
    {
      label: "Store coverage",
      value: `${numberLabel(directory?.active ?? 0)} active stores`,
      description: "Locations available in this organization.",
      icon: "location",
      detail: `${numberLabel(directory?.inactive ?? 0)} inactive`,
    },
    {
      label: "Physical QR touchpoints",
      value: `${numberLabel(codes)} active QR codes`,
      description: "Codes currently active across these stores.",
      icon: "qr",
    },
  ];

  return (
    <section className="workspace-stack">
      <h1 className="sr-only">Stores</h1>
      <AnalyticsFilters
        basePath="/app/stores"
        state={query}
        channels={channels}
        showSearch
        canExport={auth.context.permissions.includes("reports:export")}
        actions={
          auth.context.permissions.includes("stores:write") && (
            <StoreEditor label="Add new store" initiallyOpen={raw.add === "1"} />
          )
        }
        searchSummary={
          directory && (
            <span className="workspace-pill">
              <span className="workspace-dot" style={{ color: "var(--color-positive)" }} />
              {directory.active} active · {directory.inactive} inactive
            </span>
          )
        }
      />
      {!directory ? (
        <WorkspaceNotice error>
          Store analytics could not be loaded. Refresh the page to try again.
        </WorkspaceNotice>
      ) : (
        <section
          className="workspace-card workspace-enter"
          aria-label="Store performance and directory"
        >
          {rows.length ? (
            <StoreRankTable
              rows={rows}
              state={query}
              mode="directory"
              rankOffset={legacy ? 0 : directory.start}
              maximum={directory.maximum}
              days={days}
            />
          ) : (
            <div className="workspace-pad">
              <p className="workspace-description">No matching stores.</p>
              <Link href="/app/stores" className="workspace-link">
                Reset filters
              </Link>
            </div>
          )}
          <div className="workspace-table-footer">
            <span>
              {legacy
                ? `Showing ${rows.length} stores`
                : rows.length
                  ? `Showing ${directory.start + 1}–${directory.start + rows.length} of ${directory.total} stores`
                  : "Showing 0 stores"}
            </span>
            {legacy ? (
              <nav className="workspace-pagination" aria-label="Store pages">
                <Link href={target(1)}>First page</Link>
                {legacy.nextCursor && (
                  <Link href={analyticsHref("/app/stores", query, { cursor: legacy.nextCursor })}>
                    Next
                  </Link>
                )}
              </nav>
            ) : (
              directory.pageCount > 1 && (
                <nav className="workspace-pagination" aria-label="Store pages">
                  {directory.page > 1 ? (
                    <Link href={target(directory.page - 1)}>Previous</Link>
                  ) : (
                    <span aria-disabled="true">Previous</span>
                  )}
                  {pages.map((index) => (
                    <Link
                      key={index}
                      href={target(index)}
                      aria-current={index === directory.page ? "page" : undefined}
                      aria-label={`Page ${index}`}
                    >
                      {index}
                    </Link>
                  ))}
                  {directory.page < directory.pageCount ? (
                    <Link href={target(directory.page + 1)}>Next</Link>
                  ) : (
                    <span aria-disabled="true">Next</span>
                  )}
                </nav>
              )
            )}
          </div>
        </section>
      )}
      {directory && (
        <div className="workspace-insights">
          {summaries.map((summary) => (
            <article className="workspace-card workspace-pad workspace-enter" key={summary.label}>
              <div className="workspace-between">
                <p className="workspace-kicker">{summary.label}</p>
                <span className="workspace-icon-box">
                  <WorkspaceIcon name={summary.icon} />
                </span>
              </div>
              <h2 className="mt-4">{summary.value}</h2>
              <p className="workspace-description">{summary.description}</p>
              {summary.detail && <p className="workspace-description mt-4">{summary.detail}</p>}
              {summary.icon === "qr" && auth.context.permissions.includes("links:read") && (
                <Link className="workspace-link mt-4 inline-block" href="/app/links">
                  Manage QR codes
                </Link>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
