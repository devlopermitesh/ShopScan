"use client";

import { useId, useState } from "react";

const samples = [
  {
    period: "Today",
    scans: "4,892",
    growth: "+18.4%",
    peak: "7:30 PM",
    outlets: "24/24",
    top: "Ghansoli",
    curve: "M0 92C53 88 73 80 111 73S181 75 211 56S252 16 284 48S334 100 360 76",
  },
  {
    period: "7 days",
    scans: "31,408",
    growth: "+12.1%",
    peak: "Saturday",
    outlets: "24/24",
    top: "Powai",
    curve: "M0 95C59 96 62 57 115 63S164 43 207 66S258 9 298 22S334 49 360 42",
  },
  {
    period: "30 days",
    scans: "128,640",
    growth: "+21.6%",
    peak: "Week 4",
    outlets: "24/24",
    top: "Ghansoli",
    curve: "M0 101C37 102 71 71 104 78S157 93 186 62S244 68 269 44S316 29 360 15",
  },
] as const;

export function TelemetryCurve({ curve = samples[0].curve }: { curve?: string }) {
  const gradient = useId();

  return (
    <svg
      className="telemetry-curve"
      viewBox="0 0 360 110"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--marketing-orange)" stopOpacity=".29" />
          <stop offset="1" stopColor="var(--marketing-orange)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${curve}V110H0Z`} fill={`url(#${gradient})`} />
      <path
        className="telemetry-line"
        pathLength="1"
        d={curve}
        fill="none"
        stroke="var(--marketing-orange)"
        strokeWidth="2.4"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function FeatureTelemetry() {
  const [active, setActive] = useState<number>(0);
  const sample = samples[active];

  return (
    <div className="marketing-card telemetry-demo marketing-reveal">
      <div className="telemetry-toolbar">
        <div className="marketing-segmented" role="group" aria-label="Telemetry date range">
          {samples.map(({ period }, index) => (
            <button
              key={period}
              type="button"
              aria-pressed={active === index}
              onClick={() => setActive(index)}
            >
              {period}
            </button>
          ))}
        </div>
        <span className="marketing-status">Demo telemetry</span>
      </div>
      <div className="telemetry-metrics" aria-live="polite">
        <div className="marketing-panel">
          <small>Total scans</small>
          <strong>{sample.scans}</strong>
          <small className="text-positive">{sample.growth}</small>
        </div>
        <div className="marketing-panel">
          <small>Active outlets</small>
          <strong>{sample.outlets}</strong>
        </div>
        <div className="marketing-panel">
          <small>Top outlet</small>
          <strong>{sample.top}</strong>
        </div>
      </div>
      <div className="telemetry-chart-head">
        <span>Scan volume</span>
        <span>Peak · {sample.peak}</span>
      </div>
      <div className="marketing-panel telemetry-plot">
        <TelemetryCurve key={sample.period} curve={sample.curve} />
        <div className="telemetry-axis">
          {(active === 0
            ? ["10 AM", "1 PM", "4 PM", "7:30 PM", "10 PM"]
            : active === 1
              ? ["Mon", "Wed", "Fri", "Sun"]
              : ["Week 1", "Week 2", "Week 3", "Week 4"]
          ).map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
