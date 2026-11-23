# Architecture decisions and unresolved decisions
## Accepted direction (from discussion)
- Multi-tenant: ONE Company per Clerk Organization, unlimited conceptually but plan-limited Stores.
- Company creates four default dynamic QRs per store, one per social/review/website channel.
- Next.js on Vercel houses public pages, dashboard, REST API and Razorpay API/webhook for MVP.
- Prisma + Neon Postgres primary data store. Upstash Redis optional for hot slug lookup and protection. Railway only when jobs require it.
- Mobile uses same API. No Socket.IO initially. Payload optional content CMS only, not data/tenant/auth system.
- Web style follows original orange StoreScan Figma/Stitch direction.

## Assumptions needing explicit confirmation
1. Is StoreScan the legal brand/domain? `qr.storescan.in` was sample; verify domain ownership.
2. Razorpay recurring subscription enabled for your account? Confirm provider entitlements, KYC, pricing, currency, webhook events and plan IDs.
3. Trial duration 7 or 14 days, trial card/no-card, grace period, cancellation policy and whether historical QR redirects stay live after expiry.
4. Starter/Growth prices and limits (mock examples are NOT final).
5. Number of authorized users per org; permission names and invite workflow.
6. Is QRCodeChimp import/integration needed? It is optional and not in MVP.
7. Final approved visual assets/website Figma link, actual customer names/photos/testimonials.
8. Scan visitor data and bot classification method, retention, location data, cookies/analytics consent.
9. Aggregate by UTC day or tenant's Asia/Kolkata local day. Recommend business-local day for retail decisions, with explicit tested rollup implementation.
10. Billing invoices, tax details and legal entity.

## ADR approach
Record any change (separate Node service, Payload, sockets, multi-region redirect, job worker) in `docs/adr/NNN-title.md` with context/decision/tradeoffs. Do not quietly increase infrastructure.
