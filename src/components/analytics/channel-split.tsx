import { channelPresentation } from "@/features/channels/presentation";
import type { ChannelSlice } from "@/features/analytics/types";

export function ChannelSplit({ slices }: { slices: ChannelSlice[] }) {
  const max = Math.max(1, ...slices.map((slice) => slice.humanScans));
  const label = (slice: ChannelSlice) => slice.name ?? channelPresentation(slice.channel).label;
  const accent = (slice: ChannelSlice) => slice.accent ?? channelPresentation(slice.channel).accent;

  return (
    <section className="card p-5">
      <h2 className="text-lg font-semibold">Channel split</h2>
      <p className="mt-1 text-sm text-muted">Estimated human scans by QR channel.</p>
      <ul className="mt-5 space-y-4">
        {slices.map((slice) => (
          <li key={slice.channel}>
            <div className="flex justify-between text-sm">
              <span>{label(slice)}</span>
              <span className="tabular-nums">
                {slice.humanScans.toLocaleString("en-IN")}
                <span className="ml-2 text-muted">raw {slice.rawHits.toLocaleString("en-IN")}</span>
              </span>
            </div>
            <div className="mt-2 h-2 rounded-full bg-canvas">
              <div
                className="h-2 rounded-full"
                style={{
                  width: `${(slice.humanScans / max) * 100}%`,
                  backgroundColor: accent(slice),
                }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
