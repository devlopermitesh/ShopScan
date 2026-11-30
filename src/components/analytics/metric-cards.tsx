import { channelPresentation } from "@/features/channels/presentation";
import type { ChangeSummary, Totals } from "@/features/analytics/types";

interface MetricCardsProps {
  totals: Totals;
  comparison: ChangeSummary;
  topStore: string | null;
  topChannel: string | null;
  topChannelLabel?: string;
}

function changeLabel(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}% vs prior range`;
}

export function MetricCards({
  totals,
  comparison,
  topStore,
  topChannel,
  topChannelLabel,
}: MetricCardsProps) {
  const cards = [
    {
      label: "Estimated human scans",
      value: totals.humanScans.toLocaleString("en-IN"),
      note: changeLabel(comparison.humanScanChangePct),
    },
    {
      label: "Raw hits",
      value: totals.rawHits.toLocaleString("en-IN"),
      note: "Includes bot and preview requests",
    },
    {
      label: "Top store",
      value: topStore ?? "—",
      note: "By estimated human scans",
    },
    {
      label: "Top channel",
      value: topChannel ? (topChannelLabel ?? channelPresentation(topChannel).label) : "—",
      note: "By estimated human scans",
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <div key={card.label} className="card p-5">
          <p className="text-sm text-muted">{card.label}</p>
          <p className="mt-2 text-2xl font-semibold">{card.value}</p>
          <p className="mt-1 text-xs text-muted">{card.note}</p>
        </div>
      ))}
    </div>
  );
}
