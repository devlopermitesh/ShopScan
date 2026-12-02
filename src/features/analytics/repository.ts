import { Prisma } from "@/generated/prisma/client";
import { channelAccent } from "@/features/channels/meta";
import { getPrisma } from "@/lib/db/client";
import { dateOnly, rangeToUtcInstants } from "./date-range";
import type {
  AnalyticsRepository,
  AnalyticsSummary,
  DailyPoint,
  DeviceSlice,
  HourSlice,
  QrSlice,
  SummarizeParams,
} from "./types";

interface SumRow {
  rawHits: number | null;
  humanScans: number | null;
}

function totals(row: SumRow | undefined) {
  return { rawHits: row?.rawHits ?? 0, humanScans: row?.humanScans ?? 0 };
}

/** Raw Scan rows are only used for the IST hour-of-day histogram. */
async function hourlyDistribution(params: SummarizeParams): Promise<HourSlice[]> {
  const { from, to } = rangeToUtcInstants(params.range);
  const conditions: Prisma.Sql[] = [
    Prisma.sql`"companyId" = ${params.companyId}`,
    Prisma.sql`"scannedAt" >= ${from}`,
    Prisma.sql`"scannedAt" < ${to}`,
  ];

  if (params.channel) {
    conditions.push(Prisma.sql`EXISTS (
      SELECT 1 FROM "Channel" c
      WHERE c."id" = "Scan"."channelId"
        AND c."companyId" = ${params.companyId}
        AND c."key" = ${params.channel}
    )`);
  }
  if (params.storeId) {
    conditions.push(Prisma.sql`"storeId" = ${params.storeId}`);
  }

  const rows = await getPrisma().$queryRaw<
    Array<{ hour: number; rawHits: number; humanScans: number }>
  >(Prisma.sql`
    SELECT EXTRACT(HOUR FROM (("scannedAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Asia/Kolkata'))::int AS hour,
           COUNT(*)::int AS "rawHits",
           COUNT(*) FILTER (WHERE "isBot" = false)::int AS "humanScans"
    FROM "Scan"
    WHERE ${Prisma.join(conditions, " AND ")}
    GROUP BY hour
    ORDER BY hour
  `);

  return rows.map((row) => ({
    hour: Number(row.hour),
    rawHits: Number(row.rawHits),
    humanScans: Number(row.humanScans),
  }));
}

export const prismaAnalyticsRepository: AnalyticsRepository = {
  async metadata(companyId) {
    const [stores, channels, qrCodes] = await Promise.all([
      getPrisma().store.findMany({
        where: { companyId },
        select: { id: true, name: true, city: true, isActive: true, deletedAt: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
      }),
      getPrisma().channel.findMany({
        where: { companyId },
        select: {
          id: true,
          key: true,
          name: true,
          icon: true,
          archivedAt: true,
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
      getPrisma().qRCode.findMany({
        where: { companyId },
        select: {
          id: true,
          storeId: true,
          status: true,
          channel: { select: { id: true, key: true } },
        },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      }),
    ]);

    return {
      stores,
      channels: channels.map((channel) => ({
        id: channel.id,
        key: channel.key,
        name: channel.name,
        icon: channel.icon,
        accent: channelAccent(channel.icon),
        archived: channel.archivedAt !== null,
      })),
      qrCodes: qrCodes.map(({ status, channel, ...qr }) => ({
        ...qr,
        channelId: channel.id,
        channel: channel.key,
        active: status === "ACTIVE",
      })),
    };
  },

  async findStore(companyId, storeId) {
    return getPrisma().store.findFirst({
      where: { id: storeId, companyId },
      select: { id: true, name: true, city: true, isActive: true, deletedAt: true },
    });
  },

  async summarize(params): Promise<AnalyticsSummary> {
    const qrWhere = {
      companyId: params.companyId,
      ...(params.channel ? { channel: { key: params.channel } } : {}),
      ...(params.storeId ? { storeId: params.storeId } : {}),
    };
    const dailyWhere: Prisma.ScanDailyWhereInput = {
      companyId: params.companyId,
      date: {
        gte: dateOnly(params.range.from),
        lt: dateOnly(params.range.to),
      },
      qrCode: { is: qrWhere },
    };

    const [byDateRows, byQrRows, byDeviceRows, byHour, byQrDayRows] = await Promise.all([
      getPrisma().scanDaily.groupBy({
        by: ["date"],
        where: dailyWhere,
        _sum: { rawHits: true, humanScans: true },
        orderBy: { date: "asc" },
      }),
      getPrisma().scanDaily.groupBy({
        by: ["qrCodeId"],
        where: dailyWhere,
        _sum: { rawHits: true, humanScans: true },
      }),
      getPrisma().scanDaily.groupBy({
        by: ["deviceType"],
        where: dailyWhere,
        _sum: { rawHits: true, humanScans: true },
      }),
      hourlyDistribution(params),
      params.includeQrDaily
        ? getPrisma().scanDaily.groupBy({
            by: ["qrCodeId", "date"],
            where: dailyWhere,
            _sum: { rawHits: true, humanScans: true },
          })
        : [],
    ]);

    const byDate: DailyPoint[] = byDateRows.map((row) => ({
      date: row.date.toISOString().slice(0, 10),
      ...totals(row._sum),
    }));
    const byQrCode: QrSlice[] = byQrRows.map((row) => ({
      qrCodeId: row.qrCodeId,
      ...totals(row._sum),
    }));
    const byDevice: DeviceSlice[] = byDeviceRows.map((row) => ({
      deviceType: row.deviceType,
      ...totals(row._sum),
    }));

    return {
      byDate,
      byQrCode,
      byDevice,
      byHour,
      byQrDay: byQrDayRows.map((row) => ({
        qrCodeId: row.qrCodeId,
        date: row.date.toISOString().slice(0, 10),
        ...totals(row._sum),
      })),
    };
  },
};
