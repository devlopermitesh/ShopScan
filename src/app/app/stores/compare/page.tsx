import { connection } from "next/server";
import { AnalyticsFilters } from "@/components/analytics/analytics-filters";
import { channelPresentation } from "@/features/channels/presentation";
import { compareQuerySchema } from "@/features/analytics/schemas";
import {
  AnalyticsServiceError,
  compareStores,
  listChannelOptions,
  listStoreOptions,
} from "@/features/analytics/service";
import { authorizeWorkspacePage } from "@/lib/auth/workspace-page";
import { flattenSearchParams } from "@/lib/search-params";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ComparePage({ searchParams }: { searchParams: SearchParams }) {
  await connection();

  const auth = await authorizeWorkspacePage("reports:read");
  if (!auth.ok) {
    return (
      <section className="workspace-stack">
        <h1 className="workspace-title">Compare stores</h1>
        <div className="workspace-card workspace-pad">
          <p className="text-sm text-muted">DEMO — connect Clerk and Neon to compare stores.</p>
        </div>
      </section>
    );
  }

  const flat = flattenSearchParams(await searchParams);
  const parsed = compareQuerySchema.safeParse(flat);
  const state = {
    range: typeof flat.range === "string" ? flat.range : "30d",
    channel: typeof flat.channel === "string" ? flat.channel : "all",
    from: flat.from,
    to: flat.to,
    left: parsed.success ? parsed.data.left : flat.left,
    right: parsed.success ? parsed.data.right : flat.right,
  };
  const [options, channels] = await Promise.all([
    listStoreOptions(auth.context),
    listChannelOptions(auth.context).catch(() => []),
  ]);

  let comparison: Awaited<ReturnType<typeof compareStores>> | null = null;
  let status: "ok" | "invalid" | "missing" | "failed" = parsed.success ? "ok" : "invalid";
  if (parsed.success) {
    try {
      comparison = await compareStores(auth.context, parsed.data);
    } catch (error) {
      status =
        error instanceof AnalyticsServiceError && error.code === "NOT_FOUND" ? "missing" : "failed";
    }
  }

  const picker = (
    <form method="get" className="workspace-card workspace-filter-form">
      <input type="hidden" name="range" value={state.range} />
      <input type="hidden" name="channel" value={state.channel} />
      {state.range === "custom" && state.from ? (
        <input type="hidden" name="from" value={state.from} />
      ) : null}
      {state.range === "custom" && state.to ? (
        <input type="hidden" name="to" value={state.to} />
      ) : null}
      <label className="flex min-w-44 flex-1 flex-col gap-1 text-sm">
        First store
        <select name="left" defaultValue={state.left ?? options[0]?.id} className="workspace-field">
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex min-w-44 flex-1 flex-col gap-1 text-sm">
        Second store
        <select
          name="right"
          defaultValue={
            state.right ??
            options.find((option) => option.id !== (state.left ?? options[0]?.id))?.id
          }
          className="workspace-field"
        >
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name}
            </option>
          ))}
        </select>
      </label>
      <button type="submit" className="workspace-button workspace-button-primary">
        Compare
      </button>
    </form>
  );

  return (
    <section className="workspace-stack">
      <header>
        <h1 className="workspace-title">Compare stores</h1>
        <p className="mt-1 text-sm text-muted">
          Side-by-side estimated human scans for the selected Asia/Kolkata range.
        </p>
      </header>

      <AnalyticsFilters basePath="/app/stores/compare" state={state} channels={channels} />
      {picker}

      {status === "invalid" ? (
        <div className="workspace-card workspace-pad text-sm text-muted">
          Choose two different stores to compare.
        </div>
      ) : status !== "ok" || !comparison ? (
        <div className="workspace-card workspace-pad text-sm text-muted" role="alert">
          {status === "missing"
            ? "One of the stores was not found in this organization."
            : "Comparison could not be loaded. Please retry."}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {[comparison.left, comparison.right].map((side, index) => (
              <div key={side.storeId} className="card p-5">
                <p className="text-sm text-muted">{index === 0 ? "First store" : "Second store"}</p>
                <p className="mt-1 text-xl font-semibold">{side.storeName}</p>
                <p className="mt-3 text-2xl font-semibold">
                  {side.totals.humanScans.toLocaleString("en-IN")}
                </p>
                <p className="text-xs text-muted">
                  estimated human scans · {side.totals.rawHits.toLocaleString("en-IN")} raw hits
                </p>
              </div>
            ))}
          </div>
          <div className="card overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-muted">
                <tr>
                  <th scope="col" className="p-4 font-medium">
                    Channel
                  </th>
                  <th scope="col" className="p-4 font-medium">
                    {comparison.left.storeName}
                  </th>
                  <th scope="col" className="p-4 font-medium">
                    {comparison.right.storeName}
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparison.breakdown.map((row) => (
                  <tr key={row.channel} className="border-b border-line last:border-0">
                    <td className="p-4">{channelPresentation(row.channel).label}</td>
                    <td className="p-4 tabular-nums">{row.left.humanScans}</td>
                    <td className="p-4 tabular-nums">{row.right.humanScans}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
