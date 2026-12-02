"use client";

import { useId, useState, type PointerEvent } from "react";
import { channelPresentation } from "@/features/channels/presentation";
import type { ChannelSlice } from "@/features/analytics/types";
import { dateLabel, decimalLabel, numberLabel, percentLabel, ratio } from "./workspace-ui";

const chartWidth = 640;
const chartHeight = 230;
const horizontalPadding = 6;
const verticalPadding = 13;

export interface TrendSeries {
  label: string;
  color: string;
  values: number[];
}

export function WorkspaceTrend({
  title,
  description,
  labels,
  series,
  average,
}: {
  title: string;
  description: string;
  labels: string[];
  series: TrendSeries[];
  average?: number;
}) {
  const id = useId();
  const [cursor, setCursor] = useState<number | null>(null);
  const index = cursor === null ? null : Math.min(cursor, labels.length - 1);
  const peak = Math.max(1, ...series.flatMap((line) => line.values));
  const bottom = chartHeight - verticalPadding;
  const span = chartWidth - horizontalPadding * 2;
  const coordinateX = (position: number) =>
    labels.length === 1
      ? chartWidth / 2
      : horizontalPadding + (position * span) / (labels.length - 1);
  const coordinateY = (value: number) =>
    bottom - (value / peak) * (chartHeight - verticalPadding * 2);
  const points = (values: number[]) =>
    values.map((value, position) => ({ x: coordinateX(position), y: coordinateY(value) }));
  const ticks = [
    ...new Set(
      Array.from({ length: Math.min(labels.length, 7) }, (_, position) =>
        Math.round((position * (labels.length - 1)) / Math.max(1, Math.min(labels.length, 7) - 1)),
      ),
    ),
  ];
  const x = index === null ? 0 : coordinateX(index);
  const selected = index !== null && labels[index];

  function track(event: PointerEvent<SVGSVGElement>) {
    if (event.pointerType === "touch" && event.type === "pointermove") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const local = ((event.clientX - bounds.left) / bounds.width) * chartWidth;
    setCursor(
      Math.min(
        labels.length - 1,
        Math.max(0, Math.round(((local - horizontalPadding) / span) * (labels.length - 1))),
      ),
    );
  }

  function curve(values: number[]) {
    const coordinates = points(values);
    return coordinates
      .map((point, position) => {
        const previous = coordinates[position - 1];
        if (!previous) return `M${point.x} ${point.y}`;
        const middle = (point.x + previous.x) / 2;
        return `C${middle} ${previous.y} ${middle} ${point.y} ${point.x} ${point.y}`;
      })
      .join(" ");
  }

  return (
    <section className="workspace-card workspace-pad workspace-trend">
      <div className="workspace-between">
        <div>
          <h2>{title}</h2>
          <p className="workspace-description">{description}</p>
        </div>
        {average !== undefined && (
          <span className="workspace-pill">
            <span className="workspace-dot" style={{ color: "var(--workspace-orange)" }} />
            Avg {decimalLabel(average)} scans / day
          </span>
        )}
      </div>
      <div className="workspace-plot">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          preserveAspectRatio="none"
          onPointerMove={track}
          onPointerDown={track}
          onPointerLeave={() => setCursor(null)}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
              <stop stopColor={series[0]?.color} stopOpacity=".28" />
              <stop offset="1" stopColor={series[0]?.color} stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0.15, 0.37, 0.59, 0.81, 1].map((fraction) => (
            <line
              key={fraction}
              x1={horizontalPadding}
              x2={chartWidth - horizontalPadding}
              y1={bottom * fraction}
              y2={bottom * fraction}
              stroke="var(--color-line)"
              strokeDasharray={fraction === 1 ? undefined : "3 4"}
            />
          ))}
          {series.map((line, lineIndex) => {
            const path = curve(line.values);
            if (!path) return null;
            return (
              <g key={line.label}>
                {lineIndex === 0 && line.values.length > 1 && (
                  <path
                    d={`${path}V${bottom}H${horizontalPadding}Z`}
                    fill={`url(#${id})`}
                    className="workspace-chart-area"
                  />
                )}
                {line.values.length === 1 ? (
                  <circle
                    cx={coordinateX(0)}
                    cy={coordinateY(line.values[0])}
                    r="4"
                    fill={line.color}
                  />
                ) : (
                  <path
                    d={path}
                    stroke={line.color}
                    pathLength="1"
                    fill="none"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    className="workspace-chart-line"
                  />
                )}
              </g>
            );
          })}
          {selected && index !== null && (
            <>
              <line
                x1={x}
                x2={x}
                y1={verticalPadding}
                y2={bottom}
                stroke="var(--workspace-orange)"
                strokeDasharray="3 3"
              />
              {series.map((line) => (
                <circle
                  key={line.label}
                  cx={x}
                  cy={coordinateY(line.values[index] ?? 0)}
                  r="4"
                  fill={line.color}
                  stroke="var(--color-card)"
                  strokeWidth="1.5"
                />
              ))}
            </>
          )}
        </svg>
        {selected && index !== null && (
          <div
            className="workspace-chart-tooltip"
            style={{ left: `${Math.min(80, Math.max(20, (x / chartWidth) * 100))}%` }}
            role="status"
          >
            <strong>{dateLabel(labels[index])}</strong>
            {series.map((line) => (
              <span key={line.label}>
                {line.label} · {numberLabel(line.values[index] ?? 0)}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="workspace-chart-axis" aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick}>{dateLabel(labels[tick])}</span>
        ))}
      </div>
      <div className="workspace-chart-footer">
        <div className="workspace-inline">
          {series.map((line) => (
            <span key={line.label} className="workspace-chart-key">
              <i className="workspace-dot" style={{ background: line.color }} />
              {line.label}
            </span>
          ))}
        </div>
        {labels.length > 1 && (
          <label className="workspace-chart-range">
            <span className="sr-only">Inspect a date</span>
            <input
              type="range"
              min={0}
              max={labels.length - 1}
              value={index ?? 0}
              onChange={(event) => setCursor(Number(event.target.value))}
              onFocus={() => setCursor((active) => active ?? 0)}
              onBlur={() => setCursor(null)}
              aria-valuetext={dateLabel(labels[index ?? 0])}
            />
          </label>
        )}
      </div>
      {labels.length === 1 && (
        <p className="sr-only">
          {series.map((line) => `${line.label}: ${numberLabel(line.values[0] ?? 0)}`).join(", ")}
        </p>
      )}
    </section>
  );
}

export function WorkspaceDonut({ slices, total }: { slices: ChannelSlice[]; total: number }) {
  const visible = [...slices].sort((a, b) => b.humanScans - a.humanScans);
  const label = (slice: ChannelSlice) => slice.name ?? channelPresentation(slice.channel).label;
  const accent = (slice: ChannelSlice) => slice.accent ?? channelPresentation(slice.channel).accent;
  const segments: Array<{
    channel: ChannelSlice["channel"];
    accent: string;
    part: number;
    start: number;
  }> = [];
  let offset = 0;
  for (const slice of visible) {
    if (!slice.humanScans) continue;
    const part = ratio(slice.humanScans, total);
    segments.push({ channel: slice.channel, accent: accent(slice), part, start: offset });
    offset += part;
  }
  return (
    <section className="workspace-card workspace-pad workspace-donut">
      <div className="workspace-between">
        <div>
          <h2>Channel split</h2>
          <p className="workspace-description">QR destination traffic</p>
        </div>
        <span className="workspace-pill">
          {slices.length} {slices.length === 1 ? "channel" : "channels"}
        </span>
      </div>
      <div className="workspace-donut-figure">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r="46"
            pathLength="100"
            fill="none"
            stroke="var(--workspace-panel)"
            strokeWidth="13"
          />
          {segments.map(({ channel, accent: color, part, start }) => (
            <circle
              key={channel}
              cx="60"
              cy="60"
              r="46"
              pathLength="100"
              fill="none"
              stroke={color}
              strokeWidth="13"
              strokeDasharray={`${part} ${100 - part}`}
              strokeDashoffset={-start}
              transform="rotate(-90 60 60)"
            />
          ))}
        </svg>
        <div>
          <strong>{numberLabel(total)}</strong>
          <span>Estimated scans</span>
        </div>
      </div>
      <ul className="workspace-donut-legend">
        {visible.map((slice) => (
          <li key={slice.channel}>
            <span className="workspace-dot" style={{ color: accent(slice) }} />
            <span>{label(slice)}</span>
            <span className="workspace-description">{numberLabel(slice.humanScans)}</span>
            <strong>{percentLabel(ratio(slice.humanScans, total))}</strong>
          </li>
        ))}
      </ul>
    </section>
  );
}
