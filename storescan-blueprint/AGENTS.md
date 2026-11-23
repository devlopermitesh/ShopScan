# Instructions for OpenCode — StoreScan

## Mission
Build a secure, reliable multi-tenant dynamic QR + analytics SaaS. Read `docs/00-project-overview.md`, `docs/01-user-lifecycle-and-routes.md`, `docs/17-source-schema-and-reconciliation.md`, `README.md`, `docs/01-product-requirements.md`, `docs/02-system-architecture.md`, `docs/04-auth-tenant-security.md`, `docs/05-qr-and-analytics.md`, `docs/08-web-ui-design.md`, and `docs/12-decisions-and-open-questions.md` before writing application code. Read relevant remaining docs for each module.

## Non-negotiable design constraints
- Single Next.js App Router + TypeScript app deployed to Vercel initially. Public site, tenant dashboard, shared REST API, billing endpoints; future React Native app uses the SAME API.
- Clerk user authentication + Clerk Organizations; exactly one app Company mapped 1:1 to one Clerk Organization; Company has many Stores. Resolve tenant on SERVER from validated Clerk session, never from client-supplied companyId.
- Prisma + Neon Postgres. Prisma 7+ is a candidate: verify official setup and adapter and config for installed version before generating code. Use pooled DATABASE_URL for runtime and DIRECT_URL for migrations; no hardcoded credentials.
- Four default QR codes per store: INSTAGRAM, FACEBOOK, GOOGLE_REVIEW, WEBSITE. Unique immutable slugs; destination URLs editable after validation; slug points to redirect under `qr` domain. API must distinguish activation from expiration and deleted stores.
- Redirect must NOT require Clerk, must be latency-conscious and resilient. Scan logging must not block successful redirect. Filter obvious bot/previews; analytics distinguish raw hits from estimated human scans.
- OPTIONAL Upstash Redis for short-link mapping/rate limiting. Avoid inventing guarantees of durable event logging from fire-and-forget handlers; use durable queue / delivery when necessary.
- Razorpay subscriptions: server creates, raw-body signature verification, durable event idempotency, reconciliation, retry handling, and explicit entitlements; never trust browser-only success.
- No Socket.IO server, Payload CMS, Railway payment server, unnecessary microservices, or cross-tenant queries in MVP. Add only if justified with an ADR.
- Privacy-by-design: data minimization, retention, notice, security and grievance flows. No IP addresses in analytics by default; optional privacy-reviewed ephemeral abuse protection only.
- Never use fake testimonials, fake deployed claims, fake integrations, invented privacy/security guarantees or invented sales traction on the public site.
- Do not delete, overwrite or migrate real data without explicit approval. Never commit secrets. Keep prototypes/mock values labeled DEMO.

## Development workflow
1. Inspect repo and docs. Summarize assumptions/gaps. Produce a phased checklist, do not build everything in one unreviewed change.
2. Design routes/domain/schema and describe migration plan before applying schema changes.
3. Implement vertical slices: auth/tenant -> store & QR -> redirect -> analytics -> UI -> billing -> mobile compatibility.
4. Write unit/integration/e2e tests, including tenant isolation, webhook replay, QR reliability and invalid URLs.
5. Before marking done: typecheck, lint, tests, build; provide actual commands/results. Never claim checks ran if they didn't.
6. Ask for real credentials only at secure configuration time; use environment placeholders while coding.

## Conventions
Use server components for data retrieval, route handlers for versioned API and webhooks, Zod or equivalent on boundaries, a service/data-access layer for business rules, explicit pagination, UTC timestamps with Asia/Kolkata display, accessible responsive UI. See `docs/13-engineering-standards.md`.

## Required response when starting
Report what exists, differences vs docs, implementation plan, first small concrete task, and risks. Start only phase 1 after assessing repo.

## User-confirmed behavior updates (Nov 23, 2026)
- Pilot 24 stores, 96 QR short links; 4 channels/store and immutable slug.
- Preserve exact mobile-to-web lifecycle from `docs/01-user-lifecycle-and-routes.md`, including persistent URL filters and empty states.
- New schema contracts and explicitly documented deviations are in `docs/17-source-schema-and-reconciliation.md`. Do not silently revert to earlier starter ScanEvent naming/dayUTC definition.
- Never conflate best-effort `after()` telemetry with exactly-once tracking; state reliability level in code/docs.
- Do not invent current service pricing/free-tier limits; verify for deployment.
