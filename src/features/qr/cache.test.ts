import { afterEach, describe, expect, it, vi } from "vitest";
import { createRedis, parseQrCacheConfig } from "@/lib/redis/client";
import { QrCache } from "./cache";
import { handlePublicRedirect } from "./redirect";
import { redirectStatusResponse } from "./redirect-page";
import { generateQrSlug } from "./slug";
import type { RedirectIdentity, RedirectRecord, ScanEventInput } from "./types";

function fixture() {
  const qr: RedirectRecord = {
    id: "qr-a",
    slug: generateQrSlug(),
    companyId: "a",
    storeId: "store-a",
    channelId: "ch-a",
    status: "ACTIVE",
    destinationUrl: "https://example.org/shop",
    store: { isActive: true, deletedAt: null },
  };
  const values = new Map<string, { data: unknown; expires: number }>();
  const store = {
    get: vi.fn(async (key: string) => {
      const item = values.get(key);
      return item && item.expires > Date.now() ? item.data : null;
    }),
    set: vi.fn(async (key: string, value: RedirectIdentity, { ex }: { ex: number }) => {
      values.set(key, { data: value, expires: Date.now() + ex * 1000 });
    }),
    del: vi.fn(async (...keys: string[]) => {
      for (const key of keys) values.delete(key);
    }),
  };
  const entries = new QrCache(store, "test", 60);
  const full = vi.fn(async (slug: string) => (slug === qr.slug ? qr : null));
  const current = vi.fn(async (identity: RedirectIdentity) =>
    Object.entries(identity).every(([key, value]) => qr[key as keyof RedirectIdentity] === value)
      ? qr
      : null,
  );
  const record = vi.fn<(event: ScanEventInput) => Promise<void>>().mockResolvedValue(undefined);
  async function scan(slug = qr.slug, enabled = true) {
    const tasks: Array<() => Promise<void>> = [];
    const decision = await handlePublicRedirect(slug, new Headers(), {
      cache: enabled ? { entries, readCurrent: current } : undefined,
      qrCodes: { findForRedirect: full },
      scanSink: { recordScan: record },
      scheduler: (t) => tasks.push(t),
    });
    await Promise.all(tasks.map((t) => t()));
    return decision;
  }
  return { qr, store, entries, full, current, record, scan };
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("QR cache-aside", () => {
  it("caches only attribution, uses the live check on hits, and schedules one unique event per scan", async () => {
    const f = fixture();
    await f.scan();
    await f.scan();
    expect(f.full).toHaveBeenCalledTimes(1);
    expect(f.current).toHaveBeenCalledTimes(1);
    expect(f.store.set).toHaveBeenCalledWith(
      "storescan:test:v1:qr:" + f.qr.slug,
      { id: "qr-a", slug: f.qr.slug, companyId: "a", storeId: "store-a", channelId: "ch-a" },
      { ex: 60 },
    );
    expect(f.record).toHaveBeenCalledTimes(2);
    const ids = new Set(f.record.mock.calls.map(([event]) => event.ingestionKey));
    expect(ids.size).toBe(2);
    expect(f.record).toHaveBeenCalledWith(
      expect.objectContaining({ companyId: "a", channelId: "ch-a", qrCodeId: "qr-a" }),
    );
  });

  it("refreshes expired identities and never caches unknown, invalid or ineligible slugs", async () => {
    vi.useFakeTimers();
    const f = fixture();
    await f.scan("malformed");
    expect(f.store.get).not.toHaveBeenCalled();
    expect(f.full).not.toHaveBeenCalled();
    await f.scan(generateQrSlug());
    f.qr.status = "PAUSED";
    await f.scan();
    expect(f.store.set).not.toHaveBeenCalled();
    f.qr.status = "ACTIVE";
    await f.scan();
    vi.advanceTimersByTime(60_001);
    await f.scan();
    expect(f.store.set).toHaveBeenCalledTimes(2);
  });

  it("bypasses Redis when disabled", async () => {
    const f = fixture();
    await f.scan(f.qr.slug, false);
    expect(f.store.get).not.toHaveBeenCalled();
    expect(f.store.set).not.toHaveBeenCalled();
    expect(f.record).toHaveBeenCalledTimes(1);
  });

  it.each(["get", "set"] as const)(
    "continues through analytics if Redis %s throws",
    async (method) => {
      const f = fixture();
      f.store[method].mockRejectedValueOnce(new Error("redis failure"));
      expect((await f.scan()).kind).toBe("REDIRECT");
      expect(f.full).toHaveBeenCalledTimes(1);
      expect(f.record).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["shape", "slug", "tenant"])("falls back on invalid %s", async (problem) => {
    const f = fixture();
    await f.scan();
    const identity = f.store.set.mock.calls[0][1];
    f.store.get.mockResolvedValueOnce(
      problem === "shape"
        ? { foo: "bar" }
        : {
            ...identity,
            ...(problem === "slug" ? { slug: generateQrSlug() } : { companyId: "other" }),
          },
    );
    await f.scan();
    expect(f.full).toHaveBeenCalledTimes(2);
    expect(f.record).toHaveBeenLastCalledWith(expect.objectContaining({ companyId: "a" }));
  });

  it("uses current restrictions and destination even after failed invalidation or a late SET", async () => {
    const f = fixture();
    await f.scan();
    const previous = f.store.set.mock.calls[0][1];
    f.store.del.mockRejectedValueOnce(new Error("offline"));
    await f.entries.invalidate([f.qr.slug]);
    f.qr.status = "ARCHIVED";
    await f.entries.set(previous);
    expect(await f.scan()).toEqual({ kind: "INACTIVE", reason: "ARCHIVED" });
    f.qr.status = "PAUSED";
    expect(await f.scan()).toEqual({ kind: "INACTIVE", reason: "PAUSED" });
    f.qr.status = "ACTIVE";
    f.qr.store.isActive = false;
    expect(await f.scan()).toEqual({ kind: "INACTIVE", reason: "STORE_UNAVAILABLE" });
    f.qr.store.isActive = true;
    f.qr.store.deletedAt = new Date();
    expect((await f.scan()).kind).toBe("INACTIVE");
    f.qr.store.deletedAt = null;
    f.qr.destinationUrl = "javascript:invalid";
    expect((await f.scan()).kind).toBe("UNSAFE_DESTINATION");
    f.qr.destinationUrl = "https://example.org/changed";
    expect(await f.scan()).toMatchObject({ kind: "REDIRECT", destinationUrl: f.qr.destinationUrl });
    expect(f.record).toHaveBeenCalledTimes(2);
  });

  it("blocks a new scan when an in-flight fill lands after pause and invalidation", async () => {
    const f = fixture();
    const entered = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const write = f.store.set.getMockImplementation()!;
    f.store.set.mockImplementationOnce(async (...args) => {
      entered.resolve();
      await release.promise;
      return write(...args);
    });
    const inFlight = f.scan();
    await entered.promise;
    f.qr.status = "PAUSED";
    await f.entries.invalidate([f.qr.slug]);
    release.resolve();
    expect((await inFlight).kind).toBe("REDIRECT");
    expect(await f.scan()).toEqual({ kind: "INACTIVE", reason: "PAUSED" });
    expect(f.record).toHaveBeenCalledTimes(1);
  });

  it("propagates authoritative database errors for the route's 503 handling", async () => {
    const f = fixture();
    await f.scan();
    f.current.mockRejectedValueOnce(new Error("database unavailable"));
    await expect(f.scan()).rejects.toThrow("database unavailable");
    expect(redirectStatusResponse(f.qr.slug, { kind: "UNAVAILABLE" }).status).toBe(503);
    expect(f.record).toHaveBeenCalledTimes(1);
  });

  it("batches targeted deletes and rejects malformed keys", async () => {
    const f = fixture();
    await f.entries.invalidate(["bad", ...Array.from({ length: 205 }, generateQrSlug)]);
    expect(f.store.del.mock.calls.map((keys) => keys.length)).toEqual([100, 100, 5]);
  });
});

describe("optional server Redis client", () => {
  it("validates opt-in configuration separately from database settings", () => {
    expect(parseQrCacheConfig({ UPSTASH_REDIS_REST_URL: "invalid" })).toBeNull();
    expect(() => parseQrCacheConfig({ QR_CACHE_ENABLED: "true" })).toThrow();
    expect(() => parseQrCacheConfig({ QR_CACHE_ENABLED: "1" })).toThrow();
    const env = {
      QR_CACHE_ENABLED: "true",
      UPSTASH_REDIS_REST_URL: "https://example.org",
      UPSTASH_REDIS_REST_TOKEN: "test",
    };
    expect(parseQrCacheConfig(env)).toMatchObject({
      ttl: 60,
      timeout: 200,
      environment: "development",
    });
    expect(() => parseQrCacheConfig({ ...env, QR_CACHE_TTL_SECONDS: "0" })).toThrow();
    expect(() => parseQrCacheConfig({ ...env, QR_CACHE_TIMEOUT_MS: "-1" })).toThrow();
    expect(
      parseQrCacheConfig({ ...env, NODE_ENV: "production", VERCEL_ENV: "preview" })?.environment,
    ).toBe("preview");
  });

  it("aborts a stalled SDK fetch without retrying and falls back to PostgreSQL", async () => {
    const fetch = vi.fn(
      (_url, init: RequestInit) =>
        new Promise<Response>((_, reject) => {
          init.signal!.addEventListener("abort", () => reject(init.signal!.reason), { once: true });
        }),
    );
    vi.stubGlobal("fetch", fetch);
    const f = fixture();
    const redis = createRedis({
      url: "https://example.org",
      token: "unit-test",
      timeout: 10,
      ttl: 60,
      environment: "test",
    });
    const tasks: Array<() => Promise<void>> = [];
    const decision = await handlePublicRedirect(f.qr.slug, new Headers(), {
      qrCodes: { findForRedirect: f.full },
      cache: { entries: new QrCache(redis, "test", 60), readCurrent: f.current },
      scanSink: { recordScan: f.record },
      scheduler: (task) => tasks.push(task),
    });
    await Promise.all(tasks.map((t) => t()));
    expect(decision.kind).toBe("REDIRECT");
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(f.record).toHaveBeenCalledTimes(1);
  });
});
