# Domain model & database
## Cardinality
Clerk Organization 1:1 Company -> 1:N Stores -> 1:N QRCode (four defaults). Each QRCode has 1:N ScanEvent and 1:N ScanDaily rollups. Company 1:N Membership mirror (optional), 1:N Integration, 1:N AuditLog; Company 1:N Subscription history, and Subscription 1:N Payment/WebhookEvent as applicable.

## Tenant isolation
`Company.clerkOrgId` unique; `Store.companyId`, `QRCode.companyId`, `ScanEvent.companyId`, `ScanDaily.companyId` indexed. Prefer compound FK/unique constraints when possible, but **still authorize every access**. Never allow user to choose tenant in client payload. IDs can be random cuid/UUID. Every report and export takes a trusted tenant ID. Cross-company relation integrity is enforced via service-level checks and, where possible, relational constraints and tests.

## Domain invariants
`(storeId, channel)` unique for four default QRs; global `slug` unique, never recycled. Destinations are absolute HTTPS URLs (HTTP allowed in local dev only), no credentials, localhost, private IP, DNS rebinding target or `javascript:`/`data:`. Validate again on link edits. Store soft deletion doesn't destroy historical analytics. QR state ACTIVE/PAUSED/ARCHIVED; redirect policy must be explicit.

## Analytics
Store UTC event timestamp, optional coarse device classification, referrer/campaign only if justified, bot flag/classification and outcome; no persistent raw IP. `ScanDaily` unique `(qrCodeId, dateUTC, deviceType)`; channel/store/company derived or denormalized carefully. Maintain auditability of aggregate corrections and dedupe events if ingestion can retry. Timezone-aware day partitioning should be chosen up front: MVP uses UTC-day storage and converts for user-facing reporting; business local-day reporting may require tenant-timezone rollups.

## Subscription
Plan defines store count limits and feature flags. Subscription status TRIALING/ACTIVE/PAST_DUE/CANCELED/EXPIRED and provider IDs. WebhookEvent holds provider event ID unique + processing state. Entitlements server-side; do NOT brick existing printed codes on expiry. Read `07-billing.md`.

See `prisma/schema.prisma` for a design starter; review indexes, Prisma version, and migrations before deployment.
