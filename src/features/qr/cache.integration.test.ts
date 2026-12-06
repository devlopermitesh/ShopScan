import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { getPrisma } from "@/lib/db/client";
import { prismaStoreRepository } from "@/features/stores/repository";
import * as cacheModule from "./cache";
import { handlePublicRedirect } from "./redirect";
import { prismaQrCodeRepository as repo, readCurrentRedirect } from "./repository";
import type { RedirectIdentity } from "./types";

it.skipIf(process.env.RUN_DB_TESTS !== "1")(
  "keeps live ownership and eligibility and invalidates committed mutations",
  async () => {
    const db = getPrisma();
    const company = await db.company.create({
      data: { clerkOrgId: "qr-cache-test-" + randomUUID(), name: "Cache integration" },
    });
    const companyId = company.id;
    const store = await db.store.create({ data: { companyId, name: "Test store" } });
    const channel = await db.channel.create({
      data: { companyId, name: "Test channel", key: "test" },
    });
    const data = new Map<string, RedirectIdentity>();
    const redis = {
      get: async (key: string) => data.get(key) ?? null,
      set: async (key: string, value: RedirectIdentity) => data.set(key, value),
      del: vi.fn(async (...keys: string[]) => {
        for (const key of keys) data.delete(key);
      }),
    };
    const cache = new cacheModule.QrCache(redis, "test", 60);
    const spy = vi.spyOn(cacheModule, "getQrCache").mockReturnValue(cache);
    try {
      const qr = await repo.create({
        companyId,
        storeId: store.id,
        channelId: channel.id,
        destinationUrl: "https://example.org/first",
      });
      const readCurrent = vi.fn(readCurrentRedirect);
      const findForRedirect = vi.fn(repo.findForRedirect);
      async function scan() {
        const tasks: Array<() => Promise<void>> = [];
        const result = await handlePublicRedirect(qr.slug, new Headers(), {
          cache: { entries: cache, readCurrent },
          qrCodes: { findForRedirect },
          scanSink: repo,
          scheduler: (task) => tasks.push(task),
        });
        await Promise.all(tasks.map((task) => task()));
        return result;
      }
      await scan();
      await scan();
      expect(findForRedirect).toHaveBeenCalledTimes(1);
      expect(readCurrent).toHaveBeenCalledTimes(1);
      const key = "storescan:test:v1:qr:" + qr.slug;
      const identity = data.get(key)!;
      expect(await readCurrentRedirect({ ...identity, companyId: "different-company" })).toBeNull();
      expect(await readCurrentRedirect({ ...identity, channelId: "different-channel" })).toBeNull();
      expect(await readCurrentRedirect({ ...identity, storeId: "different-store" })).toBeNull();
      expect(
        await repo.update({
          companyId: "different-company",
          qrCodeId: qr.id,
          data: { status: "PAUSED" },
        }),
      ).toBeNull();
      expect(redis.del).not.toHaveBeenCalled();

      await repo.update({
        companyId,
        qrCodeId: qr.id,
        data: { destinationUrl: "https://example.org/new" },
      });
      expect(data.has(key)).toBe(false);
      expect(await scan()).toMatchObject({ destinationUrl: "https://example.org/new" });
      redis.del.mockRejectedValueOnce(new Error("offline"));
      await repo.update({ companyId, qrCodeId: qr.id, data: { status: "PAUSED" } });
      expect(data.has(key)).toBe(true);
      expect(await scan()).toEqual({ kind: "INACTIVE", reason: "PAUSED" });
      await repo.update({ companyId, qrCodeId: qr.id, data: { status: "ACTIVE" } });
      expect(data.has(key)).toBe(false);
      expect((await scan()).kind).toBe("REDIRECT");
      await prismaStoreRepository.update({ companyId, storeId: store.id, isActive: false });
      expect(data.has(key)).toBe(false);
      // Simulate an in-flight pre-deactivation reader completing its SET after deletion.
      await cache.set(identity);
      expect(await scan()).toEqual({ kind: "INACTIVE", reason: "STORE_UNAVAILABLE" });
      await prismaStoreRepository.update({ companyId, storeId: store.id, isActive: true });
      expect(data.has(key)).toBe(false);
      expect((await scan()).kind).toBe("REDIRECT");
      await repo.update({ companyId, qrCodeId: qr.id, data: { status: "ARCHIVED" } });
      expect(data.has(key)).toBe(false);
      expect(await scan()).toEqual({ kind: "INACTIVE", reason: "ARCHIVED" });
      expect(
        await db.scan.count({ where: { companyId, qrCodeId: qr.id, channelId: channel.id } }),
      ).toBe(5);
      const totals = await db.scanDaily.aggregate({
        where: { companyId },
        _sum: { rawHits: true },
      });
      expect(totals._sum.rawHits).toBe(5);
    } finally {
      spy.mockRestore();
      await db.scanDaily.deleteMany({ where: { companyId } });
      await db.scan.deleteMany({ where: { companyId } });
      await db.qRCode.deleteMany({ where: { companyId } });
      await db.channel.deleteMany({ where: { companyId } });
      await db.store.deleteMany({ where: { companyId } });
      await db.company.delete({ where: { id: companyId } });
    }
  },
);
