> **November 23 update:** Start with `docs/00-project-overview.md`, `docs/01-user-lifecycle-and-routes.md`, `docs/17-source-schema-and-reconciliation.md`, and `docs/18-pilot-capacity-and-costs.md`. These incorporate the latest user-confirmed design and schema.

# StoreScan — implementation blueprint

**Status:** approved direction / implementation specification, not a finished working app. **Updated:** 2026-11-23.

StoreScan is a multi-tenant QR-code and multi-store analytics SaaS for Indian businesses. One **Company** (Clerk Organization / tenant) owns multiple **Stores**. Each new store normally receives four dynamic QR codes (Instagram, Facebook, Google Review, Website). Each printed QR resolves through a stable short URL to an editable destination, and scans contribute to dashboards and comparative reporting. Browser dashboard and future mobile app consume the same authenticated versioned API.

## Read this first
1. `AGENTS.md` — binding implementation behavior for OpenCode.
2. `docs/01-product-requirements.md` — screens, flows, scope and acceptance.
3. `docs/02-system-architecture.md` — services, boundaries and request flows.
4. `docs/03-domain-and-data.md` — tenant model and persistence.
5. `docs/04-auth-tenant-security.md` — authn/authz and isolation.
6. `docs/05-qr-and-analytics.md` — high-reliability QR redirect and measurement.
7. `docs/06-api-contract.md` — versioned API outline.
8. `docs/07-billing.md` — Razorpay, trials, lifecycle.
9. `docs/08-web-ui-design.md` — mobile prototype + desktop theme.
10. `docs/09-deployment-operations.md` — Vercel/Neon/Redis and runbooks.
11. `docs/10-privacy-legal.md` — privacy, legal and policy checklist.
12. `docs/11-roadmap-tests.md` — staged implementation and tests.
13. `docs/12-decisions-and-open-questions.md` — decisions / assumptions.
14. `docs/13-engineering-standards.md` — code conventions.
15. `docs/14-mobile-integration.md` — future app.
16. `docs/15-pages-and-routing.md` — route inventory.
17. `docs/16-source-links.md` — official documentation to verify.
18. `prisma/schema.prisma` and `prisma.config.ts` — **design baseline; requires migration review before use**.

## Quickstart (Windows PowerShell)
```powershell
Expand-Archive .\storescan-blueprint.zip -DestinationPath .\storescan -Force
cd .\storescan
opencode
```
Paste `prompts/01-opencode-start.md` in OpenCode. It asks the agent to inspect, plan and implement one phase at a time. Once a working app is scaffolded, use `npm install`, configure real `.env` from `.env.example`, run migrations against **development** Neon branch, then `npm run dev`. Do not run production migrations or enable live billing without review.

## What is NOT in this ZIP
It is a documentation + schema starter, not production software, not an already deployed app, not a verified legal policy, and not an exact live Figma export. Values from old mockups (24 stores, scans, names) are **demo data only**.
