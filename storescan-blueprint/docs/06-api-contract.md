# API contract (proposed MVP v1)
All authenticated endpoints under `/api/v1`; request/response JSON; ISO 8601 UTC timestamps; pagination with cursor; Zod request validation; error `{error:{code,message,requestId}}`. Org derived from Clerk context; never accept `companyId` to bypass it.

| Method | Path | Permission | Summary |
|---|---|---|---|
| GET | /api/v1/me | authenticated | profile + active company + entitlements |
| GET | /api/v1/stores | reports:read | paged list, filters, sort |
| POST | /api/v1/stores | stores:write | create store + 4 default QRs transactionally |
| GET | /api/v1/stores/:id | reports:read | store and QR detail |
| PATCH | /api/v1/stores/:id | stores:write | rename/soft deactivate |
| GET | /api/v1/qr-codes | links:read | per-store links and state |
| PATCH | /api/v1/qr-codes/:id | links:write | validated destination/state; invalidate cache |
| GET | /api/v1/qr-codes/:id/download?format=svg | links:read | QR SVG/PNG (server vetted) |
| GET | /api/v1/analytics/overview | reports:read | date, channel filters, KPI, series |
| GET | /api/v1/analytics/stores | reports:read | leaderboard |
| GET | /api/v1/analytics/stores/:id | reports:read | details/time-of-day/device |
| GET | /api/v1/analytics/compare | reports:read | storeA, storeB, date-range |
| GET | /api/v1/analytics/channels/:channel | reports:read | channel-specific rankings |
| GET | /api/v1/reports/export | reports:export | server-scoped CSV; rate limits |
| GET | /api/v1/billing/plans | billing:read | available published plans |
| POST | /api/v1/billing/subscriptions | billing:manage | initiate Razorpay subscription server-side |
| GET | /api/v1/billing/subscription | billing:read | status, entitlements |
| POST | /api/v1/billing/cancel | billing:manage | provider cancellation workflow |
| POST | /api/webhooks/razorpay | signed webhook | raw body verification + idempotency |
| GET | /r/:slug | public | dynamic QR redirect |

## Example
`GET /api/v1/analytics/overview?range=30d&channel=ALL` returns `{period:{from,to,timezone}, totals:{rawHits,humanScans}, topStore, topChannel, comparison, dailySeries, channelSplit, topStores}`. Numbers must come from verified tenant-filtered queries, never UI fixtures.

## HTTP behavior
400 bad input, 401 unauthenticated, 403 unauthorized, 404 not found/other tenant, 409 conflict, 422 invalid destination, 429 throttled, 500 internal. Avoid leaking internal DB errors. Version breaking changes; use ETag/cache controls conservatively for private reports.
