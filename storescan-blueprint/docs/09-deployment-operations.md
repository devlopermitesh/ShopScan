# Deployment, operations and costs
## Environments
local -> preview (Vercel preview + isolated Neon branch) -> staging (separate Clerk/Razorpay TEST keys and DB) -> production (own keys/domains/DB). Never point preview to production DB. Railway only if a persistent job worker/durable ingestion process becomes necessary. Cloudinary is NOT needed for generated QR images unless later storing marketing assets.

## Vercel
One Next.js App Router project. Map public app at `app.yourdomain.in`, landing `www.yourdomain.in` (same project or separate routes), QR at `qr.yourdomain.in` routed to `/r/:slug`. Configure dedicated webhook route exemption from Clerk protection, enforce signatures. Test redirect behavior and cold starts in selected region. Check current Vercel plan commercial restrictions and usage, do not promise always-free business deployment.

## Database
Neon Postgres serverless. Use runtime pooled connection, CLI/migrations direct connection; Prisma 7 adapter and config as installed; avoid uncontrolled connection pools. Migration command must be reviewed and target staging before prod. Backup/PITR capability depends on plan; confirm and regularly test restores. Monitor compute consumption, DB size, connections and queries.

## Redis
Upstash optional for slug cache, cached redirects and rate limiting; TTL and explicit invalidation. Cache must not override authoritative pause/edit state indefinitely. No secrets in frontend.

## CI/CD checks
`npm ci`, formatting, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, Playwright e2e on staging, Prisma migration verification. Enable branch protection and environment-scoped secrets. Production rollout with rollback plan.

## Operations runbooks
- QR redirect outage: resolve DNS/TLS -> Vercel deployment -> Redis -> Neon -> test live redirect, alert customer; prefer redirect availability over analytics.
- Webhook stuck: verify signature secret and event inbox; safely replay/reconcile by event ID; never manually grant paid entitlements without audit.
- Analytics inconsistent: inspect rawHits vs filtered scans and aggregation lag, replay idempotently.
- Tenant leak: disable endpoint/token, preserve logs, investigate scope, notify per legal obligations.

## Monitoring
Alert on p95 redirect latency, 5xx, broken destination URLs, queue backlog, webhook processing failures, DB connections, usage limits and spend. Track request IDs; redact PII/secrets from logs.

## Expected costs
No fixed estimate is guaranteed: monitor Neon CU-hours, Vercel invocations/CPU, Upstash commands, storage, domain, mail and payment transaction fees. A demo may be low cost but production business QR traffic cannot rely on free tiers indefinitely.
