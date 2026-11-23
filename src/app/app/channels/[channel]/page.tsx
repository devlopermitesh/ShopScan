import Link from "next/link";
import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { BarChart } from "@/components/analytics/bar-chart";
import { MetricCards } from "@/components/analytics/metric-cards";
import { StoreRankTable } from "@/components/analytics/store-rank-table";
import { ANALYTICS_CHANNEL_TOKENS, analyticsHref } from "@/features/analytics/tokens";
import { analyticsQuerySchema, singleChannelTokenSchema } from "@/features/analytics/schemas";
import { channelFromToken, getChannelDetail } from "@/features/analytics/service";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { authorize } from "@/lib/auth/context";
import { flattenSearchParams } from "@/lib/search-params";

type Params = Promise<{ channel: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ChannelPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  await connection();

  const auth = await authorize("reports:read");
  if (!auth.ok) {
    return (
      <section className="space-y-5">
        <h1 className="text-2xl font-semibold">Channel</h1>
        <div className="card p-6">
          <p className="text-sm text-muted">
            DEMO — connect Clerk and Neon to load channel analytics.
          </p>
        </div>
      </section>
    );
  }

  const { channel: rawChannel } = await params;
  const tokenResult = singleChannelTokenSchema.safeParse(rawChannel);
  const channel = tokenResult.success ? channelFromToken(tokenResult.data) : undefined;
  const token = tokenResult.success ? tokenResult.data : "instagram";

  const flat = flattenSearchParams(await searchParams);
  const parsed = analyticsQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : analyticsQuerySchema.parse({});
  const state = {
    range: query.range,
    channel: token,
    from: query.from,
    to: query.to,
  };

  let result: Awaited<ReturnType<typeof getChannelDetail>> | null = null;
  let failed = false;
  if (channel) {
    try {
      result = await getChannelDetail(auth.context, channel, query);
    } catch {
      failed = true;
    }
  }

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">
          {channel ? CHANNEL_META[channel].label : "Channel"} analytics
        </h1>
        <p className="mt-1 text-sm text-muted">
          One tab per default QR channel. Filters stay in the URL while you navigate.
        </p>
      </header>

      <div className="card flex flex-wrap gap-2 p-3" aria-label="Channel tabs">
        {ANALYTICS_CHANNEL_TOKENS.filter((item) => item !== "all").map((item) => {
          const active = item === token;
          return (
            <Link
              key={item}
              href={analyticsHref(`/app/channels/${item}`, state)}
              aria-current={active ? "page" : undefined}
              className={`rounded-control border px-3 py-1.5 text-sm ${
                active ? "border-ink bg-ink text-white" : "border-line text-muted hover:text-ink"
              }`}
            >
              {CHANNEL_META[item.toUpperCase() as keyof typeof CHANNEL_META].label}
            </Link>
          );
        })}
      </div>

      <AnalyticsFilters basePath={`/app/channels/${token}`} state={state} />

      {!channel ? (
        <div className="card p-6 text-sm text-muted">Unknown channel.</div>
      ) : failed ? (
        <div className="card p-6 text-sm text-muted" role="alert">
          Channel analytics could not be loaded. Please retry.
        </div>
      ) : !result || result.totals.humanScans === 0 ? (
        <div className="card p-6 text-sm text-muted">
          No scans recorded for this range.{" "}
          <a href={`/app/channels/${token}?range=30d`} className="text-primary underline">
            Reset to 30 days
          </a>
          .
        </div>
      ) : (
        <>
          <MetricCards
            totals={result.totals}
            comparison={result.comparison}
            topStore={result.bestStore?.storeName ?? null}
            topChannel={channel}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="card p-5">
              <p className="text-sm text-muted">Best store</p>
              <p className="mt-1 text-lg font-semibold">{result.bestStore?.storeName ?? "—"}</p>
              <p className="text-sm text-muted">{result.bestStore?.humanScans ?? 0} human scans</p>
            </div>
            <div className="card p-5">
              <p className="text-sm text-muted">Lowest store with scans</p>
              <p className="mt-1 text-lg font-semibold">{result.lowestStore?.storeName ?? "—"}</p>
              <p className="text-sm text-muted">
                {result.lowestStore?.humanScans ?? 0} human scans
              </p>
            </div>
          </div>
          <BarChart
            title="Daily estimated human scans"
            items={result.dailySeries.map((point) => ({
              key: point.date,
              label: point.date.slice(5),
              value: point.humanScans,
              hint: `${point.rawHits} raw hits`,
            }))}
          />
          <StoreRankTable rows={result.stores} state={state} showCity />
        </>
      )}
    </section>
  );
}
