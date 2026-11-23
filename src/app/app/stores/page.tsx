import Link from "next/link";
import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { StoreRankTable } from "@/components/analytics/store-rank-table";
import { leaderboardQuerySchema } from "@/features/analytics/schemas";
import { listAnalyticsStores } from "@/features/analytics/service";
import { analyticsHref } from "@/features/analytics/tokens";
import { authorize } from "@/lib/auth/context";
import { flattenSearchParams } from "@/lib/search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function StoresPage({ searchParams }: { searchParams: SearchParams }) {
  await connection();

  const auth = await authorize("reports:read");
  if (!auth.ok) {
    return (
      <section className="space-y-5">
        <h1 className="text-2xl font-semibold">Stores</h1>
        <div className="card p-6">
          <p className="text-sm text-muted">
            DEMO — connect Clerk and Neon to load tenant-scoped store analytics.
          </p>
        </div>
      </section>
    );
  }

  const flat = flattenSearchParams(await searchParams);
  const parsed = leaderboardQuerySchema.safeParse(flat);
  const query = parsed.success ? parsed.data : leaderboardQuerySchema.parse({});

  let stores: Awaited<ReturnType<typeof listAnalyticsStores>> = { items: [], nextCursor: null };
  let failed = false;
  try {
    stores = await listAnalyticsStores(auth.context, query);
  } catch {
    failed = true;
  }

  const state = {
    range: query.range,
    channel: query.channel,
    from: query.from,
    to: query.to,
    search: query.search,
    sort: query.sort,
    cursor: query.cursor,
  };

  return (
    <section className="space-y-5">
      <header>
        <h1 className="text-2xl font-semibold">Stores</h1>
        <p className="mt-1 text-sm text-muted">
          Ranked by estimated human scans. Select a store for channel, time-of-day and device
          detail.
        </p>
      </header>

      <AnalyticsFilters
        basePath="/app/stores"
        state={state}
        showSearch
        canExport={auth.context.permissions.includes("reports:export")}
      />

      {failed ? (
        <div className="card p-6 text-sm text-muted" role="alert">
          Store analytics could not be loaded. Please retry.
        </div>
      ) : stores.items.length === 0 ? (
        <div className="card p-6 text-sm text-muted">
          No matching stores.{" "}
          <Link href="/app/stores?range=30d&channel=all" className="text-primary underline">
            Reset filters
          </Link>
          .
        </div>
      ) : (
        <StoreRankTable rows={stores.items} state={state} showCity />
      )}

      {stores.nextCursor && (
        <a
          href={analyticsHref("/app/stores", state, { cursor: stores.nextCursor })}
          className="btn-primary inline-flex items-center"
        >
          Next page
        </a>
      )}
    </section>
  );
}
