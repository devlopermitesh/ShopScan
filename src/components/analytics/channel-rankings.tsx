"use client";

import { useState } from "react";
import type { StoreRow } from "@/features/analytics/types";
import type { AnalyticsUrlState } from "@/features/analytics/tokens";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { StoreRankTable } from "./store-rank-table";
import { numberLabel } from "./workspace-ui";

export function ChannelRankings({
  rows,
  state,
  label,
  total,
  color,
}: {
  rows: StoreRow[];
  state: AnalyticsUrlState;
  label: string;
  total: number;
  color: string;
}) {
  const [search, setSearch] = useState("");
  const needle = search.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      row.storeName.toLowerCase().includes(needle) || row.city?.toLowerCase().includes(needle),
  );
  const ranks = Object.fromEntries(rows.map((row, index) => [row.storeId, index + 1]));
  return (
    <section className="workspace-card workspace-enter">
      <div className="workspace-pad workspace-between">
        <div>
          <div className="workspace-inline">
            <h2>Store rankings for {label}</h2>
            <span className="workspace-pill" role="status">
              {numberLabel(visible.length)} of {numberLabel(rows.length)} stores
            </span>
          </div>
          <p className="workspace-description">Ranked by estimated scans in this channel</p>
        </div>
        <label className="workspace-search">
          <WorkspaceIcon name="search" />
          <span className="sr-only">Search {label} stores</span>
          <input
            className="workspace-field"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by store or city"
          />
        </label>
      </div>
      {visible.length ? (
        <StoreRankTable
          rows={visible}
          state={state}
          mode="channel"
          maximum={rows[0]?.humanScans ?? 0}
          total={total}
          color={color}
          ranks={ranks}
        />
      ) : (
        <p className="workspace-pad workspace-description">No matching stores.</p>
      )}
      <div className="workspace-table-footer">
        <span>{numberLabel(total)} estimated scans in the selected period</span>
      </div>
    </section>
  );
}
