import Link from "next/link";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { analyticsHref, type AnalyticsUrlState } from "@/features/analytics/tokens";
import type { StoreRow } from "@/features/analytics/types";
import {
  decimalLabel,
  numberLabel,
  percentLabel,
  ratio,
  TrendPill,
  VolumeBar,
} from "./workspace-ui";

interface StoreRankTableProps {
  rows: StoreRow[];
  state: AnalyticsUrlState;
  mode?: "overview" | "directory" | "channel";
  rankOffset?: number;
  ranks?: Record<string, number>;
  days?: number;
  maximum?: number;
  total?: number;
  color?: string;
}

const abbreviations = { INSTAGRAM: "IG", FACEBOOK: "FB", GOOGLE_REVIEW: "GMB", WEBSITE: "Web" };

function ChannelMix({ row }: { row: StoreRow }) {
  const sorted = [...row.channelMix].sort(
    (a, b) =>
      ({ INSTAGRAM: 0, GOOGLE_REVIEW: 1, FACEBOOK: 2, WEBSITE: 3 })[a.channel] -
      { INSTAGRAM: 0, GOOGLE_REVIEW: 1, FACEBOOK: 2, WEBSITE: 3 }[b.channel],
  );
  return (
    <div className="workspace-mix">
      <div className="workspace-meter" aria-hidden="true">
        {sorted.map((segment) => (
          <span
            key={segment.channel}
            className="workspace-meter-fill"
            style={{
              width: `${ratio(segment.humanScans, row.humanScans)}%`,
              background: CHANNEL_META[segment.channel].accent,
            }}
          />
        ))}
      </div>
      <div className="workspace-mix-key">
        {sorted.map((segment) => (
          <span key={segment.channel} title={CHANNEL_META[segment.channel].label}>
            {Math.round(ratio(segment.humanScans, row.humanScans))}%{" "}
            {abbreviations[segment.channel]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function StoreRankTable({
  rows,
  state,
  mode = "overview",
  rankOffset = 0,
  ranks,
  days = 30,
  maximum,
  total = 0,
  color,
}: StoreRankTableProps) {
  const max = maximum ?? rows.reduce((highest, row) => Math.max(highest, row.humanScans), 0);
  const directory = mode === "directory";
  const channel = mode === "channel";
  return (
    <div
      className="workspace-table-scroll"
      tabIndex={0}
      role="region"
      aria-label="Store rankings table"
    >
      <table className={`workspace-table workspace-table-${mode}`}>
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">{directory ? "Store details" : "Store location"}</th>
            {directory && <th scope="col">Growth</th>}
            {channel && (
              <>
                <th scope="col" className="workspace-numeric">
                  Scans
                </th>
                <th scope="col" className="workspace-numeric">
                  Scan share
                </th>
              </>
            )}
            <th scope="col">{directory ? "Channel mix" : "Relative volume"}</th>
            {!channel && (
              <th scope="col" className="workspace-numeric">
                Total scans
              </th>
            )}
            {!directory && (
              <th scope="col" className="workspace-numeric">
                Trend
              </th>
            )}
            <th scope="col" className="workspace-numeric">
              Action
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const rank = ranks?.[row.storeId] ?? rankOffset + index + 1;
            const relative = ratio(row.humanScans, max);
            const href = analyticsHref(`/app/stores/${row.storeId}`, state, {
              cursor: undefined,
              page: undefined,
              sort: undefined,
              search: undefined,
            });
            const leading = row.channelMix.reduce<(typeof row.channelMix)[number] | null>(
              (best, item) => (item.humanScans > (best?.humanScans ?? 0) ? item : best),
              null,
            );
            return (
              <tr key={row.storeId}>
                <td>
                  <span className={`workspace-rank${rank === 1 ? " workspace-rank-first" : ""}`}>
                    {rank}
                  </span>
                </td>
                <th scope="row">
                  <div className="workspace-store-cell">
                    {!channel && (
                      <span className="workspace-icon-box">
                        <WorkspaceIcon name="store" />
                      </span>
                    )}
                    <div>
                      <Link href={href} className="workspace-store-name">
                        {row.storeName}
                      </Link>
                      <div className="workspace-store-meta">
                        <span>{row.city ?? "No city"}</span>
                        {!row.isActive && <span>· Inactive</span>}
                        {directory && row.activeQrCount !== undefined && (
                          <span>· {row.activeQrCount} active QRs</span>
                        )}
                        {!directory && !channel && leading && (
                          <span className="workspace-chart-key">
                            <i
                              className="workspace-dot"
                              style={{ color: CHANNEL_META[leading.channel].accent }}
                            />
                            {CHANNEL_META[leading.channel].label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </th>
                {directory && (
                  <td>
                    <TrendPill value={row.changePct} />
                  </td>
                )}
                {channel && (
                  <>
                    <td className="workspace-numeric workspace-scan-count">
                      {numberLabel(row.humanScans)}
                    </td>
                    <td className="workspace-numeric">
                      {percentLabel(ratio(row.humanScans, total))}
                    </td>
                  </>
                )}
                <td>
                  {directory ? (
                    <ChannelMix row={row} />
                  ) : (
                    <div className="workspace-relative">
                      <VolumeBar value={relative} color={color} />
                      <span className="workspace-store-meta">
                        {Math.round(relative)}% of highest volume
                      </span>
                    </div>
                  )}
                </td>
                {!channel && (
                  <td className="workspace-numeric">
                    <strong className="workspace-scan-count">{numberLabel(row.humanScans)}</strong>
                    <small className="workspace-store-meta">
                      {decimalLabel(row.humanScans / days)} scans/day
                    </small>
                  </td>
                )}
                {!directory && (
                  <td className="workspace-numeric">
                    <TrendPill value={row.changePct} />
                  </td>
                )}
                <td className="workspace-numeric">
                  <Link
                    className="workspace-table-action"
                    href={href}
                    aria-label={`Open ${row.storeName}`}
                  >
                    <WorkspaceIcon name="chevron" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
