# Dynamic QR and scan measurement
## URL strategy
Use a domain you own long-term e.g. `qr.yourdomain.in/r/<slug>`; DNS and TLS must work before printing. Do NOT hardcode `qr.storescan.in` as an owned registered domain until verified. QR PNG/SVG generated from stable full URL; stored image is unnecessary initially. Short slugs are unique, random enough to resist enumeration; custom slugs optional later.

## Redirect behavior
1. GET `/r/[slug]` is public, no Clerk and no dashboard middleware barrier.
2. Fetch slug mapping from Redis (if configured); fall back to DB on cache miss. Validate record state and approved destination. Return branded expired/inactive page or status where appropriate.
3. Respond 302 (temporary, especially because destinations can change) with safe destination, `Cache-Control: no-store` or deliberately short TTL; NEVER use permanent 301 for editable QR links.
4. Record hit in a bounded asynchronous path. `after()` is useful but **does not guarantee** durable persistence, particularly on function termination. For billing-grade accuracy use a durable queue/event inbox; retry and dedupe. Do not make scan redirect wait for slow analytics writes.
5. Cache invalidation: link edit DB transaction first, invalidate/update Redis; avoid stale cache, use short TTL/version field; tests cover old URL no longer used.

## What counts as a scan?
One HTTP hit is not necessarily one human scan. Browsers, messenger previews, bots, repeated reloads may hit same URL. Track `rawHits`, `filteredHumanScans` and optional `uniqueEstimates` separately, with clearly documented method and limitations. No accurate person identity can be inferred from a QR visit alone. Don't claim link click proves Instagram follow or review.

## Abuse and privacy
Rate-limit abusive slug requests carefully (don't accidentally block busy stores). Use ephemeral identifiers only if essential and privacy-reviewed. Default event stores timestamp, QR id, user-agent derived device category (not full string), bot classification, optional country/city only when legitimately and transparently collected. Honor retention window (proposed 90 days raw / 24 months aggregate, pending business/legal review).

## Reporting
Overview totals, daily series, previous comparable window delta, by channel, best/lowest stores, 24-hour histogram, device split. Use aggregation jobs when raw queries become slow. Ensure date range filter remains stable between web screens via URL query params; mobile persists selection in app state.
