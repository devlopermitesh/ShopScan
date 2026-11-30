import Link from "next/link";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { channelPresentation } from "@/features/channels/presentation";
import { analyticsHref, type AnalyticsUrlState } from "@/features/analytics/tokens";
import type { ChannelSlice, StoreRow } from "@/features/analytics/types";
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

function channelLabel(slice: ChannelSlice): string {
  return slice.name ?? channelPresentation(slice.channel).label;
}

function channelColor(slice: ChannelSlice): string {
  return slice.accent ?? channelPresentation(slice.channel).accent;
}

function ChannelMix({ row }: { row: StoreRow }) {
  const sorted = [...row.channelMix].sort((a, b) => b.humanScans - a.humanScans);
  return (
    <div className="workspace-mix">
      <div className="workspace-meter" aria-hidden="true">
        {sorted.map((segment) => (
          <span
            key={segment.channel}
            className="workspace-meter-fill"
            style={{
              width: `${ratio(segment.humanScans, row.humanScans)}%`,
              background: channelColor(segment),
            }}
          />
        ))}
      </div>
      <div className="workspace-mix-key">
        {sorted.map((segment) => (
          <span key={segment.channel} title={channelLabel(segment)}>
            {Math.round(ratio(segment.humanScans, row.humanScans))}% {channelLabel(segment)}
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
                            <i className="workspace-dot" style={{ color: channelColor(leading) }} />
                            {channelLabel(leading)}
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
