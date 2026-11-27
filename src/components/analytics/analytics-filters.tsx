import Link from "next/link";
import type { ReactNode } from "react";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { resolveBusinessRange } from "@/features/analytics/date-range";
import {
  ANALYTICS_CHANNEL_TOKENS,
  analyticsHref,
  type AnalyticsUrlState,
} from "@/features/analytics/tokens";
import { ExportCsv } from "./workspace-ui";

const dateChips = [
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
  showChannels?: boolean;
  channelTabs?: boolean;
  actions?: ReactNode;
  searchSummary?: ReactNode;
}

function StateFields({
  state,
  fields,
}: {
  state: AnalyticsUrlState;
  fields: Array<keyof AnalyticsUrlState>;
}) {
  return fields.map((field) =>
    state[field] ? <input key={field} type="hidden" name={field} value={state[field]} /> : null,
  );
}

export function AnalyticsFilters({
  basePath,
  state,
  showSearch = false,
  canExport = false,
  showChannels = true,
  channelTabs = false,
  actions,
  searchSummary,
}: AnalyticsFiltersProps) {
  const customDefaults =
    state.from && state.to
      ? { from: state.from, to: state.to }
      : resolveBusinessRange({ range: "30d" });
  const clearPaging = { cursor: undefined, page: undefined };

  return (
    <div className="workspace-filter-stack">
      <div className="workspace-filter-toolbar">
        <div
          className={`workspace-filter-groups${channelTabs ? " workspace-filter-groups-tabs" : ""}`}
        >
          <nav className="workspace-filter-dates" aria-label="Date range">
            {dateChips.map(({ key, label }) => (
              <Link
                key={key}
                href={analyticsHref(basePath, state, {
                  ...clearPaging,
                  range: key,
                  ...(key === "custom" ? customDefaults : {}),
                })}
                aria-current={(state.range ?? "30d") === key ? "true" : undefined}
              >
                {key === "custom" && <WorkspaceIcon name="calendar" width="14" height="14" />}
                {label}
              </Link>
            ))}
          </nav>
          {showChannels && (
            <nav
              className="workspace-filter-channels"
              aria-label={channelTabs ? "Channel pages" : "Channel filter"}
            >
              {ANALYTICS_CHANNEL_TOKENS.filter((token) => !channelTabs || token !== "all").map(
                (token) => {
                  const meta =
                    token === "all"
                      ? null
                      : CHANNEL_META[token.toUpperCase() as keyof typeof CHANNEL_META];
                  return (
                    <Link
                      key={token}
                      href={analyticsHref(
                        channelTabs ? `/app/channels/${token}` : basePath,
                        state,
                        { ...clearPaging, channel: token },
                      )}
                      aria-current={(state.channel ?? "all") === token ? "true" : undefined}
                    >
                      {meta && <span className="workspace-dot" style={{ color: meta.accent }} />}
                      {meta?.label ?? "All"}
                    </Link>
                  );
                },
              )}
            </nav>
          )}
        </div>
        {(canExport || actions) && (
          <div className="workspace-actions">
            {canExport && <ExportCsv state={state} />}
            {actions}
          </div>
        )}
      </div>
      {state.range === "custom" && (
        <form action={basePath} method="get" className="workspace-card workspace-filter-form">
          <input type="hidden" name="range" value="custom" />
          <StateFields state={state} fields={["channel", "sort", "search", "left", "right"]} />
          <label>
            From (IST)
            <input
              className="workspace-field"
              type="date"
              name="from"
              defaultValue={customDefaults.from}
              required
            />
          </label>
          <label>
            To (exclusive)
            <input
              className="workspace-field"
              type="date"
              name="to"
              defaultValue={customDefaults.to}
              required
            />
          </label>
          <button type="submit" className="workspace-button workspace-button-primary">
            Apply dates
          </button>
        </form>
      )}
      {showSearch && (
        <form
          action={basePath}
          method="get"
          className="workspace-card workspace-filter-form workspace-directory-filters"
        >
          <StateFields state={state} fields={["range", "channel", "from", "to"]} />
          <label className="workspace-search">
            <WorkspaceIcon name="search" />
            <span className="sr-only">Search stores</span>
            <input
              className="workspace-field"
              type="search"
              name="search"
              maxLength={80}
              defaultValue={state.search ?? ""}
              placeholder="Search stores by name or city"
            />
          </label>
          {searchSummary}
          <label className="workspace-sort">
            <span>Sort</span>
            <select className="workspace-field" name="sort" defaultValue={state.sort ?? "most"}>
              <option value="most">Most scans</option>
              <option value="least">Least scans</option>
              <option value="fastest">Fastest growing</option>
            </select>
          </label>
          <button type="submit" className="workspace-button workspace-button-secondary">
            Apply
          </button>
        </form>
      )}
    </div>
  );
}
