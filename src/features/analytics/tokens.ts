export const ANALYTICS_CHANNEL_TOKENS = [
  "all",
  "instagram",
  "facebook",
  "google_review",
  "website",
] as const;

export type AnalyticsChannelToken = (typeof ANALYTICS_CHANNEL_TOKENS)[number];

/** Presentational URL helper: no Prisma or server-only imports. */
export interface AnalyticsUrlState {
  range?: string;
  channel?: string;
  from?: string;
  to?: string;
  search?: string;
  sort?: string;
  cursor?: string;
  page?: number;
  left?: string;
  right?: string;
}

export function analyticsHref(
  path: string,
  state: AnalyticsUrlState,
  overrides: AnalyticsUrlState = {},
): string {
  const merged = { ...state, ...overrides };
  const params = new URLSearchParams();
  const range = merged.range ?? "30d";
  const channel = merged.channel ?? "all";

  params.set("range", range);
  params.set("channel", channel);

  if (range === "custom" && merged.from && merged.to) {
    params.set("from", merged.from);
    params.set("to", merged.to);
  }
  if (merged.search) params.set("search", merged.search);
  if (merged.sort && merged.sort !== "most") params.set("sort", merged.sort);
  if (merged.page && merged.page > 1) params.set("page", String(merged.page));
  if (merged.cursor) params.set("cursor", merged.cursor);
  if (merged.left) params.set("left", merged.left);
  if (merged.right) params.set("right", merged.right);

  return `${path}?${params.toString()}`;
}
