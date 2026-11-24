# StoreScan

Multi-tenant QR-code and scan analytics SaaS for Indian multi-store retailers. This repository currently contains the **Phase 0 foundation, Phase 1 tenant slice, Phase 2 dynamic QR slice, Phase 3 analytics, Phase 4 public pages/UX, and Phase 5 signed Clerk webhooks** described in `storescan-blueprint/`; it is not a launched product.

The blueprint is the specification. Read `storescan-blueprint/AGENTS.md` and the docs referenced there before changing application code.

## Current status

- Next.js 16 App Router + TypeScript, Tailwind v4, strict ESLint/Prettier, Vitest.
- Zod-validated environment configuration with a non-secret `/api/health` endpoint.
- Clerk skeleton: conditional `ClerkProvider`, `proxy.ts` (Next 16), sign-in/sign-up/org-selection routes, and a server-side tenant gate. Real TEST values are configured locally in git-ignored `.env`; without keys the app falls back to clearly labelled **DEMO mode**.
- Prisma 7 client and a **reconciled design baseline** schema. Initial migration `20261123110955_init` was generated and applied to the configured development Neon branch. Runtime uses `DATABASE_URL`; migrations use `DIRECT_URL`.
- Public home page and dashboard navigation skeletons using the documented orange/stone tokens. No fabricated customers, metrics or testimonials.
- **Phase 1:** server-side Clerk org → Company resolution (`src/features/companies`), an explicit permission matrix (`src/features/auth/permissions.ts`), tenant-scoped store repository/service/API (`src/features/stores`, `/api/v1/me`, `/api/v1/stores`), and unit + database integration tests for cross-tenant isolation.
- **Phase 2:** atomic Store + four QR rows, opaque immutable slugs, validated/editable destinations, SVG/PNG downloads, tenant-scoped QR APIs and Links UI, plus a public `/r/[slug]` 302 redirect with non-blocking best-effort scan telemetry. Default destinations are labelled **DEMO**. No own QR domain, Redis cache or durable queue is configured.
- **Phase 3:** tenant-scoped analytics services and REST endpoints for Overview, Stores leaderboard/detail/compare, Channel view and CSV export. Reports read `ScanDaily` (Asia/Kolkata business dates) and use raw `Scan` only for the IST hour histogram; `rawHits` includes bots while `humanScans` is an estimate after bot filtering. Date/channel filters persist in `/app/*` URLs, with empty/error/loading states and labelled DEMO fixtures.
- **Phase 4:** sticky public header/footer, rewritten home page, `/features`, `/pricing`, `/about`, `/contact`, a custom 404, and explicit draft templates for `/privacy`, `/terms` and `/refunds`. Pricing states that plans and limits are unpublished; legal pages are labelled draft templates; contact details come only from environment configuration or display `[NOT CONFIGURED]`.
- **Phase 5:** signed Clerk webhook endpoint at `/api/webhooks/clerk`. It verifies Svix signatures through `@clerk/nextjs/webhooks`, stores a redacted event inbox row keyed by a stable SHA-256 fingerprint of the signed event, mirrors Clerk organizations to `Company`, and acknowledges resends even when Clerk supplies a new `svix-id`. The current development QR base from `.env` is the Vercel HTTPS URL `https://shopscan-beta.vercel.app/r`; Clerk webhooks are tunnelled through `https://day-budget-enemies-electron.trycloudflare.com`.

## Local setup

```powershell
npm install
Copy-Item .env.example .env         # then fill real values ONLY for the environment you control
npm run db:generate                 # generates src/generated/prisma (no DB needed)
npm run dev
```

`GET /api/health` reports boolean configuration flags only. Never expose `.env`, `.env.local` or real keys. `.env.local` is also git-ignored if you prefer it for local overrides.

With no Clerk keys, sign-in controls are disabled and a DEMO banner is shown. With valid TEST keys, Clerk handles sign-in/sign-up and the tenant gate requires an active organization.

Prisma Client is generated into the git-ignored `src/generated/prisma` directory. `npm install` (`postinstall`) and `npm run build` (`prebuild`) regenerate it automatically; run `npm run db:generate` manually in a fresh checkout before `npm run typecheck` if needed.

This development environment uses the stable Vercel URL from `.env` for app and QR links: `NEXT_PUBLIC_APP_URL=https://shopscan-beta.vercel.app` and `NEXT_PUBLIC_QR_BASE_URL=https://shopscan-beta.vercel.app/r`. Generated short URLs therefore use `https://shopscan-beta.vercel.app/r/<slug>`; the localhost fallback applies only when the variable is absent or placeholder-like. Clerk webhook deliveries use a cloudflared tunnel to the local dev server, not the Vercel URL.

## Scripts

| Command                     | Purpose                                                                     |
| --------------------------- | --------------------------------------------------------------------------- |
| `npm run dev`               | Development server                                                          |
| `npm run build`             | Production build (runs `prisma generate` via `prebuild`)                    |
| `npm run typecheck`         | TypeScript strict check                                                     |
| `npm run lint`              | ESLint                                                                      |
| `npm run format:check`      | Prettier check                                                              |
| `npm test`                  | Vitest unit tests                                                           |
| `npm run db:generate`       | Generate Prisma Client (no DB connection needed)                            |
| `npm run db:migrate:dev`    | Create/apply a migration against the **DIRECT_URL** development branch only |
| `npm run db:migrate:deploy` | Deploy reviewed migrations (never run against production without approval)  |
| `npm run db:seed:demo`      | Insert deterministic DEMO analytics fixtures (requires `ALLOW_DEMO_SEED=1`) |
| `npm run commitlint`        | Validate a commit message with Conventional Commits rules                   |

### DEMO analytics seed

`npm run db:seed:demo` creates one clearly labelled DEMO company, three stores and four QR codes per store, then fills the trailing 30 Asia/Kolkata business days with deterministic `ScanDaily` values and a small current-day raw `Scan` set for the hour histogram. It refuses to run unless `ALLOW_DEMO_SEED=1` is set. Rerunning removes only rows belonging to `demo-seed-org-do-not-use`; it never touches real tenant data. These numbers are test fixtures, not customer facts.

```powershell
$env:ALLOW_DEMO_SEED = "1"
npm run db:seed:demo
```

Husky installs with `npm install` via the `prepare` script. `.husky/pre-commit` runs formatting, lint, typecheck and unit tests; `.husky/commit-msg` enforces Conventional Commits through commitlint (`feat(analytics): add daily series`, `fix(qr): preserve slug`, `docs: update phase status`, etc.).

## Explicit deviations and open decisions

- `docs/01-user-lifecycle-and-routes.md` uses `/app/*` routes; `docs/15-pages-and-routing.md` uses `/dashboard/*`. This app uses `/app/*` and records the conflict here.
- `docs/03-domain-and-data.md` still describes `ScanEvent`/UTC `dayUTC`. The newer `docs/17-source-schema-and-reconciliation.md` is authoritative: `Scan`, `ScanDaily.date` in Asia/Kolkata, `isBot` in the daily key. See `docs/schema-reconciliation.md`.
- `SubStatus.PENDING` is retained for the billing creation state even though doc 17's supplied enum omits it; this is an explicit deviation required by `docs/07-billing.md`.
- `prisma.config.ts` has a placeholder fallback URL so `prisma generate` works offline. Migrations must use a real `DIRECT_URL`.
- Real Clerk TEST and Neon values were found in a previously committed `.env.example`; they were copied into git-ignored `.env`, and the tracked template now contains placeholders only. Because those values already exist in Git history, the Clerk secret key and Neon passwords must be rotated before any deployment.
- Clerk CLI provisioning was intentionally not run; the Clerk TEST instance was configured manually through environment variables.
- Best-effort `after()` telemetry is **not** exactly-once event logging. No durability claim is made until a queue/inbox exists.
- `NEXT_PUBLIC_QR_BASE_URL` defaults to `http://localhost:3000/r` only when unset or placeholder-like. The current `.env` uses the stable Vercel HTTPS base `https://shopscan-beta.vercel.app/r`; a separately owned short-link domain is still required before printing production QR codes.
- Clerk webhook events reuse the existing `PaymentEvent` table as a shared inbox with `provider: "clerk"` and `clerk:`-prefixed SHA-256 payload fingerprints. The raw `svix-id` is stored in `providerSubId` only as a delivery reference, so a Clerk resend with a new delivery ID still matches the original event. This avoids an unapproved schema migration; a reviewed `WebhookEvent` model can replace it without changing the service contract. `organization.deleted` is acknowledged but never deletes application data from a webhook.
- QR destination policy allows absolute HTTPS public URLs; local HTTP loopback only when explicitly allowed. Credentials, IP literals, localhost/internal names and unsafe schemes are rejected; no DNS lookup or server-side fetch of the destination occurs.
- Domain ownership, legal entity, policy contacts, pricing and Razorpay capabilities are unverified. Do not publish claims about them.

## Roadmap

Phase 0 ✅ → Phase 1 ✅ → Phase 2 ✅ → Phase 3 ✅ (committed) → Phase 4 ✅ (code + checks; awaiting review) → **Phase 5 ✅ (signed Clerk webhooks; awaiting review)** → Phase 6 Razorpay TEST billing → Phase 7 mobile API compatibility. Clerk webhooks were inserted before billing because signed identity/tenant sync is a prerequisite for trustworthy paid entitlement handling. Each phase is reviewed before the next starts.

## Phase 2 verification (actual runs, 2026-11-23)

| Command                                   | Result                                                              |
| ----------------------------------------- | ------------------------------------------------------------------- |
| `npm run format`                          | Passed                                                              |
| `npm run format:check`                    | Passed                                                              |
| `npm run typecheck`                       | Passed                                                              |
| `npm test`                                | Passed — 57 unit tests, 1 DB test skipped without `RUN_DB_TESTS=1`  |
| `RUN_DB_TESTS=1 npm test` (with Neon env) | Passed — 58 tests, including tenant isolation + Store+4 QR creation |
| `npm run lint`                            | Passed                                                              |
| `npm run db:migrate:dev -- --name init`   | Passed — migration `20261123110955_init` created and applied        |
| `npm run build`                           | Passed — 17 route entries generated with real Clerk config          |

## Phase 3 verification (actual runs, 2026-11-23)

| Command                                   | Result                                                                                       |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| `npm run format:check`                    | Passed                                                                                       |
| `npm run lint`                            | Passed                                                                                       |
| `npm run typecheck`                       | Passed                                                                                       |
| `npm test`                                | Passed — 74 tests, 4 DB tests skipped without `RUN_DB_TESTS=1`                               |
| `RUN_DB_TESTS=1 npm test` (with Neon env) | Passed — 78 tests, including analytics totals, IST/UTC boundaries, bots and tenant isolation |
| `npm run build`                           | Passed — analytics APIs, CSV export and `/app/*` analytics pages generated                   |
| `npx --no -- commitlint`                  | Passed valid Conventional Commit; rejected an unstructured message                           |
| `node --check scripts/seed-demo.mjs`      | Passed                                                                                       |

## Phase 4 verification (actual runs, 2026-11-24)

| Command                                      | Result                                                                                                |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `npm run format`                             | Passed                                                                                                |
| `npm run format:check`                       | Passed                                                                                                |
| `npm run typecheck`                          | Passed                                                                                                |
| `npm run lint`                               | Passed                                                                                                |
| `npm test`                                   | Passed — 74 tests, 4 DB tests skipped without `RUN_DB_TESTS=1`                                        |
| `RUN_DB_TESTS=1 npm test` (with `.env` URLs) | Passed — 78 tests; `DATABASE_URL`/`DIRECT_URL` exported from git-ignored `.env` for this shell        |
| `npm run build`                              | Passed — public marketing/legal routes and custom 404 generated; `prebuild` regenerated Prisma Client |

## Phase 5 verification (actual runs, 2026-11-24)

| Command                                      | Result                                                                                               |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `npm run format`                             | Passed                                                                                               |
| `npm run format:check`                       | Passed                                                                                               |
| `npm run typecheck`                          | Passed after using `NextRequest` and `connection()` for the webhook route                            |
| `npm run lint`                               | Passed                                                                                               |
| `npm test`                                   | Passed — 92 tests, 5 DB tests skipped without `RUN_DB_TESTS=1`                                       |
| `RUN_DB_TESTS=1 npm test` (with `.env` URLs) | Passed — 97 tests, including a Clerk replay with a new `svix-id` against the development Neon branch |
| `npm run build`                              | Passed — `/api/webhooks/clerk` generated as a dynamic route; 30 route entries total                  |

### Clerk webhook setup for development

Live signed delivery was user-confirmed through this tunnel URL. For the duplicate retest, keep this dashboard/local setup:

1. Keep `npm run dev` running locally with the cloudflared tunnel pointing at that port.
2. In the Clerk Dashboard, set the webhook endpoint to `https://day-budget-enemies-electron.trycloudflare.com/api/webhooks/clerk`.
3. Enable `organization.created`, `organization.updated`, `organizationMembership.created`, `organizationMembership.updated` and `organizationMembership.deleted`.
4. Copy the webhook signing secret from Clerk into git-ignored `.env` as `CLERK_WEBHOOK_SIGNING_SECRET`. Never commit it.
5. Send a test event or create/rename an organization. A valid delivery returns `200` with `{ "received": true, "status": "processed" }`. Resending that same event, even with a new `svix-id`, returns `status: "duplicate"`.

Unsigned requests, missing `svix-id` headers and malformed payloads return `400` without writing to the database. Processing failures return `500` so Clerk can retry, and the event is marked `FAILED` in the inbox.

## Database integration test (passed on development branch)

`src/features/stores/integration.test.ts` proves that company A cannot read, list or update company B's store, and that store creation emits four default QR rows. `src/features/analytics/integration.test.ts` proves seeded aggregate totals, half-open UTC boundaries for IST business dates, bot separation and tenant isolation; it also rejects another tenant's store ID with 404. `src/features/clerk-webhooks/integration.test.ts` proves that a Clerk organization event mirrors once into `Company`, a replay with a different `svix-id` is acknowledged as a duplicate, and one redacted `PaymentEvent` inbox row with `provider: "clerk"` retains the first delivery ID. All were run successfully against the configured development Neon branch and clean up their temporary rows. Vitest does not load `.env` automatically, so export `DATABASE_URL`, `DIRECT_URL` and `RUN_DB_TESTS=1` in the shell first:

```powershell
$env:RUN_DB_TESTS = "1"
# Export DATABASE_URL and DIRECT_URL from .env for this shell; never print or commit them
npm test
```

Phase 2 unit tests cover the full redirect decision matrix, destination rejection, before/after destination edits against a stable slug, telemetry failure isolation, IST business dates, tenant scoping, immutable slug generation and QR image rendering. Phase 3 unit tests cover IST range boundaries, schema defaults/channel normalization, CSV injection escaping, leaderboard sorting/pagination, permission checks and tenant-safe service aggregation. Phase 5 unit tests cover signed-route rejection paths, event normalization, stable fingerprints with reordered keys/timestamp/instance changes, replay handling with a new `svix-id`, failed-event retry, redacted failure recording and QR short URLs using the Vercel HTTPS base.

Real redirect smoke against the migrated development branch verified: initial 302 → `https://example.com/demo/instagram`; after destination edit, the same slug returned 302 → `https://www.example.com/real-store`; an unsafe destination returned 502 with no `Location`; `after()` telemetry wrote `Scan` and `ScanDaily` rows. A mobile user-agent produced `isBot=false`, `rawHits=1`, `humanScans=1`; `curl` was correctly classified as a bot. All temporary rows were deleted afterwards.

Live signed webhook delivery through the tunnel URL was user-confirmed on 2026-11-24. The duplicate path is now verified at the service and database level with a different `svix-id`; a dashboard-side resend retest is still the final end-to-end check. Still not verified end-to-end: real Clerk browser sign-in/org selection, payment flows and telemetry-outage behaviour under a forced database failure. Telemetry remains best-effort and is not exactly-once. A separately owned HTTPS short-link domain is still required before printing production QR codes.

### DEMO-mode HTTP smoke (production build, port 3100)

| Request                 | Result                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `GET /api/health`       | `200`; all integration flags false, `demoMode: true`                                     |
| `GET /api/v1/me`        | `503 NOT_CONFIGURED` with the documented DEMO message                                    |
| `GET /app/links`        | `200`; static shell plus the DEMO "connect Clerk and Neon" state                         |
| `GET /app/stores`       | `200`; DEMO tenant-data state                                                            |
| `GET /r/s_ABCDEFGHIJKL` | `503` branded status page, `Cache-Control: no-store`; no redirect attempted without a DB |

### Configured TEST HTTP smoke (production build, port 3102)

| Request           | Result                                                                                      |
| ----------------- | ------------------------------------------------------------------------------------------- |
| `GET /api/health` | `200`; `demoMode: false`, `clerk: true`, `database: true`, Razorpay/Redis/queue still false |
| `GET /api/v1/me`  | `401 UNAUTHENTICATED` when signed out, as expected                                          |
| `GET /sign-in`    | `200`; Clerk UI streams inside a Suspense boundary after the prerender fix                  |

Clerk's publishable key is intentionally public in the browser bundle. The secret key and database passwords did appear in an earlier committed template and must be rotated; never add real values to tracked files or logs.
