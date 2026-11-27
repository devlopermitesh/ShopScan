"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { demoPeriods, formatDemoScans, getDemoOutlets, type DemoPeriod } from "./home-demo-data";

export function HomeLeaderboard() {
  const [period, setPeriod] = useState<DemoPeriod>("30 Days");

  return (
    <Card id="leaderboard" className="home-leaderboard">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="home-kicker">Multi-branch analytics</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight">Store Leaderboard</h2>
        </div>
        <div className="home-periods" role="group" aria-label="Leaderboard date range">
          {demoPeriods.map((range) => (
            <button
              key={range}
              type="button"
              aria-pressed={period === range}
              onClick={() => setPeriod(range)}
            >
              {range}
            </button>
          ))}
        </div>
      </div>
      <p className="sr-only" role="status">
        Showing example store rankings for {period}.
      </p>
      <div className="mt-4">
        <table className="home-table">
          <caption className="sr-only">Example store scans, top channels, and growth</caption>
          <thead>
            <tr>
              <th scope="col">Rank &amp; Outlet</th>
              <th scope="col">Total Scans</th>
              <th scope="col" className="hidden sm:table-cell">
                Top Channel
              </th>
              <th scope="col">Growth</th>
            </tr>
          </thead>
          <tbody key={period} className="home-table-results">
            {getDemoOutlets(period).map((outlet, index) => (
              <tr key={outlet.name}>
                <th scope="row">
                  <span className="flex items-center gap-2">
                    <span className={`home-rank ${index === 0 ? "home-rank-top" : ""}`}>
                      #{index + 1}
                    </span>
                    <span className="font-medium">
                      {outlet.name}
                      <small className="mt-1 block text-xs font-normal text-muted">
                        {outlet.location}
                      </small>
                    </span>
                  </span>
                </th>
                <td className="tabular-nums">{formatDemoScans(outlet.scans)}</td>
                <td className="hidden sm:table-cell">
                  <Badge className="home-chip">
                    <span className="home-dot" style={{ background: outlet.color }} />
                    {outlet.channel} ({outlet.channelScans})
                  </Badge>
                </td>
                <td className="text-xs font-semibold text-positive">{outlet.growth}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
