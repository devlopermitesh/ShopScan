import "server-only";
import { Redis } from "@upstash/redis";
import { z } from "zod";
import { cleanEnvValue, type EnvInput } from "@/lib/config/env";

const enabledConfig = z.object({
  url: z.url({ protocol: /^https$/ }),
  token: z.string().min(1),
  ttl: z.coerce.number().int().min(1).max(86400),
  timeout: z.coerce.number().int().min(1).max(5000),
  environment: z.string().regex(/^[a-z0-9_-]{1,64}$/),
});

export function parseQrCacheConfig(env: EnvInput) {
  const flag = z.enum(["true", "false"]).parse(cleanEnvValue(env.QR_CACHE_ENABLED) ?? "false");
  if (flag === "false") return null;
  return enabledConfig.parse({
    url: cleanEnvValue(env.UPSTASH_REDIS_REST_URL),
    token: cleanEnvValue(env.UPSTASH_REDIS_REST_TOKEN),
    ttl: cleanEnvValue(env.QR_CACHE_TTL_SECONDS) ?? 60,
    timeout: cleanEnvValue(env.QR_CACHE_TIMEOUT_MS) ?? 200,
    environment: env.VERCEL_ENV || env.NODE_ENV || "development",
  });
}

export function createRedis(config: z.infer<typeof enabledConfig>) {
  return new Redis({
    url: config.url,
    token: config.token,
    signal: () => AbortSignal.timeout(config.timeout),
    retry: false,
    enableAutoPipelining: false,
    enableTelemetry: false,
    cache: "no-store",
  });
}
