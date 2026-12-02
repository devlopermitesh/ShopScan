import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { StoreEditor } from "@/components/analytics/store-editor";
import { WorkspaceTrend } from "@/components/analytics/workspace-charts";
import {
  daysInPeriod,
  decimalLabel,
  numberLabel,
  percentLabel,
  periodLabel,
  ratio,
  TrendPill,
  VolumeBar,
  WorkspaceButtonLink,
  WorkspaceHeading,
  WorkspaceNotice,
} from "@/components/analytics/workspace-ui";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { channelPresentation } from "@/features/channels/presentation";
import { analyticsQuerySchema } from "@/features/analytics/schemas";
import {
  AnalyticsServiceError,
  getStoreDetail,
  listChannelOptions,
} from "@/features/analytics/service";
import { analyticsHref } from "@/features/analytics/tokens";
import { listQrCodes } from "@/features/qr/service";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { flattenSearchParams } from "@/lib/search-params";

type Params = Promise<{ storeId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const deviceLabels = { MOBILE: "Mobile", DESKTOP: "Desktop", TABLET: "Tablet", OTHER: "Other" };
const deviceColors = {
  MOBILE: "var(--color-ink)",
  DESKTOP: "var(--workspace-orange)",
  TABLET: "#a5a3a9",
  OTHER: "#706e76",
};

export default async function StoreDetailPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await connection();
  const auth = await authorizeWorkspacePage("reports:read");
  if (!auth.ok)
    return <WorkspaceNotice error>Store details are unavailable for this account.</WorkspaceNotice>;

  const { storeId } = await params;
  const parsed = analyticsQuerySchema.safeParse(flattenSearchParams(await searchParams));
  const query = parsed.success ? parsed.data : analyticsQuerySchema.parse({});
  const canReadLinks = auth.context.permissions.includes("links:read");
  const canEdit = auth.context.permissions.includes("stores:write");

  const [detail, codes, channels] = await Promise.all([
    getStoreDetail(auth.context, storeId, query).catch((error: unknown) => {
      if (error instanceof AnalyticsServiceError && error.code === "NOT_FOUND") notFound();
      return null;
    }),
    canReadLinks ? listQrCodes(auth.context, { storeId, limit: 4 }).catch(() => null) : null,
    listChannelOptions(auth.context).catch(() => []),
  ]);
  if (!detail)
    return (
      <WorkspaceNotice error>
        Store analytics could not be loaded. Refresh the page to try again.
      </WorkspaceNotice>
    );

  const { store, totals, period } = detail;
  const days = daysInPeriod(period);
  const hourly = new Map(detail.byHour.map((slice) => [slice.hour, slice.humanScans]));
  const peak = detail.byHour.reduce<(typeof detail.byHour)[number] | null>(
    (best, item) => (item.humanScans > (best?.humanScans ?? 0) ? item : best),
    null,
  );
  const hourLabel = (hour: number) => `${hour % 12 || 12} ${hour < 12 ? "AM" : "PM"}`;
  const mobile = detail.deviceSplit.find((slice) => slice.deviceType === "MOBILE")?.humanScans ?? 0;
  const activeCodes = store.isActive ? codes?.filter((code) => code.status === "ACTIVE").length : 0;
  const manageHref = `/app/links?store=${encodeURIComponent(storeId)}#store-deployments`;

  return (
    <section className="workspace-stack">
      <nav className="workspace-inline" aria-label="Breadcrumb">
        <Link className="workspace-back" href={analyticsHref("/app/stores", query)}>
          ‹ Stores
        </Link>
        <span className="workspace-description">/ {store.name}</span>
      </nav>
      <WorkspaceHeading
        title={store.name}
        badge={
          <>
            {detail.rank && (
              <span className="workspace-pill workspace-demo">Rank #{detail.rank}</span>
            )}
            <span className={`workspace-pill${store.isActive ? " workspace-pill-positive" : ""}`}>
              <span className="workspace-dot" />
              {store.isActive ? "Operational" : "Inactive"}
            </span>
          </>
        }
        description={`${numberLabel(totals.humanScans)} estimated scans${activeCodes === undefined ? "" : ` · ${activeCodes} active QR codes`}${store.city ? ` · ${store.city}` : ""}`}
        actions={
          <>
            <WorkspaceButtonLink
              href={analyticsHref("/app/stores/compare", query, { left: storeId })}
              icon="compare"
            >
              Compare with store
            </WorkspaceButtonLink>
            {codes?.length ? (
              <a
                className="workspace-button workspace-button-secondary"
                href={`/api/v1/qr-codes/download?storeId=${encodeURIComponent(storeId)}`}
              >
                <WorkspaceIcon name="download" />
                Download QR pack
              </a>
            ) : null}
            {canEdit && <StoreEditor store={store} />}
          </>
        }
      />
      <div className="workspace-card workspace-filter-tabs-panel">
        <AnalyticsFilters
          basePath={`/app/stores/${storeId}`}
          state={query}
          channels={channels}
          actions={<span className="workspace-description">{periodLabel(period)}</span>}
        />
      </div>

      <div className="workspace-metrics">
        {detail.channels.map((slice) => {
          const presentation = channelPresentation(slice.channel, slice.name);
          const meta = { label: presentation.label, accent: slice.accent ?? presentation.accent };
          const share = ratio(slice.humanScans, totals.humanScans);
          const trend = detail.channelTrends.find((line) => line.channel === slice.channel);
          const channel = slice.channel;
          return (
            <article
              className="workspace-card workspace-pad workspace-channel-card workspace-enter"
              key={slice.channel}
              style={{ borderTopColor: meta.accent }}
            >
              <div className="workspace-between">
                <Link
                  className="workspace-inline workspace-store-name"
                  href={analyticsHref(`/app/channels/${channel}`, query, { channel })}
                >
                  <span className="workspace-dot" style={{ color: meta.accent }} />
                  {meta.label}
                </Link>
                {trend && <TrendPill value={trend.changePct} />}
              </div>
              <strong className="workspace-channel-value">{numberLabel(slice.humanScans)}</strong>
              <div className="workspace-between">
                <span className="workspace-description">Scan share</span>
                <strong className="workspace-description">{percentLabel(share)}</strong>
              </div>
              <VolumeBar value={share} color={meta.accent} />
              <p className="workspace-description mt-2">
                {decimalLabel(slice.humanScans / days)} scans/day
              </p>
            </article>
          );
        })}
      </div>

      <WorkspaceTrend
        key={`${period.from}/${period.to}/${query.channel}`}
        title="Channels over time"
        description={`Daily estimated scan activity · ${periodLabel(period)}`}
        labels={detail.dailySeries.map(({ date }) => date)}
        series={detail.channelTrends.map(({ channel, scans }) => {
          const slice = detail.channels.find((item) => item.channel === channel);
          const presentation = channelPresentation(channel, slice?.name);
          return {
            label: presentation.label,
            color: slice?.accent ?? presentation.accent,
            values: scans.map((point) => point.humanScans),
          };
        })}
      />

      <div className="workspace-split workspace-enter">
        <section className="workspace-card workspace-pad workspace-hours">
          <div className="workspace-between">
            <div>
              <h2>Scans by time of day</h2>
              <p className="workspace-description">Estimated scans by local hour (IST)</p>
            </div>
            {peak && (
              <span className="workspace-pill workspace-demo">Peak · {hourLabel(peak.hour)}</span>
            )}
          </div>
          <div className="workspace-hour-bars" aria-label="Hourly scan counts">
            {Array.from({ length: 24 }, (_, hour) => {
              const value = hourly.get(hour) ?? 0;
              return (
                <div
                  key={hour}
                  className={`workspace-hour${peak?.hour === hour ? " is-peak" : ""}`}
                  title={`${hourLabel(hour)} · ${numberLabel(value)} scans`}
                >
                  <span className="workspace-hour-column">
                    <i
                      style={{
                        height: `${value ? Math.max(2, ratio(value, peak?.humanScans ?? 0)) : 0}%`,
                      }}
                    />
                  </span>
                  <span className="sr-only">
                    {hourLabel(hour)}: {numberLabel(value)} scans
                  </span>
                  <small aria-hidden="true">{hour % 3 === 0 ? hour : "\u00a0"}</small>
                </div>
              );
            })}
          </div>
        </section>
        <section className="workspace-card workspace-pad">
          <div className="workspace-between">
            <div>
              <h2>Device split</h2>
              <p className="workspace-description">Estimated scans by device category</p>
            </div>
            <span className="workspace-pill">
              Mobile {percentLabel(ratio(mobile, totals.humanScans))}
            </span>
          </div>
          <div className="workspace-meter mt-4" aria-hidden="true">
            {detail.deviceSplit.map((slice) => (
              <span
                key={slice.deviceType}
                className="workspace-meter-fill"
                style={{
                  background: deviceColors[slice.deviceType],
                  width: `${ratio(slice.humanScans, totals.humanScans)}%`,
                }}
              />
            ))}
          </div>
          <ul className="workspace-device-list">
            {detail.deviceSplit.map((slice) => (
              <li className="workspace-between" key={slice.deviceType}>
                <span className="workspace-inline">
                  <i className="workspace-dot" style={{ color: deviceColors[slice.deviceType] }} />
                  <strong>{deviceLabels[slice.deviceType]}</strong>
                </span>
                <span className="text-right">
                  <strong>{percentLabel(ratio(slice.humanScans, totals.humanScans))}</strong>
                  <small className="workspace-store-meta">
                    {numberLabel(slice.humanScans)} scans
                  </small>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {canReadLinks && (
        <section className="workspace-card workspace-enter">
          <div className="workspace-pad workspace-between">
            <div>
              <h2>Physical standees &amp; QR touchpoints</h2>
              <p className="workspace-description">Editable short links for {store.name}</p>
            </div>
            <WorkspaceButtonLink href={manageHref} icon="qr">
              Manage QR codes
            </WorkspaceButtonLink>
          </div>
          {!codes ? (
            <p className="workspace-pad workspace-description" role="alert">
              QR codes could not be loaded.
            </p>
          ) : codes.length === 0 ? (
            <p className="workspace-pad workspace-description">This store has no QR codes.</p>
          ) : (
            <div
              className="workspace-table-scroll"
              role="region"
              tabIndex={0}
              aria-label="Store QR codes"
            >
              <table className="workspace-table workspace-qr-table">
                <thead>
                  <tr>
                    <th scope="col">QR asset</th>
                    <th scope="col">Destination</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="workspace-numeric">
                      Period scans
                    </th>
                    <th scope="col" className="workspace-numeric">
                      Asset
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {codes.map((code) => {
                    const slice = detail.channels.find((item) => item.channel === code.channel);
                    return (
                      <tr key={code.id}>
                        <th scope="row">
                          <div className="workspace-store-cell">
                            <span className="workspace-icon-box">
                              <WorkspaceIcon name="qr" />
                            </span>
                            <div>
                              {code.channelName}
                              <small className="workspace-store-meta">{code.slug}</small>
                            </div>
                          </div>
                        </th>
                        <td className="workspace-qr-destination">{code.destinationUrl}</td>
                        <td>
                          <span
                            className={`workspace-pill${store.isActive && code.status === "ACTIVE" ? " workspace-pill-positive" : ""}`}
                          >
                            {store.isActive
                              ? { ACTIVE: "Active", PAUSED: "Paused", ARCHIVED: "Archived" }[
                                  code.status
                                ]
                              : "Store inactive"}
                          </span>
                        </td>
                        <td className="workspace-numeric workspace-scan-count">
                          {slice ? numberLabel(slice.humanScans) : "—"}
                        </td>
                        <td className="workspace-numeric">
                          <a
                            href={`/api/v1/qr-codes/${code.id}/download?format=svg`}
                            className="workspace-link"
                          >
                            SVG
                          </a>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
