import { randomUUID } from "node:crypto";
import { DeviceType, type Company } from "@/generated/prisma/client";
import type { Permission } from "@/features/auth/permissions";
import type { TenantContext } from "@/lib/auth/context";
import { getPrisma } from "@/lib/db/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dateOnly, rangeToUtcInstants } from "./date-range";
import { prismaAnalyticsRepository } from "./repository";
import { getOverview, getStoreDetail } from "./service";

// Run ONLY against an isolated development Neon branch with migrations applied:
//   RUN_DB_TESTS=1 npm test  (DATABASE_URL and DIRECT_URL exported)
const enabled = process.env.RUN_DB_TESTS === "1";
const suffix = `analytics-it-${Date.now()}`;
const RANGE = { from: "2026-11-01", to: "2026-11-08" };

function context(company: Company, permissions: readonly Permission[] = ["reports:read"]) {
  return {
    userId: "it-user",
    orgId: company.clerkOrgId,
    orgRole: "org:admin",
    orgSlug: "analytics-it",
    companyId: company.id,
    company,
    permissions,
  } satisfies TenantContext;
}

describe.skipIf(!enabled)("analytics aggregates (database)", () => {
  let prisma: ReturnType<typeof getPrisma>;
  let companyA: Company;
  let companyB: Company;
  let storeAlphaId: string;
  let storeBetaId: string;
  let qrInstagramId: string;
  let qrFacebookId: string;
  let qrWebsiteId: string;
  let qrOtherTenantId: string;
  let instagramChannelId: string;
  let facebookChannelId: string;
  let websiteChannelId: string;
  let otherTenantChannelId: string;

  beforeAll(async () => {
    prisma = getPrisma();
    companyA = await prisma.company.create({
      data: { clerkOrgId: `${suffix}-a`, name: "IT Analytics A" },
    });
    companyB = await prisma.company.create({
      data: { clerkOrgId: `${suffix}-b`, name: "IT Analytics B" },
    });

    const channels = [];
    for (const channel of [
      { companyId: companyA.id, key: "instagram", name: "Instagram" },
      { companyId: companyA.id, key: "facebook", name: "Facebook" },
      { companyId: companyA.id, key: "website", name: "Website" },
      { companyId: companyB.id, key: "instagram", name: "Instagram" },
    ]) {
      channels.push(await prisma.channel.create({ data: { ...channel, icon: "generic" } }));
    }
    [instagramChannelId, facebookChannelId, websiteChannelId, otherTenantChannelId] = channels.map(
      (channel) => channel.id,
    );

    const alpha = await prisma.store.create({
      data: { companyId: companyA.id, name: "IT Alpha", city: "Ghansoli" },
    });
    const beta = await prisma.store.create({
      data: { companyId: companyA.id, name: "IT Beta", city: "Powai" },
    });
    storeAlphaId = alpha.id;
    storeBetaId = beta.id;

    const slug = () => `s_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const qrIds: string[] = [];
    for (const item of [
      { storeId: storeAlphaId, channelId: instagramChannelId },
      { storeId: storeAlphaId, channelId: facebookChannelId },
      { storeId: storeBetaId, channelId: websiteChannelId },
    ]) {
      const qr = await prisma.qRCode.create({
        data: {
          companyId: companyA.id,
          storeId: item.storeId,
          channelId: item.channelId,
          slug: slug(),
          destinationUrl: "https://example.com/demo/analytics-it",
        },
      });
      qrIds.push(qr.id);
    }
    [qrInstagramId, qrFacebookId, qrWebsiteId] = qrIds;

    const otherStore = await prisma.store.create({
      data: { companyId: companyB.id, name: "IT Other Tenant" },
    });
    qrOtherTenantId = (
      await prisma.qRCode.create({
        data: {
          companyId: companyB.id,
          storeId: otherStore.id,
          channelId: otherTenantChannelId,
          slug: slug(),
          destinationUrl: "https://example.com/demo/other-tenant",
        },
      })
    ).id;

    await prisma.scanDaily.createMany({
      data: [
        // Current IST business dates, human rows.
        {
          companyId: companyA.id,
          qrCodeId: qrInstagramId,
          date: dateOnly("2026-11-01"),
          deviceType: DeviceType.MOBILE,
          rawHits: 6,
          humanScans: 5,
        },
        {
          companyId: companyA.id,
          qrCodeId: qrInstagramId,
          date: dateOnly("2026-11-02"),
          deviceType: DeviceType.MOBILE,
          rawHits: 5,
          humanScans: 4,
        },
        {
          companyId: companyA.id,
          qrCodeId: qrFacebookId,
          date: dateOnly("2026-11-01"),
          deviceType: DeviceType.DESKTOP,
          rawHits: 2,
          humanScans: 2,
        },
        {
          companyId: companyA.id,
          qrCodeId: qrFacebookId,
          date: dateOnly("2026-11-02"),
          deviceType: DeviceType.DESKTOP,
          rawHits: 3,
          humanScans: 2,
        },
        {
          companyId: companyA.id,
          qrCodeId: qrWebsiteId,
          date: dateOnly("2026-11-01"),
          deviceType: DeviceType.MOBILE,
          rawHits: 1,
          humanScans: 0,
        },
        {
          companyId: companyA.id,
          qrCodeId: qrWebsiteId,
          date: dateOnly("2026-11-02"),
          deviceType: DeviceType.MOBILE,
          rawHits: 1,
          humanScans: 1,
        },
        // Bots inflate raw hits only.
        {
          companyId: companyA.id,
          qrCodeId: qrInstagramId,
          date: dateOnly("2026-11-01"),
          deviceType: DeviceType.OTHER,
          isBot: true,
          rawHits: 3,
          humanScans: 0,
        },
        // Outside both current and comparison ranges; must be excluded.
        {
          companyId: companyA.id,
          qrCodeId: qrInstagramId,
          date: dateOnly("2026-11-09"),
          deviceType: DeviceType.MOBILE,
          rawHits: 99,
          humanScans: 99,
        },
        // Previous comparable window.
        ...PREVIOUS_RANGE_ROWS(companyA.id),
        // Another tenant with a much larger number; must never appear in A's report.
        {
          companyId: companyB.id,
          qrCodeId: qrOtherTenantId,
          date: dateOnly("2026-11-01"),
          deviceType: DeviceType.MOBILE,
          rawHits: 500,
          humanScans: 500,
        },
      ],
    });

    const boundary = rangeToUtcInstants(RANGE);
    await prisma.scan.createMany({
      data: [
        // Exactly at the inclusive UTC start of the IST range.
        {
          companyId: companyA.id,
          storeId: storeAlphaId,
          qrCodeId: qrInstagramId,
          channelId: instagramChannelId,
          scannedAt: boundary.from,
          deviceType: DeviceType.MOBILE,
        },
        {
          companyId: companyA.id,
          storeId: storeAlphaId,
          qrCodeId: qrInstagramId,
          channelId: instagramChannelId,
          scannedAt: new Date("2026-11-02T13:45:00.000Z"),
          deviceType: DeviceType.MOBILE,
        },
        {
          companyId: companyA.id,
          storeId: storeAlphaId,
          qrCodeId: qrInstagramId,
          channelId: instagramChannelId,
          scannedAt: new Date("2026-11-02T06:30:00.000Z"),
          deviceType: DeviceType.OTHER,
          isBot: true,
        },
        // Exactly at the exclusive UTC end; must be excluded.
        {
          companyId: companyA.id,
          storeId: storeAlphaId,
          qrCodeId: qrInstagramId,
          channelId: instagramChannelId,
          scannedAt: boundary.to,
          deviceType: DeviceType.MOBILE,
        },
      ],
    });
  });

  afterAll(async () => {
    prisma ??= getPrisma();
    const companyIds = [companyA?.id, companyB?.id].filter(Boolean);
    await prisma.scanDaily.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.scan.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.qRCode.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.channel.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.store.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
  });

  function PREVIOUS_RANGE_ROWS(companyId: string) {
    return [
      {
        companyId,
        qrCodeId: qrInstagramId,
        date: dateOnly("2026-10-27"),
        deviceType: DeviceType.MOBILE,
        rawHits: 5,
        humanScans: 4,
      },
      {
        companyId,
        qrCodeId: qrFacebookId,
        date: dateOnly("2026-10-27"),
        deviceType: DeviceType.DESKTOP,
        rawHits: 3,
        humanScans: 2,
      },
      {
        companyId,
        qrCodeId: qrWebsiteId,
        date: dateOnly("2026-10-27"),
        deviceType: DeviceType.MOBILE,
        rawHits: 1,
        humanScans: 1,
      },
    ];
  }

  const query = { range: "custom" as const, channel: "all" as const, ...RANGE };
  const deps = {
    analytics: prismaAnalyticsRepository,
    now: () => new Date("2026-11-08T10:00:00.000Z"),
  };

  it("matches seeded totals, series, split and comparison exactly", async () => {
    const result = await getOverview(context(companyA), query, deps);

    expect(result.totals).toEqual({ rawHits: 21, humanScans: 14 });
    expect(result.comparison.previous).toEqual({ rawHits: 9, humanScans: 7 });
    expect(result.comparison.humanScanChangePct).toBe(100);
    expect(result.topStore).toMatchObject({ storeId: storeAlphaId, humanScans: 13 });
    expect(result.topChannel).toMatchObject({ channel: "instagram", humanScans: 9 });
    expect(result.dailySeries).toHaveLength(7);
    expect(result.dailySeries[0]).toMatchObject({
      date: "2026-11-01",
      rawHits: 12,
      humanScans: 7,
    });
    expect(result.dailySeries[1]).toMatchObject({
      date: "2026-11-02",
      rawHits: 9,
      humanScans: 7,
    });
  });

  it("applies half-open UTC boundaries in the hour-of-day query", async () => {
    const detail = await getStoreDetail(context(companyA), storeAlphaId, query, deps);

    expect(detail.byHour).toEqual([
      { hour: 0, rawHits: 1, humanScans: 1 },
      { hour: 12, rawHits: 1, humanScans: 0 },
      { hour: 19, rawHits: 1, humanScans: 1 },
    ]);
  });

  it("isolates tenants and rejects another tenant's store id", async () => {
    const own = await getOverview(context(companyA), query, deps);
    const other = await getOverview(context(companyB), query, deps);

    expect(other.totals).toEqual({ rawHits: 500, humanScans: 500 });
    expect(own.totals.rawHits).toBe(21);
    await expect(
      getStoreDetail(context(companyB), storeAlphaId, query, deps),
    ).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });
});
