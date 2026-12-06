# StoreScan QR redirect cache

The optional Upstash cache is ready for a staging canary. The default is disabled. Neon is authoritative for every redirect decision. No schema migration is required.

## What a scan does

1. Check the public slug format before reading Redis.
2. When enabled, GET `storescan:{environment}:v1:qr:{slug}`. The strict payload contains only the QR ID, slug, company ID, store ID and channel ID. Each entry has an expiry.
3. On a hit, one parameterized PostgreSQL query matches **all five identifiers**, joins the owning store, and reads the current destination, QR status, store activation and deletion state. A mismatched identity triggers the regular slug lookup. This avoids the full repository lookup and makes even a syntactically valid wrong-tenant cache entry unusable.
4. On a miss, perform the normal Prisma lookup. Only an eligible QR with a validated destination populates Redis. A Redis read error takes the database path and skips SET for that request. A SET error leaves the redirect usable. A database error retains the existing 503 response.
5. Apply the same status and URL checks on both paths. Successful requests schedule the original PostgreSQL scan and daily-rollup transaction using Next.js `after()`, then return 302 with `Cache-Control: no-store`. Recording remains best-effort. The existing bot classification and per-request ingestion key apply on every hit.

## Invalidation and consistency

| Application mutation                                   | Behavior                                                                                                                                     |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| QR destination or status update                        | After the successful write, delete the returned slug key. This covers pause, activation and archive.                                         |
| Store activation or deactivation                       | After the successful write, enumerate slugs in that company and store and delete in batches of up to 100.                                    |
| Channel rename, archive, restore or default URL change | Printed QRs use their own destination. Channel metadata is absent from the cache and these mutations do not affect redirect eligibility.     |
| Company billing or permission change                   | The existing public redirect has no subscription or Clerk check. Workspace and billing enforcement continue through their existing services. |

Slugs are immutable. There is no application mutation for QR hard deletion or store soft deletion today. The live database query also covers removed rows and soft-deleted stores. A new mutation affecting redirect eligibility must update the live query and shared validator.

A failed eviction or an in-flight fill finishing after eviction may leave an identity until TTL expiry. The lookup reads mutable state from the primary database on every hit. A scan whose eligibility read starts after a committed pause observes the pause. A scan that already read an active QR can finish its redirect, as in the original path. PostgreSQL errors fail closed. The hit query assumes a primary connection or an endpoint offering the same read-after-write guarantee.

## Configuration and operations

| Server variable            | Default | Use                                                                                                                            |
| -------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `QR_CACHE_ENABLED`         | `false` | Explicitly set `true` for a canary.                                                                                            |
| `QR_CACHE_TTL_SECONDS`     | `60`    | Lifetime of an identity in seconds, range 1–86400.                                                                             |
| `QR_CACHE_TIMEOUT_MS`      | `200`   | Deadline per Redis request in milliseconds, range 1–5000. A millisecond value should be tuned with cold and warm measurements. |
| `UPSTASH_REDIS_REST_URL`   | unset   | HTTPS REST endpoint. Required when enabled.                                                                                    |
| `UPSTASH_REDIS_REST_TOKEN` | unset   | Server-only token permitting GET, SET with expiry and DEL. Required when enabled.                                              |

Use different Redis databases or credentials for development, staging and production. The key namespace uses `VERCEL_ENV`, then `NODE_ENV`, with `development` as fallback. Self-hosted staging and production builds can both have `NODE_ENV=production`; use separate Redis databases in that case. A client is initialized lazily once per server process. Commands use a fresh timeout signal, zero retries and no Next.js fetch caching. Invalid cache configuration emits a sanitized warning and disables caching in that process.

The application emits bounded per-process `qr.metrics` summaries on traffic, at most once per minute after the first observation. They contain counts and, for timings, total and maximum milliseconds. Monitor `qr.cache.hit`, `qr.cache.miss`, `qr.cache.error`, `qr.cache.invalidated`, `qr.cache.invalidation_failed`, `qr.redis.lookup.duration`, `qr.db.lookup.duration`, `qr.db.eligibility.duration` and `qr.redirect.duration`. Invalidated counts successful DEL batches. Hit ratio is hits divided by hits plus misses for enabled lookups. Redis failure fallbacks are included in misses. Short-lived processes may stop before the next summary. These counters are operational signals; scan reporting comes from PostgreSQL.

## Verification on 6 December 2026

The baseline passed 55 focused tests and skipped three opt-in database tests. The final regression run passed 184 tests against a fresh, isolated PostgreSQL 18 database. Three opt-in tests were skipped in that run: two real Razorpay provider tests and the live benchmark. The benchmark passed separately. Type checking, ESLint and the production Turbopack build passed. A literal-value check of 27 built browser JavaScript files found zero occurrences of the configured Upstash URL or token.

**Live read-only benchmark.** One eligible QR, 16 sequential decisions per mode, from the development machine to the configured Neon and Upstash instances. PostgreSQL and transport were warmed before timing. Cold-cache keys were evicted before each sample. A separate control client had a longer timeout for fixture operations. The application path used 200 ms. Outage samples used the real SDK deadline with a deliberately stalled transport. The timer covers redirect resolution and analytics scheduling. It excludes HTTP transport to StoreScan and the deferred scan write.

| Mode          | Median |    p95 | Full slug lookups | Live identity checks | Hit ratio | Scan callbacks |
| ------------- | -----: | -----: | ----------------: | -------------------: | --------: | -------------: |
| Disabled      | 515 ms | 639 ms |                16 |                    0 |         — |             16 |
| Cold          | 708 ms | 772 ms |                16 |                    0 |      0/16 |             16 |
| Warm          | 355 ms | 411 ms |                 0 |                   16 |     16/16 |             16 |
| Redis timeout | 721 ms | 810 ms |                16 |                    0 |      0/16 |             16 |

Lookup counts represent repository calls. A Prisma lookup with a relation can execute multiple SQL statements. This benchmark used a counting analytics sink to avoid writing synthetic customer events into the configured Neon database. The opt-in test also verified actual Redis key expiration.

**Production-build HTTP smoke.** A localhost production build used the isolated database and temporary Redis test keys. Five repeated requests in each of disabled, enabled and unavailable modes returned 302 with the expected location and `no-store`. Each run produced 15 distinct committed scan rows and 15 rollup hits. At 200 ms, the enabled cold-start process served the scans through fallback and no entry was present at inspection. At a 2000 ms enabled-mode timeout, Redis auto-population was verified, and an immediately paused QR with a populated key returned 410. The longer timeout is a diagnostic result, not a recommended production default.

## Manual verification and rollback

1. Configure staging with a development Neon branch and staging Upstash credentials in the environment. Restart the app with the cache disabled. Use an active, disposable QR.
2. Request the same `/r/{slug}` twice using GET, without following redirects. Check the 302, Location and `Cache-Control: no-store` headers, and wait for two distinct scan rows.
3. Enable the flag and restart. Repeat against the same QR. Inspect only its versioned Redis key and TTL. Confirm that the second request uses a verified cache hit and that both scans were recorded. Edit the destination, pause the QR, and deactivate its store; verify the new Location or 410 as applicable. Restore the fixture state.
4. In staging, with an unavailable Redis endpoint, verify a bounded fallback, a 302 for the active QR and another recorded scan. Use the production deployment region to measure hit ratio, median and p95 with representative traffic before wider rollout.
5. **Rollback:** set `QR_CACHE_ENABLED=false` and restart or redeploy the affected processes. Reads and mutations bypass Redis. Previously written keys expire automatically.

The benchmark can be repeated with the following command using a test Neon branch and test Redis credentials. It reads PostgreSQL, writes its own short-lived Redis keys, and deletes those keys at completion.

```sh
RUN_QR_CACHE_BENCHMARK=1 QR_CACHE_TIMEOUT_MS=200 node --env-file=.env node_modules/vitest/vitest.mjs run src/features/qr/cache.benchmark.test.ts --disableConsoleIntercept
```

**Next phase.** Compare this canary with a single optimized PostgreSQL join on the uncached path. Use the measured hit ratio and end-to-end p95 to determine which option to enable for production.
