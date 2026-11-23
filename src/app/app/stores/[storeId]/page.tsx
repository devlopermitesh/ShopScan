import Link from "next/link";
import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { BarChart } from "@/components/analytics/bar-chart";
import { MetricCards } from "@/components/analytics/metric-cards";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import { analyticsQuerySchema } from "@/features/analytics/schemas";
import {
  AnalyticsServiceError,
  getStoreDetail,
  listStoreOptions,
} from "@/features/analytics/service";
import { authorize } from "@/lib/auth/context";
import { flattenSearchParams } from "@/lib/search-params";

type Params = Promise<{ storeId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function StoreDetailPage({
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
        <h1 className="text-2xl font-semibold">Store detail</h1>
        <div className="card p-6">
          <p className="text-sm text-muted">
            DEMO — connect Clerk and Neon to load store analytics.
          </p>
        </div>
      </section>
    );
  }

  const { storeId } = await params;
  const flat = flattenSearchParams(await searchParams);
  const parsed = analyticsQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : analyticsQuerySchema.parse({});
  const state = {
    range: query.range,
    channel: query.channel,
    from: query.from,
    to: query.to,
  };

  let detail: Awaited<ReturnType<typeof getStoreDetail>> | null = null;
  let options: Awaited<ReturnType<typeof listStoreOptions>> = [];
  let status: "ok" | "missing" | "failed" = "ok";
  try {
    [detail, options] = await Promise.all([
      getStoreDetail(auth.context, storeId, query),
      listStoreOptions(auth.context),
    ]);
  } catch (error) {
    status =
      error instanceof AnalyticsServiceError && error.code === "NOT_FOUND" ? "missing" : "failed";
  }

  if (status !== "ok" || !detail) {
    return (
      <section className="space-y-5">
        <h1 className="text-2xl font-semibold">Store detail</h1>
        <AnalyticsFilters basePath={`/app/stores/${storeId}`} state={state} />
        <div className="card p-6 text-sm text-muted" role="alert">
          {status === "missing"
            ? "Store not found in this organization."
            : "Store analytics could not be loaded. Please retry."}
        </div>
      </section>
    );
  }

  const hours = Array.from({ length: 24 }, (_, hour) => {
    const found = detail.byHour.find((item) => item.hour === hour);
    return {
      key: String(hour),
      label: `${hour.toString().padStart(2, "0")}:00`,
      value: found?.humanScans ?? 0,
      hint: `${found?.rawHits ?? 0} raw hits`,
    };
  });
  const topChannel = detail.channels.reduce((best, item) =>
    item.humanScans > best.humanScans ? item : best,
  );

  return (
    <section className="space-y-5">
      <header className="space-y-1">
        <Link href="/app/stores" className="text-sm text-primary underline">
          ← Back to stores
        </Link>
        <h1 className="text-2xl font-semibold">{detail.store.name}</h1>
        <p className="text-sm text-muted">
          {detail.rank ? `Rank #${detail.rank} this range` : "No ranked scans this range"} ·{" "}
          {detail.period.from} → {detail.period.to} (IST)
        </p>
      </header>

      <AnalyticsFilters basePath={`/app/stores/${storeId}`} state={state} />

      {detail.totals.humanScans === 0 ? (
        <div className="card p-6 text-sm text-muted">
          No scans recorded for this range.{" "}
          <Link href="/app/stores?range=30d&channel=all" className="text-primary underline">
            Reset to 30 days
          </Link>
          .
        </div>
      ) : (
        <>
          <MetricCards
            totals={detail.totals}
            comparison={detail.comparison}
            topStore={detail.store.name}
            topChannel={topChannel.channel}
          />
          <BarChart
            title="Daily estimated human scans"
            items={detail.dailySeries.map((point) => ({
              key: point.date,
              label: point.date.slice(5),
              value: point.humanScans,
              hint: `${point.rawHits} raw hits`,
            }))}
          />
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Channel cards</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {detail.channels.map((item) => (
                <div
                  key={item.channel}
                  className="card p-5"
                  style={{ borderTopColor: CHANNEL_META[item.channel].accent, borderTopWidth: 4 }}
                >
                  <p className="text-sm text-muted">{CHANNEL_META[item.channel].label}</p>
                  <p className="mt-2 text-2xl font-semibold">{item.humanScans}</p>
                  <p className="mt-1 text-xs text-muted">{item.rawHits} raw hits</p>
                </div>
              ))}
            </div>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <BarChart title="Time of day (IST)" items={hours} />
            <section className="card p-5">
              <h2 className="text-lg font-semibold">Device split</h2>
              <ul className="mt-4 space-y-3 text-sm">
                {detail.deviceSplit.map((device) => (
                  <li key={device.deviceType} className="flex justify-between">
                    <span className="text-muted">{device.deviceType}</span>
                    <span className="tabular-nums">
                      {device.humanScans} human / {device.rawHits} raw
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <form
            method="get"
            action="/app/stores/compare"
            className="card flex flex-wrap items-end gap-3 p-4"
          >
            <input type="hidden" name="range" value={state.range ?? "30d"} />
            <input type="hidden" name="channel" value={state.channel ?? "all"} />
            {state.range === "custom" && state.from ? (
              <input type="hidden" name="from" value={state.from} />
            ) : null}
            {state.range === "custom" && state.to ? (
              <input type="hidden" name="to" value={state.to} />
            ) : null}
            <label className="flex flex-col gap-1 text-sm">
              This store
              <select
                name="left"
                defaultValue={storeId}
                className="min-h-11 rounded-control border border-line bg-card px-3"
              >
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Compare with
              <select
                name="right"
                defaultValue={options.find((option) => option.id !== storeId)?.id ?? storeId}
                className="min-h-11 rounded-control border border-line bg-card px-3"
              >
                {options.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="btn-primary">
              Compare
            </button>
          </form>
        </>
      )}
    </section>
  );
}
