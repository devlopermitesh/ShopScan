# System architecture
```text
Public browser -> Vercel Next.js App Router -> public pages
Company browser -> Clerk -> Vercel Next.js dashboard/API -> domain services -> Prisma -> Neon PostgreSQL
Future React Native -> Clerk session token -> /api/v1 -> same services -> Neon
Printed QR -> qr.example.com/r/{slug} -> lookup cache (optional Upstash Redis) / DB fallback -> 302/307 -> approved destination
                                           -> best-effort non-blocking telemetry; use durable ingestion to guarantee counts
Razorpay -> POST /api/webhooks/razorpay -> verify raw-body HMAC -> event inbox (unique id) -> subscription/entitlement update
Optional: Vercel Cron / Railway worker for durable asynchronous aggregation, reporting, reconciliations
```

## Boundaries
Next.js App Router application combines public marketing site, signed-in dashboard, API and billing webhook. Reuse service functions server-side; don't fetch local API from Server Components. APIs under `/api/v1` for future mobile. Clerk is identity and org-membership source; Company table holds product metadata. Postgres is source of truth for store, QR, scans, plans, payments. Redis is cache, not system of record. External payments are asynchronous.

## Request lifecycles
- Store create: validate auth+permission -> orgId -> Company -> Store and 4 QR records in single transaction -> warm slug cache -> return links.
- Scan redirect: look up immutable slug -> inspect state/URL -> issue redirect even if telemetry sink fails -> enqueue measurement with bounded effort; avoid persisting sensitive raw user agent/IP by default.
- Dashboards: validate time range, channel filter and org permissions -> resolve Company.id -> query tenant-scoped daily aggregates -> return results + comparison interval.
- Payment: authenticated tenant owner creates subscription server-side; Razorpay webhook confirms status; nightly reconciliation for missed events; server-side entitlements apply.

## Nonfunctional targets (initial engineering goals, not guarantees)
Redirect p95 within 300 ms in primary region after warm cache; 99.9% availability goal subject to hosting; API p95 < 800 ms for ordinary cached analytics; safe failure behavior and dashboards may lag analytics by minutes. Measure before promising numbers.

## Deployment decisions
Use Vercel for web/API; Vercel Hobby limitations and commercial use terms must be checked before business rollout. Neon compute autosuspend and connection exhaustion require testing; a dedicated redirect deployment/queue can be extracted when scan volume merits it. Do not rely on server process memory for redirect mappings.
