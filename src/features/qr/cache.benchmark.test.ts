import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { getPrisma } from "@/lib/db/client";
import { createRedis, parseQrCacheConfig } from "@/lib/redis/client";
import { QrCache } from "./cache";
import { handlePublicRedirect } from "./redirect";
import { prismaQrCodeRepository as repo, readCurrentRedirect } from "./repository";
import { isQrSlug } from "./slug";

// Explicit opt-in. The configured PostgreSQL database receives only reads.
// Synthetic scans end in a counting sink. DB integration tests cover real writes.
it.skipIf(process.env.RUN_QR_CACHE_BENCHMARK !== "1")(
  "compares database, cold, warm, and timeout redirect decisions",
  async () => {
    const config = parseQrCacheConfig({ ...process.env, QR_CACHE_ENABLED: "true" })!;
    const redis = createRedis(config);
    const control = createRedis({ ...config, timeout: 5000 });
    const namespace = "benchmark-" + randomUUID();
    const cache = new QrCache(redis, namespace, config.ttl);
    const rows = await getPrisma().qRCode.findMany({
      where: { status: "ACTIVE", store: { isActive: true, deletedAt: null } },
      select: { slug: true },
      take: 100,
    });
    const slug = rows.find((row) => isQrSlug(row.slug))?.slug;
    if (!slug) throw new Error("A configured active QR with a valid slug is required");
    const key = `storescan:${namespace}:v1:qr:${slug}`;
    // Reuse the SDK and abort behavior; inject a stalled transport only for the outage URL.
    const originalFetch = globalThis.fetch;
    vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) !== "https://timeout.invalid") return originalFetch(input, init);
      return new Promise<Response>((_, reject) =>
        init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason), { once: true }),
      );
    });
    const outageCache = new QrCache(
      createRedis({ ...config, url: "https://timeout.invalid", token: "benchmark" }),
      namespace,
      config.ttl,
    );
    try {
      // Warm PostgreSQL and SDK transport outside timing, and verify real Redis TTL expiry.
      const first = await repo.findForRedirect(slug);
      expect(first).toBeTruthy();
      const short = new QrCache(control, namespace, 1);
      await control.ping();
      await short.set(first!);
      expect(await control.ttl(key)).toBeGreaterThanOrEqual(0);
      await new Promise((resolve) => setTimeout(resolve, 1200));
      expect(await control.get(key)).toBeNull();
      for (const mode of ["disabled", "cold", "warm", "outage"] as const) {
        const full = vi.fn(repo.findForRedirect);
        const current = vi.fn(readCurrentRedirect);
        const record = vi.fn(async () => {});
        const samples: number[] = [];
        if (mode === "warm") await new QrCache(control, namespace, config.ttl).set(first!);
        for (let i = 0; i < 16; i++) {
          if (mode === "cold") await control.del(key);
          const tasks: Array<() => Promise<void>> = [];
          const start = performance.now();
          const decision = await handlePublicRedirect(slug, new Headers(), {
            qrCodes: { findForRedirect: full },
            cache:
              mode === "disabled"
                ? undefined
                : { entries: mode === "outage" ? outageCache : cache, readCurrent: current },
            scanSink: { recordScan: record },
            scheduler: (task) => tasks.push(task),
          });
          samples.push(performance.now() - start);
          await Promise.all(tasks.map((task) => task()));
          expect(decision.kind).toBe("REDIRECT");
        }
        samples.sort((a, b) => a - b);
        console.info("QR benchmark", mode, {
          samples: samples.length,
          p50Ms: Math.round(samples[7]),
          p95Ms: Math.round(samples[15]),
          full: full.mock.calls.length,
          verifiedHits: current.mock.calls.length,
          scheduled: record.mock.calls.length,
        });
        expect(record).toHaveBeenCalledTimes(16);
      }
    } finally {
      vi.unstubAllGlobals();
      await control.del(key);
    }
  },
  120000,
);
