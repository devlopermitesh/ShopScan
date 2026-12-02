import type { Company } from "@/generated/prisma/client";
import type { Permission } from "@/features/auth/permissions";
import type { TenantContext } from "@/lib/auth/context";
import { describe, expect, it } from "vitest";
import {
  AnalyticsServiceError,
  compareStores,
  exportAnalytics,
  getChannelDetail,
  getOverview,
  getStoreDetail,
  getStoreDirectory,
  listAnalyticsStores,
  type AnalyticsServiceDeps,
} from "./service";
import type {
  AnalyticsRepository,
  AnalyticsSummary,
  ChannelMeta,
  QrMeta,
  StoreMeta,
  SummarizeParams,
} from "./types";

const CURRENT = { from: "2026-11-01", to: "2026-11-08" };
const PREVIOUS = { from: "2026-10-25", to: "2026-11-01" };

const stores: StoreMeta[] = [
  {
    id: "store-alpha",
    name: "DEMO Alpha",
    city: "Ghansoli",
    isActive: true,
    deletedAt: null,
  },
  {
    id: "store-beta",
    name: "DEMO Beta",
    city: "Powai",
    isActive: true,
    deletedAt: null,
  },
];

const channels: ChannelMeta[] = [
  {
    id: "channel-ig",
    key: "instagram",
    name: "Instagram",
    icon: "instagram",
    accent: "#E1306C",
    archived: false,
  },
  {
    id: "channel-fb",
    key: "facebook",
    name: "Facebook",
    icon: "generic",
    accent: "#2563EB",
    archived: false,
  },
  {
    id: "channel-wa",
    key: "whatsapp",
    name: "WhatsApp",
    icon: "whatsapp",
    accent: "#25D366",
    archived: false,
  },
  {
    id: "channel-web",
    key: "website",
    name: "Website",
    icon: "globe",
    accent: "#0EA5E9",
    archived: false,
  },
];

const qrCodes: QrMeta[] = [
  { id: "qr-ig", storeId: "store-alpha", channelId: "channel-ig", channel: "instagram" },
  { id: "qr-fb", storeId: "store-alpha", channelId: "channel-fb", channel: "facebook" },
  { id: "qr-web", storeId: "store-beta", channelId: "channel-web", channel: "website" },
];

const currentSummary: AnalyticsSummary = {
  byDate: [
    { date: "2026-11-01", rawHits: 6, humanScans: 5 },
    { date: "2026-11-02", rawHits: 12, humanScans: 9 },
  ],
  byQrCode: [
    { qrCodeId: "qr-ig", rawHits: 11, humanScans: 9 },
    { qrCodeId: "qr-fb", rawHits: 5, humanScans: 4 },
    { qrCodeId: "qr-web", rawHits: 2, humanScans: 1 },
  ],
  byDevice: [
    { deviceType: "MOBILE", rawHits: 12, humanScans: 10 },
    { deviceType: "DESKTOP", rawHits: 6, humanScans: 4 },
  ],
  byHour: [
    { hour: 10, rawHits: 8, humanScans: 6 },
    { hour: 19, rawHits: 10, humanScans: 8 },
  ],
};

const previousSummary: AnalyticsSummary = {
  byDate: [{ date: "2026-10-27", rawHits: 9, humanScans: 7 }],
  byQrCode: [
    { qrCodeId: "qr-ig", rawHits: 5, humanScans: 4 },
    { qrCodeId: "qr-fb", rawHits: 3, humanScans: 2 },
    { qrCodeId: "qr-web", rawHits: 1, humanScans: 1 },
  ],
  byDevice: [],
  byHour: [],
};

const emptySummary: AnalyticsSummary = { byDate: [], byQrCode: [], byDevice: [], byHour: [] };

interface FakeDataset {
  stores: StoreMeta[];
  channels: ChannelMeta[];
  qrCodes: QrMeta[];
  current: AnalyticsSummary;
  previous: AnalyticsSummary;
}

function fakeRepository(datasets: Record<string, FakeDataset>) {
  const calls: Array<{ method: string; companyId: string; params?: SummarizeParams }> = [];
  const repository: AnalyticsRepository = {
    async metadata(companyId) {
      calls.push({ method: "metadata", companyId });
      const dataset = datasets[companyId];
      return {
        stores: dataset?.stores ?? [],
        channels: dataset?.channels ?? [],
        qrCodes: dataset?.qrCodes ?? [],
      };
    },
    async findStore(companyId, storeId) {
      calls.push({ method: "findStore", companyId });
      return datasets[companyId]?.stores.find((store) => store.id === storeId) ?? null;
    },
    async summarize(params) {
      calls.push({ method: "summarize", companyId: params.companyId, params });
      const dataset = datasets[params.companyId];
      if (!dataset) return emptySummary;

      const source =
        params.range.from === CURRENT.from
          ? dataset.current
          : params.range.from === PREVIOUS.from
            ? dataset.previous
            : emptySummary;
      const allowed = new Set(
        dataset.qrCodes
          .filter(
            (qr) =>
              (!params.channel || qr.channel === params.channel) &&
              (!params.storeId || qr.storeId === params.storeId),
          )
          .map((qr) => qr.id),
      );

      return { ...source, byQrCode: source.byQrCode.filter((row) => allowed.has(row.qrCodeId)) };
    },
  };

  return { repository, calls };
}

function makeContext(
  companyId = "company-a",
  permissions: readonly Permission[] = ["reports:read", "reports:export"],
): TenantContext {
  const company: Company = {
    id: companyId,
    clerkOrgId: "org-1",
    name: "DEMO Company",
    reportEmail: null,
    timezone: "Asia/Kolkata",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
  return {
    userId: "user-1",
    orgId: "org-1",
    orgRole: "org:admin",
    orgSlug: "demo",
    companyId,
    company,
    permissions,
  };
}

function makeDeps(repository: AnalyticsRepository): AnalyticsServiceDeps {
  return { analytics: repository, now: () => new Date("2026-11-08T10:00:00Z") };
}

const query = {
  range: "custom" as const,
  channel: "all" as const,
  from: CURRENT.from,
  to: CURRENT.to,
};

function dataset(): Record<string, FakeDataset> {
  return {
    "company-a": {
      stores,
      channels,
      qrCodes,
      current: currentSummary,
      previous: previousSummary,
    },
    "company-b": {
      stores: [],
      channels: [],
      qrCodes: [],
      current: emptySummary,
      previous: emptySummary,
    },
  };
}

describe("analytics service", () => {
  it("matches predictable seeded totals, series, split and comparison", async () => {
    const { repository } = fakeRepository(dataset());
    const result = await getOverview(makeContext(), query, makeDeps(repository));

    expect(result.period).toEqual({ ...CURRENT, timezone: "Asia/Kolkata" });
    expect(result.totals).toEqual({ rawHits: 18, humanScans: 14 });
    expect(result.topStore).toEqual({
      storeId: "store-alpha",
      storeName: "DEMO Alpha",
      humanScans: 13,
    });
    expect(result.topChannel).toEqual({ channel: "instagram", humanScans: 9 });
    expect(result.topChannelLabel).toBe("Instagram");
    expect(result.comparison.humanScanChangePct).toBe(100);
    expect(result.channelSplit).toHaveLength(4);
    expect(result.dailySeries).toHaveLength(7);
    expect(result.dailySeries[0]).toEqual({ date: "2026-11-01", rawHits: 6, humanScans: 5 });
    expect(result.dailySeries[6]).toEqual({ date: "2026-11-07", rawHits: 0, humanScans: 0 });
  });

  it("never mixes another tenant's data into a report", async () => {
    const { repository, calls } = fakeRepository(dataset());
    const result = await getOverview(makeContext("company-b"), query, makeDeps(repository));

    expect(result.totals).toEqual({ rawHits: 0, humanScans: 0 });
    expect(result.topStore).toBeNull();
    expect(calls.filter((call) => call.method === "summarize")).toHaveLength(2);
    expect(calls.every((call) => call.companyId === "company-b")).toBe(true);
  });

  it("enforces read and export permissions in the service layer", async () => {
    const { repository } = fakeRepository(dataset());
    await expect(
      getOverview(makeContext("company-a", []), query, makeDeps(repository)),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });
    await expect(
      exportAnalytics(
        makeContext("company-a", ["reports:read"]),
        { ...query, sort: "most" },
        makeDeps(repository),
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });
  });

  it("sorts and paginates the leaderboard without trusting a client cursor", async () => {
    const { repository } = fakeRepository(dataset());
    const deps = makeDeps(repository);
    const base = {
      ...query,
      search: undefined,
      limit: 1,
      cursor: undefined,
      sort: "most" as const,
    };

    const most = await listAnalyticsStores(makeContext(), { ...base, sort: "most" }, deps);
    expect(most.items[0].storeId).toBe("store-alpha");
    expect(most.nextCursor).toBe("store-beta");
    const next = await listAnalyticsStores(
      makeContext(),
      { ...base, cursor: most.nextCursor ?? undefined },
      deps,
    );
    expect(next.items.map((row) => row.storeId)).toEqual(["store-beta"]);
    expect(next.nextCursor).toBeNull();

    const directory = await getStoreDirectory(makeContext(), base, 2, deps);
    expect(directory).toMatchObject({ page: 2, pageCount: 2, total: 2, start: 1, maximum: 13 });
    expect(directory.items.map((row) => row.storeId)).toEqual(["store-beta"]);

    const least = await listAnalyticsStores(makeContext(), { ...base, sort: "least" }, deps);
    expect(least.items[0].storeId).toBe("store-beta");

    const fastest = await listAnalyticsStores(makeContext(), { ...base, sort: "fastest" }, deps);
    expect(fastest.items[0].storeId).toBe("store-alpha");
    expect(fastest.items[0].changePct).toBe(116.7);

    await expect(
      listAnalyticsStores(makeContext(), { ...base, cursor: "not-a-store" }, deps),
    ).rejects.toBeInstanceOf(AnalyticsServiceError);
  });

  it("returns store, channel and comparison details with tenant-safe 404s", async () => {
    const { repository } = fakeRepository(dataset());
    const deps = makeDeps(repository);

    const detail = await getStoreDetail(makeContext(), "store-alpha", query, deps);
    expect(detail.rank).toBe(1);
    expect(detail.totals).toEqual({ rawHits: 16, humanScans: 13 });
    expect(detail.byHour[0]).toEqual({ hour: 10, rawHits: 8, humanScans: 6 });
    expect(detail.channels.find((row) => row.channel === "facebook")?.humanScans).toBe(4);

    await expect(getStoreDetail(makeContext(), "other-store", query, deps)).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });

    const channel = await getChannelDetail(makeContext(), "instagram", query, deps);
    expect(channel.totals).toEqual({ rawHits: 11, humanScans: 9 });
    expect(channel.channelName).toBe("Instagram");
    expect(channel.bestStore?.storeId).toBe("store-alpha");

    const comparison = await compareStores(
      makeContext(),
      { ...query, left: "store-alpha", right: "store-beta" },
      deps,
    );
    expect(comparison.left.totals.humanScans).toBe(13);
    expect(comparison.right.totals.humanScans).toBe(1);
  });

  it("limits channel exports to the selected channel and uses its previous-period volume", async () => {
    const { repository } = fakeRepository(dataset());
    const exported = await exportAnalytics(
      makeContext(),
      { ...query, channel: "instagram", sort: "most" },
      makeDeps(repository),
    );

    expect(exported.body).toContain('"instagram","11","9","4","125"');
    expect(exported.body).not.toContain('"facebook"');
  });

  it("escapes CSV text and labels estimated human scans", async () => {
    const { repository } = fakeRepository(dataset());
    const exported = await exportAnalytics(
      makeContext(),
      { ...query, sort: "most", search: undefined },
      makeDeps(repository),
    );

    expect(exported.filename).toBe("storescan-report-2026-11-01-to-2026-11-08.csv");
    expect(exported.body).toContain('"Estimated human scans"');
    expect(exported.body).toContain('"DEMO Alpha"');
    expect(exported.body).toContain('"9"');
  });
});
