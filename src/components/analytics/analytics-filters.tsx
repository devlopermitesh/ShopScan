import Link from "next/link";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { resolveBusinessRange } from "@/features/analytics/date-range";
import {
  ANALYTICS_CHANNEL_TOKENS,
  analyticsHref,
  type AnalyticsUrlState,
} from "@/features/analytics/tokens";

const DATE_CHIPS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "custom", label: "Custom" },
] as const;

interface AnalyticsFiltersProps {
  basePath: string;
  state: AnalyticsUrlState;
  showSearch?: boolean;
  canExport?: boolean;
}

function channelLabel(token: string): string {
  if (token === "all") return "All";
  return CHANNEL_META[token.toUpperCase() as keyof typeof CHANNEL_META]?.label ?? token;
}

export function AnalyticsFilters({
  basePath,
  state,
  showSearch = false,
  canExport = false,
}: AnalyticsFiltersProps) {
  const customDefaults =
    state.from && state.to
      ? { from: state.from, to: state.to }
      : resolveBusinessRange({ range: "30d" });
  const channelPath = state.channel && state.channel !== "all" ? state.channel : "instagram";

  return (
    <div className="space-y-3">
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="flex flex-wrap gap-2" aria-label="Date range">
          {DATE_CHIPS.map((chip) => {
            const active = (state.range ?? "30d") === chip.key;
            return (
              <Link
                key={chip.key}
                href={analyticsHref(basePath, state, { range: chip.key, cursor: undefined })}
                aria-current={active ? "page" : undefined}
                className={`rounded-control border px-3 py-1.5 text-sm ${
                  active
                    ? "border-primary bg-primary text-white"
                    : "border-line text-muted hover:text-ink"
                }`}
              >
                {chip.label}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2" aria-label="Channel filter">
          {ANALYTICS_CHANNEL_TOKENS.map((token) => {
            const active = (state.channel ?? "all") === token;
            return (
              <Link
                key={token}
                href={analyticsHref(basePath, state, { channel: token, cursor: undefined })}
                aria-current={active ? "page" : undefined}
                className={`rounded-control border px-3 py-1.5 text-sm ${
                  active ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink"
                }`}
              >
                {channelLabel(token)}
              </Link>
            );
          })}
        </div>

        <Link
          href={analyticsHref(`/app/channels/${channelPath}`, state, {
            cursor: undefined,
            left: undefined,
            right: undefined,
          })}
          className="ml-auto text-sm text-primary underline"
        >
          Channel view
        </Link>
      </div>

      {state.range === "custom" && (
        <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
          <input type="hidden" name="range" value="custom" />
          <input type="hidden" name="channel" value={state.channel ?? "all"} />
          {showSearch && state.search ? (
            <input type="hidden" name="search" value={state.search} />
          ) : null}
          {showSearch && state.sort ? <input type="hidden" name="sort" value={state.sort} /> : null}
          <label className="flex flex-col gap-1 text-sm">
            From (IST)
            <input
              type="date"
              name="from"
              defaultValue={customDefaults.from}
              className="min-h-11 rounded-control border border-line bg-card px-3"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            To (IST, exclusive)
            <input
              type="date"
              name="to"
              defaultValue={customDefaults.to}
              className="min-h-11 rounded-control border border-line bg-card px-3"
            />
          </label>
          <button type="submit" className="btn-primary">
            Apply
          </button>
        </form>
      )}

      {showSearch && (
        <form method="get" className="card flex flex-wrap items-end gap-3 p-4">
          <input type="hidden" name="range" value={state.range ?? "30d"} />
          <input type="hidden" name="channel" value={state.channel ?? "all"} />
          {state.range === "custom" && state.from ? (
            <input type="hidden" name="from" value={state.from} />
          ) : null}
          {state.range === "custom" && state.to ? (
            <input type="hidden" name="to" value={state.to} />
          ) : null}
          <label className="flex min-w-52 flex-1 flex-col gap-1 text-sm">
            Search stores
            <input
              name="search"
              defaultValue={state.search ?? ""}
              className="min-h-11 rounded-control border border-line bg-card px-3"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Sort
            <select
              name="sort"
              defaultValue={state.sort ?? "most"}
              className="min-h-11 rounded-control border border-line bg-card px-3"
            >
              <option value="most">Most scans</option>
              <option value="least">Least scans</option>
              <option value="fastest">Fastest growing</option>
            </select>
          </label>
          <button type="submit" className="btn-primary">
            Apply
          </button>
        </form>
      )}

      {canExport && (
        <p className="text-sm text-muted">
          Need a spreadsheet?{" "}
          <Link
            href={analyticsHref("/api/v1/reports/export", state)}
            className="text-primary underline"
          >
            Export CSV
          </Link>
          .
        </p>
      )}
    </div>
  );
}
