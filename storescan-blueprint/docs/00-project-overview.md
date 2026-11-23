# 00. StoreScan — canonical project overview

StoreScan is a **multi-tenant SaaS for Indian multi-store retailers**: one Clerk Organization corresponds to one Company; one Company owns multiple Stores. Pilot: **24 stores, 96 dynamic QR codes**, one each per `INSTAGRAM`, `FACEBOOK`, `GOOGLE_REVIEW`, `WEBSITE`. Scanning `https://qr.storescan.in/ghansoli-ig` redirects to a changeable destination; the printed short link never changes.

## Audiences
- **Owner**: analytics, ranking, QR management, billing and admin.
- **Manager**: analytics and operational QR management without billing; authorize permissions server-side.
- **Scanner**: no account, redirect only; minimize observed data.

## Surfaces
1. Public marketing site: Home, Features, Pricing, About, Contact; Privacy, Terms, Refund/Cancellation and other required information.
2. Authenticated web app: Overview, Stores, Store detail, Channel view, Links & QR, Settings; later Compare, Reports, Team, Billing.
3. Public redirect domain `qr.storescan.in` isolated from Clerk authentication flows.
4. `/api/v1/*` for web and future React Native client.
5. Verified Clerk and Razorpay webhook endpoints.

## Committed MVP stack
Next.js App Router + TypeScript (Vercel), Clerk Organizations, Neon PostgreSQL + Prisma, optional Upstash Redis HTTP cache/rate limits, Razorpay subscriptions when ready, `qrcode` generator for SVG/PNG. Do not add Payload CMS, Socket.IO, separate payment Node/Railway server, or Cloudinary without a documented need.

## Launch/pilot acceptance
- Provision 24 stores and 96 immutable QR slugs safely.
- Redirect works and is observable; **p95 below 300 ms is an engineering target, not a promise**.
- Correct organization-scoped Today/7d/30d, channel, and store analytics, with explicit bot/duplicate counting policy.
- Measure actual usage, costs and availability. **Near-zero free-tier costs are a hypothesis, not guaranteed**. Do not depend on free-trial credit or free-tier service levels for critical printed QR uptime.

See `01-user-lifecycle-and-routes.md`, `02-system-architecture.md`, `03-domain-and-data.md`, and `17-source-schema-and-reconciliation.md` for details.
