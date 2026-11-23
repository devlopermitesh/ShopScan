import { connection } from "next/server";
import { BarChart } from "@/components/analytics/bar-chart";
import { ChannelSplit } from "@/components/analytics/channel-split";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { MetricCards } from "@/components/analytics/metric-cards";
import { StoreRankTable } from "@/components/analytics/store-rank-table";
import { analyticsQuerySchema } from "@/features/analytics/schemas";
import { getOverview } from "@/features/analytics/service";
import { authorize } from "@/lib/auth/context";
import { flattenSearchParams } from "@/lib/search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function OverviewPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();

  const auth = await authorize("reports:read");
  if (!auth.ok) {
    return (
      <section className="space-y-5">
        <h1 className="text-2xl font-semibold">Overview</h1>
        <div className="card p-6">
          <p className="text-sm text-muted">
            DEMO — connect Clerk and Neon to load tenant-scoped analytics.
          </p>
        </div>
      </section>
    );
  }

  const flat = flattenSearchParams(await searchParams);
  const parsed = analyticsQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : analyticsQuerySchema.parse({});

  let overview: Awaited<ReturnType<typeof getOverview>> | null = null;
  let failed = false;
  try {
    overview = await getOverview(auth.context, query);
  } catch {
    failed = true;
  }

  const state = {
    range: query.range,
    channel: query.channel,
    from: query.from,
    to: query.to,
  };

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="mt-1 text-sm text-muted">
          Dates use Asia/Kolkata business days. Human scans are estimates after bot filtering; raw
          hits include previews and repeated requests.
        </p>
      </header>

      <AnalyticsFilters
        basePath="/app"
        state={state}
        canExport={auth.context.permissions.includes("reports:export")}
      />

      {failed ? (
        <div className="card p-6 text-sm text-muted" role="alert">
          Analytics could not be loaded. Please retry.
        </div>
      ) : !overview || overview.totals.humanScans === 0 ? (
        <div className="card p-6 text-sm text-muted">
          No scans recorded for this range.{" "}
          <a href="/app?range=30d&channel=all" className="text-primary underline">
            Reset to 30 days
          </a>
          .
        </div>
      ) : (
        <>
          <MetricCards
            totals={overview.totals}
            comparison={overview.comparison}
            topStore={overview.topStore?.storeName ?? null}
            topChannel={overview.topChannel?.channel ?? null}
          />
          <div className="grid gap-4 lg:grid-cols-2">
            <BarChart
              title="Daily estimated human scans"
              items={overview.dailySeries.map((point) => ({
                key: point.date,
                label: point.date.slice(5),
                value: point.humanScans,
                hint: `${point.rawHits} raw hits`,
              }))}
            />
            <ChannelSplit slices={overview.channelSplit} />
          </div>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Top 5 stores</h2>
            <StoreRankTable rows={overview.topStores} state={state} showCity />
          </section>
        </>
      )}
    </section>
  );
}
