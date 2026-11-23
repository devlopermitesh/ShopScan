# Phased roadmap & definition of done
## Phase 0 — Foundation
Repo scaffolding Next.js/TS, formatting, Clerk config, Prisma/Neon development branch, Vercel preview, baseline tests, feature flags and env validation. **Done:** protected route + health endpoint + CI passes.
## Phase 1 — Tenant/company/store
Clerk Org mapping, Company and Store models, create organization and first store, permissions, cross-tenant tests. **Done:** two test orgs cannot see each other's stores.
## Phase 2 — Dynamic QR
Generate four per store; downloads; edit destination; safe slugs and redirect; optional Redis; bot handling; observability. **Done:** published QR resolves before and after edit, unsafe URLs rejected, telemetry outage doesn't break redirect.
## Phase 3 — Analytics
Event ingestion + daily summaries, Overview filters, leaderboard, store/channel view, comparison, exports. **Done:** seeded predictable data matches charts; time boundary tests pass.
## Phase 4 — Public pages and UX
Landing, pricing, about, contact, legal templates (reviewed), sign-in and onboarding, responsive dashboard. **Done:** accessibility basics, mobile navigation, loading/empty/errors, no fabricated customer claims.
## Phase 5 — Billing
Razorpay TEST recurring flow, webhook signatures/idempotency, entitlement gates, failed payment/grace policy, reconciliation. **Done:** test events in different order/replayed, zero double activation; no QR destruction on lapse.
## Phase 6 — Mobile
React Native shared API and Clerk token validation, no separate socket server. **Done:** same org and store numbers as web, no leaking tokens.

## Test matrix
- Unit: slug, URL validator, channel defaults, ranges/comparison math, plan gates.
- Integration: Prisma tenant scopes, transactions, unique constraints, cache invalidation, webhook replay/out-of-order, aggregation idempotency.
- End-to-end: onboarding -> store create -> QR -> edit -> analytics -> export -> billing; keyboard nav; mobile viewport.
- Performance: cold-cache redirect, load test, async ingestion lag, 24 stores/96 QRs and higher volume; free-tier throttling.
- Security: SSRF/DNS rebinding, open redirects, org switch, IDOR, CSV injection, webhook forged signatures, rate limit abuse.

## Exit gates before production
Real domain/DNS, legal docs reviewed, Stripe/Razorpay test-vs-live isolation, verified email, monitoring/alerts, backups + restore, privacy retention decisions, migration rollback, incident owner, billing refunds tested.
