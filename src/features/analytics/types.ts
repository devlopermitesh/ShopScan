import type { DeviceType } from "@/generated/prisma/client";
import type { BusinessDateRange } from "./date-range";

export interface StoreMeta {
  id: string;
  name: string;
  city: string | null;
  isActive: boolean;
  deletedAt: Date | null;
}

export interface ChannelMeta {
  id: string;
  key: string;
  name: string;
  icon: string;
  accent: string;
  archived: boolean;
}

export interface QrMeta {
  id: string;
  storeId: string;
  channelId: string;
  channel: string;
  active?: boolean;
}

export interface AnalyticsMetadata {
  stores: StoreMeta[];
  channels: ChannelMeta[];
  qrCodes: QrMeta[];
}

export interface ChannelOption {
  key: string;
  label: string;
  accent: string;
}

export interface Totals {
  rawHits: number;
  humanScans: number;
}

export interface DailyPoint extends Totals {
  /** Asia/Kolkata business date, `YYYY-MM-DD`. */
  date: string;
}

export interface ChannelSlice extends Totals {
  channel: string;
  name?: string;
  accent?: string;
  icon?: string;
}

export interface DeviceSlice extends Totals {
  deviceType: DeviceType;
}

export interface HourSlice extends Totals {
  /** Hour of day in Asia/Kolkata, 0-23. */
  hour: number;
}

export interface QrSlice extends Totals {
  qrCodeId: string;
}

/** All aggregates are tenant-scoped before they reach this layer. */
export interface AnalyticsSummary {
  byDate: DailyPoint[];
  byQrCode: QrSlice[];
  byDevice: DeviceSlice[];
  byHour: HourSlice[];
  byQrDay?: Array<DailyPoint & { qrCodeId: string }>;
}

export interface SummarizeParams {
  companyId: string;
  range: BusinessDateRange;
  channel?: string;
  storeId?: string;
  includeQrDaily?: boolean;
}

export interface AnalyticsRepository {
  metadata(companyId: string): Promise<AnalyticsMetadata>;
  findStore(companyId: string, storeId: string): Promise<StoreMeta | null>;
  summarize(params: SummarizeParams): Promise<AnalyticsSummary>;
}

export interface StoreRow extends Totals {
  storeId: string;
  storeName: string;
  city: string | null;
  isActive: boolean;
  previous: Totals;
  changePct: number;
  channelMix: ChannelSlice[];
  activeQrCount?: number;
}

export interface StoreList {
  items: StoreRow[];
  nextCursor: string | null;
}

export interface Period {
  from: string;
  to: string;
  timezone: "Asia/Kolkata";
}

export interface ChangeSummary {
  current: Totals;
  previous: Totals;
  rawHitChangePct: number;
  humanScanChangePct: number;
}

export interface OverviewResult {
  period: Period;
  totals: Totals;
  topStore: { storeId: string; storeName: string; humanScans: number } | null;
  topChannel: { channel: string; humanScans: number } | null;
  topChannelLabel?: string;
  comparison: ChangeSummary;
  dailySeries: DailyPoint[];
  channelSplit: ChannelSlice[];
  deviceSplit: DeviceSlice[];
  topStores: StoreRow[];
}

export interface StoreDetailResult {
  store: StoreMeta;
  period: Period;
  totals: Totals;
  comparison: ChangeSummary;
  rank: number | null;
  dailySeries: DailyPoint[];
  channels: ChannelSlice[];
  channelTrends: Array<{ channel: string; scans: DailyPoint[]; changePct: number }>;
  byHour: HourSlice[];
  deviceSplit: DeviceSlice[];
}

export interface ChannelResult {
  channel: string;
  channelName: string;
  channelAccent: string;
  period: Period;
  totals: Totals;
  comparison: ChangeSummary;
  bestStore: { storeId: string; storeName: string; humanScans: number } | null;
  lowestStore: { storeId: string; storeName: string; humanScans: number } | null;
  dailySeries: DailyPoint[];
  stores: StoreRow[];
}

export interface CompareResult {
  period: Period;
  left: { storeId: string; storeName: string; totals: Totals };
  right: { storeId: string; storeName: string; totals: Totals };
  breakdown: Array<{ channel: string; left: Totals; right: Totals }>;
}

export interface ExportResult {
  filename: string;
  contentType: string;
  body: string;
}
