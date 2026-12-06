import "server-only";
import { z } from "zod";
import { createRedis, parseQrCacheConfig } from "@/lib/redis/client";
import { observe, timed } from "./metrics";
import { isQrSlug } from "./slug";
import type { RedirectIdentity } from "./types";

const id = z.string().min(1).max(128);
const payload = z.strictObject({
  id,
  companyId: id,
  storeId: id,
  channelId: id,
  slug: z.string().refine(isQrSlug),
});

interface CacheStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: RedirectIdentity, options: { ex: number }): Promise<unknown>;
  del(...keys: string[]): Promise<unknown>;
}

export class QrCache {
  constructor(
    private readonly store: CacheStore,
    private readonly environment: string,
    private readonly ttl: number,
  ) {}

  private key(slug: string) {
    return `storescan:${this.environment}:v1:qr:${slug}`;
  }

  // undefined means the cache is unavailable: skip the subsequent SET on this request.
  async get(slug: string): Promise<RedirectIdentity | null | undefined> {
    if (!isQrSlug(slug)) return undefined;
    try {
      const raw = await timed("qr.redis.lookup.duration", () => this.store.get(this.key(slug)));
      if (raw === null) return null;
      const parsed = payload.safeParse(raw);
      if (parsed.success && parsed.data.slug === slug) return parsed.data;
      observe("qr.cache.error");
      return null;
    } catch {
      observe("qr.cache.error");
      return undefined;
    }
  }

  async set({ id, slug, companyId, storeId, channelId }: RedirectIdentity) {
    if (!isQrSlug(slug)) return;
    try {
      await this.store.set(
        this.key(slug),
        { id, slug, companyId, storeId, channelId },
        { ex: this.ttl },
      );
    } catch {
      observe("qr.cache.error");
    }
  }

  async invalidate(slugs: string[]) {
    const keys = slugs.filter(isQrSlug).map((slug) => this.key(slug));
    for (let offset = 0; offset < keys.length; offset += 100) {
      try {
        await this.store.del(...keys.slice(offset, offset + 100));
        observe("qr.cache.invalidated");
      } catch {
        observe("qr.cache.invalidation_failed");
      }
    }
  }
}

let instance: QrCache | null | undefined;
export function getQrCache() {
  if (instance !== undefined) return instance;
  try {
    const config = parseQrCacheConfig(process.env);
    instance = config ? new QrCache(createRedis(config), config.environment, config.ttl) : null;
  } catch {
    // Never log SDK/Zod errors: they may contain credentials.
    console.warn("qr.cache.error", { operation: "configure" });
    instance = null;
  }
  return instance;
}
