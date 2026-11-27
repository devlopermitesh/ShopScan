import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { WorkspaceDonut, WorkspaceTrend } from "@/components/analytics/workspace-charts";
import { StoreRankTable } from "@/components/analytics/store-rank-table";
import { StoreEditor } from "@/components/analytics/store-editor";
import {
  daysInPeriod,
  numberLabel,
  percentLabel,
  periodLabel,
  ratio,
  WorkspaceNotice,
} from "@/components/analytics/workspace-ui";
import { WorkspaceIcon, type WorkspaceIconName } from "@/components/layout/workspace-icon";
import { analyticsQuerySchema } from "@/features/analytics/schemas";
import { getOverview } from "@/features/analytics/service";
import { analyticsHref } from "@/features/analytics/tokens";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { flattenSearchParams } from "@/lib/search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense
      fallback={
        <p className="workspace-card workspace-pad workspace-description" role="status">
          Loading dashboard…
        </p>
      }
    >
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const auth = await authorizeWorkspacePage("reports:read");
  if (!auth.ok)
    return (
      <WorkspaceNotice error>Dashboard analytics are unavailable for this account.</WorkspaceNotice>
    );

  const parsed = analyticsQuerySchema.safeParse(flattenSearchParams(await searchParams));
  const query = parsed.success ? parsed.data : analyticsQuerySchema.parse({});
  const result = await getOverview(auth.context, query).catch(() => null);
  const { topStore, topChannel, comparison } = result ?? {};
  const scans = result?.totals.humanScans ?? 0;
  const days = result ? daysInPeriod(result.period) : 1;
  const delta = comparison ? comparison.current.humanScans - comparison.previous.humanScans : 0;
  const change = comparison?.humanScanChangePct ?? 0;
  const leaderMeta = topChannel ? CHANNEL_META[topChannel.channel] : null;
  const channel =
    query.channel === "all" ? (topChannel?.channel.toLowerCase() ?? "instagram") : query.channel;

  const cards: Array<{
    label: string;
    value: string;
    detail: string;
    icon: WorkspaceIconName;
    share?: string;
    color?: string;
    link?: string;
    trend?: number;
  }> = [
    {
      label: "Total scans",
      value: numberLabel(scans),
      detail: `${numberLabel(result?.totals.rawHits ?? 0)} raw hits`,
      icon: "qr",
    },
    {
      label: "Top performing store",
      value: topStore?.storeName ?? "—",
      detail: topStore ? `${numberLabel(topStore.humanScans)} scans logged` : "No store activity",
      icon: "store",
      share: topStore ? percentLabel(ratio(topStore.humanScans, scans)) : undefined,
      link: topStore ? analyticsHref(`/app/stores/${topStore.storeId}`, query) : undefined,
    },
    {
      label: "Top acquisition channel",
      value: leaderMeta?.label ?? "—",
      detail: topChannel ? `${numberLabel(topChannel.humanScans)} scans` : "No channel activity",
      icon: "channel",
      share: topChannel ? percentLabel(ratio(topChannel.humanScans, scans)) : undefined,
      color: leaderMeta?.accent,
      link: topChannel ? analyticsHref(`/app/channels/${channel}`, query, { channel }) : undefined,
    },
    {
      label: `Vs previous ${days === 1 ? "day" : `${days} days`}`,
      value: `${change > 0 ? "+" : ""}${percentLabel(change)}`,
      detail: `${delta > 0 ? "+" : ""}${numberLabel(delta)} scans this period`,
      icon: "trend",
      trend: change,
    },
  ];

  return (
    <section className="workspace-stack" aria-label="Dashboard">
      <h1 className="sr-only">Dashboard</h1>
      <AnalyticsFilters
        basePath="/app"
        state={query}
        canExport={auth.context.permissions.includes("reports:export")}
        actions={
          auth.context.permissions.includes("stores:write") && (
            <StoreEditor label="Create store QR codes" />
          )
        }
      />
      {!result ? (
        <WorkspaceNotice error>
          Analytics could not be loaded. Refresh the page to try again.
        </WorkspaceNotice>
      ) : (
        <>
          <div className="workspace-metrics">
            {cards.map((card, index) => (
              <article
                key={card.label}
                className={`workspace-card workspace-pad workspace-metric workspace-enter${index === 0 ? " workspace-metric-highlight" : ""}`}
              >
                <p className="workspace-kicker">{card.label}</p>
                <span className="workspace-icon-box">
                  <WorkspaceIcon name={card.icon} />
                </span>
                <div
                  className={`workspace-metric-value${card.trend ? (card.trend > 0 ? " is-positive" : " is-negative") : ""}`}
                >
                  {card.color && <span className="workspace-dot" style={{ color: card.color }} />}
                  {card.link ? (
                    <Link className="workspace-store-name" href={card.link}>
                      {card.value}
                    </Link>
                  ) : (
                    card.value
                  )}
                </div>
                <div className="workspace-metric-footer">
                  <span className="workspace-description">{card.detail}</span>
                  {card.share && <span className="workspace-pill">{card.share} share</span>}
                </div>
              </article>
            ))}
          </div>
          <div className="workspace-split workspace-enter">
            <WorkspaceTrend
              key={`${result.period.from}/${result.period.to}/${query.channel}`}
              title="Daily scans trend"
              description={`Estimated scans across QR touchpoints · ${periodLabel(result.period)}`}
              labels={result.dailySeries.map(({ date }) => date)}
              series={[
                {
                  label: "Estimated scans",
                  color: "var(--workspace-orange)",
                  values: result.dailySeries.map((point) => point.humanScans),
                },
              ]}
              average={scans / days}
            />
            <WorkspaceDonut slices={result.channelSplit} total={scans} />
          </div>
          <section className="workspace-card workspace-enter">
            <div className="workspace-pad workspace-between">
              <div>
                <div className="workspace-inline">
                  <h2>Top 5 stores</h2>
                  <span className="workspace-pill workspace-demo">Scan rank</span>
                </div>
                <p className="workspace-description">
                  Ranked by estimated scan volume in the selected period
                </p>
              </div>
              <Link className="workspace-link" href={analyticsHref("/app/stores", query)}>
                View all stores <span aria-hidden="true">›</span>
              </Link>
            </div>
            {scans && result.topStores.length ? (
              <StoreRankTable rows={result.topStores} state={query} days={days} />
            ) : (
              <p className="workspace-pad workspace-description">
                No scans recorded for this range.{" "}
                <Link className="workspace-link" href="/app?range=30d&channel=all">
                  Reset filters
                </Link>
              </p>
            )}
          </section>
          <Link
            className="workspace-link justify-self-start"
            href={analyticsHref(`/app/channels/${channel}`, query, { channel })}
          >
            Explore channel rankings <span aria-hidden="true">›</span>
          </Link>
        </>
      )}
    </section>
  );
}
