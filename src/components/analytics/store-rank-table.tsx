import Link from "next/link";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { analyticsHref, type AnalyticsUrlState } from "@/features/analytics/tokens";
import type { StoreRow } from "@/features/analytics/types";

interface StoreRankTableProps {
  rows: StoreRow[];
  state: AnalyticsUrlState;
  showCity?: boolean;
}

export function StoreRankTable({ rows, state, showCity = false }: StoreRankTableProps) {
  return (
    <div className="card overflow-hidden">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th scope="col" className="p-4 font-medium">
              #
            </th>
            <th scope="col" className="p-4 font-medium">
              Store
            </th>
            {showCity ? (
              <th scope="col" className="p-4 font-medium">
                City
              </th>
            ) : null}
            <th scope="col" className="p-4 font-medium">
              Human scans
            </th>
            <th scope="col" className="p-4 font-medium">
              Change
            </th>
            <th scope="col" className="p-4 font-medium">
              Channel mix
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.storeId} className="border-b border-line last:border-0">
              <td className="p-4 text-muted">{index + 1}</td>
              <td className="p-4 font-medium">
                <Link
                  href={analyticsHref(`/app/stores/${row.storeId}`, state)}
                  className="text-primary underline"
                >
                  {row.storeName}
                </Link>
                {!row.isActive ? <span className="ml-2 text-xs text-muted">Inactive</span> : null}
              </td>
              {showCity ? <td className="p-4 text-muted">{row.city ?? "—"}</td> : null}
              <td className="p-4 tabular-nums">{row.humanScans.toLocaleString("en-IN")}</td>
              <td className="p-4 tabular-nums text-muted">{row.changePct.toFixed(1)}%</td>
              <td className="p-4">
                <div className="flex flex-wrap gap-2 text-xs text-muted">
                  {row.channelMix.map((channel) => (
                    <span key={channel.channel} className="inline-flex items-center gap-1">
                      <span
                        aria-hidden="true"
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: CHANNEL_META[channel.channel].accent }}
                      />
                      {channel.humanScans}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
