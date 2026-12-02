import type { DeviceType } from "@/generated/prisma/client";
import { channelPresentation } from "@/features/channels/presentation";
import type { ApiErrorCode } from "@/lib/api/response";
import type { TenantContext } from "@/lib/auth/context";
import { toCsv, type CsvValue } from "./csv";
import {
  addBusinessDays,
  previousBusinessRange,
  resolveBusinessRange,
  type BusinessDateRange,
} from "./date-range";
import { prismaAnalyticsRepository } from "./repository";
import type {
  AnalyticsMetadata,
  AnalyticsRepository,
  AnalyticsSummary,
  ChannelOption,
  ChannelResult,
  ChangeSummary,
  CompareResult,
  DailyPoint,
  DeviceSlice,
  ExportResult,
  OverviewResult,
  Period,
  StoreDetailResult,
  StoreList,
  StoreMeta,
  StoreRow,
  Totals,
} from "./types";
import type { AnalyticsQuery, CompareQuery, ExportQuery, LeaderboardQuery } from "./schemas";

export class AnalyticsServiceError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "AnalyticsServiceError";
  }
}

export interface AnalyticsServiceDeps {
  analytics: AnalyticsRepository;
  now: () => Date;
}

export const defaultAnalyticsDeps: AnalyticsServiceDeps = {
  analytics: prismaAnalyticsRepository,
  now: () => new Date(),
};

const DEVICE_ORDER: readonly DeviceType[] = ["MOBILE", "DESKTOP", "TABLET", "OTHER"];

function assertPermission(context: TenantContext, permission: "reports:read" | "reports:export") {
  if (!context.permissions.includes(permission)) {
    throw new AnalyticsServiceError("UNAUTHORIZED", "Permission denied", 403);
  }
}

export function channelFromToken(token: string): string | undefined {
  const key = token.trim().toLowerCase().replace(/-/g, "_");
  if (!key || key === "all") return undefined;
  return key;
}

function emptyTotals(): Totals {
  return { rawHits: 0, humanScans: 0 };
}

function addInto(target: Totals, source: Totals): void {
  target.rawHits += source.rawHits;
  target.humanScans += source.humanScans;
}

function periodFor(range: BusinessDateRange): Period {
  return { from: range.from, to: range.to, timezone: "Asia/Kolkata" };
}

function changePct(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function changeSummary(current: Totals, previous: Totals): ChangeSummary {
  return {
    current,
    previous,
    rawHitChangePct: changePct(current.rawHits, previous.rawHits),
    humanScanChangePct: changePct(current.humanScans, previous.humanScans),
  };
}

function totalsFromSummary(summary: AnalyticsSummary): Totals {
  const result = emptyTotals();
  for (const slice of summary.byQrCode) addInto(result, slice);
  return result;
}

function dailySeries(byDate: DailyPoint[], range: BusinessDateRange): DailyPoint[] {
  const points = new Map(byDate.map((point) => [point.date, point]));
  const series: DailyPoint[] = [];

  for (let date = range.from; date < range.to; date = addBusinessDays(date, 1)) {
    series.push(points.get(date) ?? { date, ...emptyTotals() });
  }

  return series;
}

function deviceSplit(summary: AnalyticsSummary): DeviceSlice[] {
  const points = new Map(summary.byDevice.map((point) => [point.deviceType, point]));
  return DEVICE_ORDER.map(
    (deviceType) => points.get(deviceType) ?? { deviceType, ...emptyTotals() },
  );
}

function channelSplit(
  summary: AnalyticsSummary,
  metadata: AnalyticsMetadata,
  onlyChannel?: string,
) {
  const channelByQr = new Map(metadata.qrCodes.map((qr) => [qr.id, qr.channel]));
  const totalsByChannel = new Map<string, Totals>();

  for (const slice of summary.byQrCode) {
    const channel = channelByQr.get(slice.qrCodeId);
    if (!channel) continue;
    const entry = totalsByChannel.get(channel) ?? emptyTotals();
    addInto(entry, slice);
    totalsByChannel.set(channel, entry);
  }

  const metaByKey = new Map(metadata.channels.map((channel) => [channel.key, channel]));
  const channels = onlyChannel ? [onlyChannel] : metadata.channels.map((channel) => channel.key);
  return channels.map((channel) => {
    const meta = metaByKey.get(channel);
    const presentation = channelPresentation(channel, meta?.name);
    return {
      channel,
      name: presentation.label,
      accent: meta?.accent ?? presentation.accent,
      icon: meta?.icon ?? presentation.icon,
      ...(totalsByChannel.get(channel) ?? emptyTotals()),
    };
  });
}

interface StoreTotals {
  totals: Totals;
  channelMix: Map<string, Totals>;
}

function storeTotals(summary: AnalyticsSummary, metadata: AnalyticsMetadata) {
  const qrMeta = new Map(metadata.qrCodes.map((qr) => [qr.id, qr]));
  const result = new Map<string, StoreTotals>();

  for (const slice of summary.byQrCode) {
    const qr = qrMeta.get(slice.qrCodeId);
    if (!qr) continue;

    const entry = result.get(qr.storeId) ?? { totals: emptyTotals(), channelMix: new Map() };
    addInto(entry.totals, slice);
    const mix = entry.channelMix.get(qr.channel) ?? emptyTotals();
    addInto(mix, slice);
    entry.channelMix.set(qr.channel, mix);
    result.set(qr.storeId, entry);
  }

  return result;
}

function buildStoreRows(
  current: AnalyticsSummary,
  previous: AnalyticsSummary,
  metadata: AnalyticsMetadata,
  search: string | undefined,
  sort: "most" | "least" | "fastest",
): StoreRow[] {
  const currentByStore = storeTotals(current, metadata);
  const previousByStore = storeTotals(previous, metadata);
  const needle = search?.trim().toLowerCase();
  const activeCodes = new Map<string, number>();
  for (const qr of metadata.qrCodes) {
    if (qr.active) activeCodes.set(qr.storeId, (activeCodes.get(qr.storeId) ?? 0) + 1);
  }

  const rows = metadata.stores
    .filter(
      (store) =>
        !needle ||
        store.name.toLowerCase().includes(needle) ||
        (store.city?.toLowerCase().includes(needle) ?? false),
    )
    .map((store) => {
      const now = currentByStore.get(store.id)?.totals ?? emptyTotals();
      const before = previousByStore.get(store.id)?.totals ?? emptyTotals();
      const mix = currentByStore.get(store.id)?.channelMix ?? new Map<string, Totals>();
      const channelMix = metadata.channels.map((channel) => {
        const presentation = channelPresentation(channel.key, channel.name);
        return {
          channel: channel.key,
          name: presentation.label,
          accent: channel.accent,
          icon: channel.icon,
          ...(mix.get(channel.key) ?? emptyTotals()),
        };
      });

      return {
        storeId: store.id,
        storeName: store.name,
        city: store.city,
        isActive: store.isActive,
        ...now,
        previous: before,
        changePct: changePct(now.humanScans, before.humanScans),
        channelMix,
        activeQrCount: store.isActive ? (activeCodes.get(store.id) ?? 0) : 0,
      } satisfies StoreRow;
    });

  rows.sort((a, b) => {
    if (sort === "least") {
      return a.humanScans - b.humanScans || a.storeName.localeCompare(b.storeName);
    }
    if (sort === "fastest") {
      return (
        b.changePct - a.changePct ||
        b.humanScans - a.humanScans ||
        a.storeName.localeCompare(b.storeName)
      );
    }
    return (
      b.humanScans - a.humanScans || b.rawHits - a.rawHits || a.storeName.localeCompare(b.storeName)
    );
  });

  return rows;
}

function topStore(rows: StoreRow[]) {
  const first = rows.find((row) => row.humanScans > 0);
  return first
    ? { storeId: first.storeId, storeName: first.storeName, humanScans: first.humanScans }
    : null;
}

function topChannel(rows: ReturnType<typeof channelSplit>) {
  const first = rows.reduce<(typeof rows)[number] | null>(
    (best, row) => (row.humanScans > (best?.humanScans ?? 0) ? row : best),
    null,
  );
  return first ? { channel: first.channel, humanScans: first.humanScans } : null;
}

async function loadWindow(
  companyId: string,
  query: AnalyticsQuery,
  deps: AnalyticsServiceDeps,
  storeId?: string,
) {
  const range = resolveBusinessRange(query, deps.now());
  const previous = previousBusinessRange(range);
  const metadata = await deps.analytics.metadata(companyId);
  const channel = channelFromToken(query.channel);

  const [current, prior] = await Promise.all([
    deps.analytics.summarize({
      companyId,
      range,
      channel,
      storeId,
      ...(storeId ? { includeQrDaily: true } : {}),
    }),
    deps.analytics.summarize({ companyId, range: previous, channel, storeId }),
  ]);

  return { range, current, prior, metadata, channel };
}

export async function getOverview(
  context: TenantContext,
  query: AnalyticsQuery,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<OverviewResult> {
  assertPermission(context, "reports:read");
  const { range, current, prior, metadata, channel } = await loadWindow(
    context.companyId,
    query,
    deps,
  );
  const rows = buildStoreRows(current, prior, metadata, undefined, "most");
  const split = channelSplit(current, metadata, channel);
  const leadingChannel = topChannel(split);

  return {
    period: periodFor(range),
    totals: totalsFromSummary(current),
    topStore: topStore(rows),
    topChannel: leadingChannel,
    topChannelLabel: split.find((slice) => slice.channel === leadingChannel?.channel)?.name,
    comparison: changeSummary(totalsFromSummary(current), totalsFromSummary(prior)),
    dailySeries: dailySeries(current.byDate, range),
    channelSplit: split,
    deviceSplit: deviceSplit(current),
    topStores: rows.slice(0, 5),
  };
}

export async function listAnalyticsStores(
  context: TenantContext,
  query: LeaderboardQuery,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<StoreList> {
  assertPermission(context, "reports:read");
  const { current, prior, metadata } = await loadWindow(context.companyId, query, deps);
  const rows = buildStoreRows(current, prior, metadata, query.search, query.sort);

  const start = query.cursor ? rows.findIndex((row) => row.storeId === query.cursor) : 0;
  if (start < 0) {
    throw new AnalyticsServiceError("BAD_REQUEST", "Invalid cursor", 400);
  }

  const items = rows.slice(start, start + query.limit);
  return {
    items,
    nextCursor: rows[start + query.limit]?.storeId ?? null,
  };
}

export async function getStoreDirectory(
  context: TenantContext,
  query: LeaderboardQuery,
  requestedPage: number,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
) {
  assertPermission(context, "reports:read");
  const { range, current, prior, metadata } = await loadWindow(context.companyId, query, deps);
  const fleet = buildStoreRows(current, prior, metadata, undefined, query.sort);
  const needle = query.search?.trim().toLowerCase();
  const rows = needle
    ? fleet.filter(
        (row) =>
          row.storeName.toLowerCase().includes(needle) || row.city?.toLowerCase().includes(needle),
      )
    : fleet;
  const regions = new Map<string, { scans: number; count: number }>();
  let activeCodes = 0;
  for (const row of fleet) {
    activeCodes += row.activeQrCount ?? 0;
    if (!row.city) continue;
    const region = regions.get(row.city) ?? { scans: 0, count: 0 };
    region.scans += row.humanScans;
    region.count += 1;
    regions.set(row.city, region);
  }
  const leading = [...regions.entries()].sort((a, b) => b[1].scans - a[1].scans)[0];
  const pageCount = Math.max(1, Math.ceil(rows.length / query.limit));
  const page = Math.max(1, Math.min(pageCount, requestedPage));
  const start = (page - 1) * query.limit;
  return {
    items: rows.slice(start, start + query.limit),
    total: rows.length,
    active: metadata.stores.filter((store) => store.isActive).length,
    inactive: metadata.stores.filter((store) => !store.isActive).length,
    maximum: rows.reduce((max, row) => Math.max(max, row.humanScans), 0),
    leading,
    activeCodes,
    period: periodFor(range),
    page,
    pageCount,
    start,
  };
}

export async function getStoreDetail(
  context: TenantContext,
  storeId: string,
  query: AnalyticsQuery,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<StoreDetailResult> {
  assertPermission(context, "reports:read");
  const store = await deps.analytics.findStore(context.companyId, storeId);
  if (!store) throw new AnalyticsServiceError("NOT_FOUND", "Store not found", 404);

  const { range, current, prior, metadata, channel } = await loadWindow(
    context.companyId,
    query,
    deps,
    storeId,
  );
  const allStores = await deps.analytics.summarize({
    companyId: context.companyId,
    range,
    channel,
  });
  const ranked = buildStoreRows(allStores, allStores, metadata, undefined, "most");
  const rankIndex = ranked.findIndex((row) => row.storeId === storeId);
  const hasScans = totalsFromSummary(current).humanScans > 0;
  const channelByQr = new Map(metadata.qrCodes.map((qr) => [qr.id, qr.channel]));
  const scansByChannel = new Map<string, Map<string, DailyPoint>>();
  for (const point of current.byQrDay ?? []) {
    const qrChannel = channelByQr.get(point.qrCodeId);
    if (!qrChannel) continue;
    const dates = scansByChannel.get(qrChannel) ?? new Map<string, DailyPoint>();
    const date = dates.get(point.date) ?? { date: point.date, ...emptyTotals() };
    addInto(date, point);
    dates.set(point.date, date);
    scansByChannel.set(qrChannel, dates);
  }

  const channels = channelSplit(current, metadata, channel);
  const priorByChannel = new Map(
    channelSplit(prior, metadata, channel).map((slice) => [slice.channel, slice.humanScans]),
  );

  return {
    store,
    period: periodFor(range),
    totals: totalsFromSummary(current),
    comparison: changeSummary(totalsFromSummary(current), totalsFromSummary(prior)),
    rank: hasScans && rankIndex >= 0 ? rankIndex + 1 : null,
    dailySeries: dailySeries(current.byDate, range),
    channels,
    channelTrends: channels.map((slice) => ({
      channel: slice.channel,
      scans: dailySeries([...(scansByChannel.get(slice.channel)?.values() ?? [])], range),
      changePct: changePct(slice.humanScans, priorByChannel.get(slice.channel) ?? 0),
    })),
    byHour: current.byHour,
    deviceSplit: deviceSplit(current),
  };
}

export async function getChannelDetail(
  context: TenantContext,
  channel: string,
  query: AnalyticsQuery & { allStores?: boolean },
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<ChannelResult> {
  assertPermission(context, "reports:read");
  const range = resolveBusinessRange(query, deps.now());
  const previous = previousBusinessRange(range);
  const [current, prior, metadata] = await Promise.all([
    deps.analytics.summarize({ companyId: context.companyId, range, channel }),
    deps.analytics.summarize({ companyId: context.companyId, range: previous, channel }),
    deps.analytics.metadata(context.companyId),
  ]);
  const channelMeta = metadata.channels.find((item) => item.key === channel);
  if (!channelMeta) throw new AnalyticsServiceError("NOT_FOUND", "Channel not found", 404);
  const presentation = channelPresentation(channelMeta.key, channelMeta.name);
  const rows = buildStoreRows(current, prior, metadata, undefined, "most");
  const withScans = rows.filter((row) => row.humanScans > 0);
  const low = withScans.at(-1);

  return {
    channel,
    channelName: presentation.label,
    channelAccent: presentation.accent,
    period: periodFor(range),
    totals: totalsFromSummary(current),
    comparison: changeSummary(totalsFromSummary(current), totalsFromSummary(prior)),
    bestStore: topStore(rows),
    lowestStore: low
      ? { storeId: low.storeId, storeName: low.storeName, humanScans: low.humanScans }
      : null,
    dailySeries: dailySeries(current.byDate, range),
    stores: query.allStores ? rows : rows.slice(0, 50),
  };
}

export async function compareStores(
  context: TenantContext,
  query: CompareQuery,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<CompareResult> {
  assertPermission(context, "reports:read");
  const [leftStore, rightStore] = await Promise.all([
    deps.analytics.findStore(context.companyId, query.left),
    deps.analytics.findStore(context.companyId, query.right),
  ]);
  if (!leftStore || !rightStore) {
    throw new AnalyticsServiceError("NOT_FOUND", "Store not found", 404);
  }

  const range = resolveBusinessRange(query, deps.now());
  const channel = channelFromToken(query.channel);
  const [left, right, metadata] = await Promise.all([
    deps.analytics.summarize({ companyId: context.companyId, range, channel, storeId: query.left }),
    deps.analytics.summarize({
      companyId: context.companyId,
      range,
      channel,
      storeId: query.right,
    }),
    deps.analytics.metadata(context.companyId),
  ]);
  const channelByQr = new Map(metadata.qrCodes.map((qr) => [qr.id, qr.channel]));
  const byChannel = (summary: AnalyticsSummary) => {
    const result = new Map<string, Totals>();
    for (const slice of summary.byQrCode) {
      const channel = channelByQr.get(slice.qrCodeId);
      if (!channel) continue;
      const entry = result.get(channel) ?? emptyTotals();
      addInto(entry, slice);
      result.set(channel, entry);
    }
    return result;
  };
  const leftByChannel = byChannel(left);
  const rightByChannel = byChannel(right);
  const channels = channel ? [channel] : metadata.channels.map((item) => item.key);

  return {
    period: periodFor(range),
    left: {
      storeId: leftStore.id,
      storeName: leftStore.name,
      totals: totalsFromSummary(left),
    },
    right: {
      storeId: rightStore.id,
      storeName: rightStore.name,
      totals: totalsFromSummary(right),
    },
    breakdown: channels.map((item) => ({
      channel: item,
      left: leftByChannel.get(item) ?? emptyTotals(),
      right: rightByChannel.get(item) ?? emptyTotals(),
    })),
  };
}

export async function listStoreOptions(
  context: TenantContext,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<Array<{ id: string; name: string }>> {
  assertPermission(context, "reports:read");
  const metadata = await deps.analytics.metadata(context.companyId);
  return metadata.stores
    .filter((store: StoreMeta) => store.deletedAt === null)
    .map((store) => ({ id: store.id, name: store.name }));
}

export async function listChannelOptions(
  context: TenantContext,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<ChannelOption[]> {
  assertPermission(context, "reports:read");
  const metadata = await deps.analytics.metadata(context.companyId);
  return metadata.channels.map((channel) => {
    const presentation = channelPresentation(channel.key, channel.name);
    return {
      key: channel.key,
      label: presentation.label,
      accent: channel.accent,
    };
  });
}

export async function exportAnalytics(
  context: TenantContext,
  query: ExportQuery,
  deps: AnalyticsServiceDeps = defaultAnalyticsDeps,
): Promise<ExportResult> {
  assertPermission(context, "reports:export");
  const {
    range,
    current,
    prior,
    metadata,
    channel: filter,
  } = await loadWindow(context.companyId, query, deps);
  const rows = buildStoreRows(current, prior, metadata, query.search, query.sort);
  const previousByStore = storeTotals(prior, metadata);
  const csvRows: Array<Record<string, CsvValue>> = [];

  for (const row of rows) {
    for (const channel of row.channelMix) {
      if (filter && channel.channel !== filter) continue;
      const previousScans =
        previousByStore.get(row.storeId)?.channelMix.get(channel.channel)?.humanScans ?? 0;
      csvRows.push({
        from: range.from,
        to: range.to,
        store: row.storeName,
        channel: channel.channel,
        rawHits: channel.rawHits,
        humanScans: channel.humanScans,
        previousHumanScans: previousScans,
        changePct: changePct(channel.humanScans, previousScans),
      });
    }
  }

  return {
    filename: `storescan-report-${range.from}-to-${range.to}.csv`,
    contentType: "text/csv; charset=utf-8",
    body: toCsv(csvRows, [
      { key: "from", label: "From (IST)" },
      { key: "to", label: "To (IST)" },
      { key: "store", label: "Store" },
      { key: "channel", label: "Channel" },
      { key: "rawHits", label: "Raw hits" },
      { key: "humanScans", label: "Estimated human scans" },
      { key: "previousHumanScans", label: "Previous human scans" },
      { key: "changePct", label: "Change %" },
    ]),
  };
}
