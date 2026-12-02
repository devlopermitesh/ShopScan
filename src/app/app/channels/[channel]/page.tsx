import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { RefreshTelemetry } from "@/components/analytics/refresh-telemetry";
import { ChannelRankings } from "@/components/analytics/channel-rankings";
import {
  daysInPeriod,
  decimalLabel,
  ExportCsv,
  numberLabel,
  percentLabel,
  periodLabel,
  ratio,
  TrendPill,
  VolumeBar,
  WorkspaceHeading,
  WorkspaceNotice,
} from "@/components/analytics/workspace-ui";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { analyticsHref } from "@/features/analytics/tokens";
import { analyticsQuerySchema, singleChannelTokenSchema } from "@/features/analytics/schemas";
import {
  channelFromToken,
  getChannelDetail,
  listChannelOptions,
} from "@/features/analytics/service";
import { channelPresentation } from "@/features/channels/presentation";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { flattenSearchParams } from "@/lib/search-params";

type Params = Promise<{ channel: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ChannelPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await connection();
  const auth = await authorizeWorkspacePage("reports:read");
  if (!auth.ok)
    return (
      <WorkspaceNotice error>Channel analytics are unavailable for this account.</WorkspaceNotice>
    );

  const { channel: rawChannel } = await params;
  const tokenResult = singleChannelTokenSchema.safeParse(rawChannel);
  if (!tokenResult.success) notFound();
  const token = tokenResult.data;
  const channel = channelFromToken(token);
  if (!channel) notFound();

  const parsed = analyticsQuerySchema.safeParse(flattenSearchParams(await searchParams));
  const query = parsed.success ? parsed.data : analyticsQuerySchema.parse({});
  const state = { ...query, channel: token };
  const [result, channels] = await Promise.all([
    getChannelDetail(auth.context, channel, { ...query, allStores: true }).catch(() => null),
    listChannelOptions(auth.context).catch(() => []),
  ]);
  const presentation = channelPresentation(channel, result?.channelName);
  const meta = {
    label: result?.channelName ?? presentation.label,
    accent: result?.channelAccent ?? presentation.accent,
  };
  const total = result?.totals.humanScans ?? 0;
  const days = result ? daysInPeriod(result.period) : 1;
  const highest = result?.stores[0]?.humanScans ?? 0;
  const venues = [result?.bestStore, result?.lowestStore].map(
    (store) => store && result?.stores.find((row) => row.storeId === store.storeId),
  );

  return (
    <section className="workspace-stack">
      <nav className="workspace-inline" aria-label="Breadcrumb">
        <Link className="workspace-back" href={analyticsHref("/app", query, { channel: "all" })}>
          ‹ Dashboard
        </Link>
        <span className="workspace-description">/ Channels / {meta.label}</span>
      </nav>
      <WorkspaceHeading
        title={meta.label}
        icon="channel"
        badge={
          <span className="workspace-pill">
            <span className="workspace-dot" style={{ color: meta.accent }} />
            Channel analytics
          </span>
        }
        description={
          result &&
          `${numberLabel(total)} estimated scans across ${numberLabel(result.stores.length)} stores · ${periodLabel(result.period)}`
        }
        actions={
          <>
            <RefreshTelemetry />
            {auth.context.permissions.includes("reports:export") && (
              <ExportCsv state={state}>Export channel CSV</ExportCsv>
            )}
          </>
        }
      />
      <div className="workspace-card workspace-filter-tabs-panel">
        <AnalyticsFilters
          basePath={`/app/channels/${token}`}
          state={state}
          channelTabs
          channels={channels}
        />
      </div>
      {!result ? (
        <WorkspaceNotice error>
          Channel analytics could not be loaded. Refresh the page to try again.
        </WorkspaceNotice>
      ) : (
        <>
          <section
            className="workspace-card workspace-pad workspace-channel-insight workspace-enter"
            style={{
              background: `radial-gradient(ellipse at 94% 12%, color-mix(in srgb, ${meta.accent} 12%, var(--color-card)), transparent 50%), var(--color-card)`,
            }}
          >
            <span className="workspace-icon-box">
              <WorkspaceIcon name="trend" />
            </span>
            <div>
              <span className="workspace-pill workspace-demo">Channel performance</span>
              <h2 className="mt-2">
                {result.bestStore
                  ? `${result.bestStore.storeName} drives ${percentLabel(ratio(result.bestStore.humanScans, total))} of ${meta.label} scans`
                  : `No ${meta.label} scans in this period`}
              </h2>
              <p className="workspace-description mt-1">
                {result.bestStore
                  ? `${numberLabel(result.bestStore.humanScans)} estimated scans from the leading store across ${days} ${days === 1 ? "day" : "days"}.`
                  : "Choose another range or check your store QR links."}
              </p>
            </div>
            <dl className="workspace-channel-stats">
              <div>
                <dt>Period change</dt>
                <dd>
                  <TrendPill value={result.comparison.humanScanChangePct} />
                </dd>
              </div>
              <div>
                <dt>Daily average</dt>
                <dd>{decimalLabel(total / days)}</dd>
              </div>
              <div>
                <dt>Raw hits</dt>
                <dd>{numberLabel(result.totals.rawHits)}</dd>
              </div>
            </dl>
          </section>
          {total > 0 && (
            <div className="workspace-split workspace-split-halves">
              {venues.map(
                (store, index) =>
                  store &&
                  (index === 0 || store.storeId !== venues[0]?.storeId) && (
                    <article
                      key={store.storeId}
                      className="workspace-card workspace-pad workspace-venue workspace-enter"
                    >
                      <div className="workspace-between">
                        <span className="workspace-kicker">
                          {index === 0 ? "Top performing venue" : "Lowest volume with scans"}
                        </span>
                        <TrendPill value={store.changePct} />
                      </div>
                      <div className="workspace-between">
                        <div>
                          <h2>
                            <Link
                              className="workspace-store-name"
                              href={analyticsHref(`/app/stores/${store.storeId}`, state)}
                            >
                              {store.storeName}
                            </Link>
                          </h2>
                          <p className="workspace-description">{store.city ?? "No city"}</p>
                        </div>
                        <div className="text-right">
                          <strong className="workspace-channel-value">
                            {numberLabel(store.humanScans)}
                          </strong>
                          <small className="workspace-description">
                            {percentLabel(ratio(store.humanScans, total))} scan share
                          </small>
                        </div>
                      </div>
                      <div className="workspace-venue-meter">
                        <div className="workspace-between">
                          <span className="workspace-description">Relative volume</span>
                          <strong>{percentLabel(ratio(store.humanScans, highest))}</strong>
                        </div>
                        <VolumeBar value={ratio(store.humanScans, highest)} color={meta.accent} />
                      </div>
                      <span className="workspace-description">
                        {decimalLabel(store.humanScans / days)} estimated scans per day
                      </span>
                    </article>
                  ),
              )}
            </div>
          )}
          <ChannelRankings
            rows={result.stores}
            state={state}
            label={meta.label}
            total={total}
            color={meta.accent}
          />
        </>
      )}
    </section>
  );
}
