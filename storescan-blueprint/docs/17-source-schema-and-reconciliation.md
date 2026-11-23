# 17. User-provided DBML reconciliation and correctness decisions

## Supplied schema, preserved vocabulary
Enums: `Channel {INSTAGRAM, FACEBOOK, GOOGLE_REVIEW, WEBSITE}`, `QRStatus {ACTIVE, PAUSED, ARCHIVED}`, `DeviceType {MOBILE, DESKTOP, TABLET, OTHER}`, `SubStatus {TRIALING, ACTIVE, PAST_DUE, CANCELED, EXPIRED}`. Supplied tables: `Company`, `Store`, `QRCode`, `Scan`, `ScanDaily`, `Plan`, `Subscription`, `PaymentEvent`, `Integration`, `AuditLog`. Source design: Company.clerkOrgId unique; Store unique `(companyId,name)`; QRCode unique `(storeId,channel)` and immutable unique slug; Scan indexes by `(companyId, scannedAt)`, `(storeId, scannedAt)`, `(qrCodeId, scannedAt)`; ScanDaily composite key `(date,qrCodeId,device)` using IST business calendar day; Subscription one per Company; webhook event ID unique; integration API secrets encrypted.

## Differences from prior starter Prisma schema to resolve before migration
- Earlier starter named events `ScanEvent`, used UTC `dayUTC` and separate `rawHits/humanScans`; new user model names the event `Scan`, includes `storeId`, `channel`, `os`, `city`, `ipHash`, `isBot` and records `ScanDaily.date` in **Asia/Kolkata business date**. **Prisma starter has not yet been migrated to these field names**. Recommended migration: retain the supplied names and add `isBot` to the aggregate key or separate raw/human counts so bots cannot inflate human metrics.
- Earlier starter allowed multiple Subscription rows/company; new supplied spec requires **one Subscription per Company**. This is good for current state, but preserve payment history in `PaymentEvent`, and introduce subscription history if needed.
- Earlier starter Integration lacked encrypted fields; user schema requires `apiKeyEnc`, `apiSecretEnc`. Encryption requires key rotation, IV/tag and version handling; preferably use an encrypted blob with envelope/version metadata rather than assuming these strings alone prove encryption.
- Earlier starter ScanEvent had optional `eventKey` for event delivery deduplication; retain `ingestionKey` in the canonical Scan for **retry idempotency**. This does NOT deduplicate two independent visits, and cannot guarantee capture if enqueue fails.
- Current Prisma schema retains stable parent records and uses **restrictive deletion/soft-delete** for stores and QR codes rather than user DBML cascade, to protect printed codes and historical analytics. Treat this as an explicit safety deviation requiring approval before destructive migration.
- DBML listed some relations as logical, not implemented. The earlier Prisma starter uses composite foreign keys in some places to guard cross-tenant Store/QR/Scan associations, and avoids relational joins on hot paths if they add unnecessary latency.
- Plan.pricePaise stored as integer, not decimal/float; user-provided `razorpayPlanId` is optional unique per plan.

## Critical operational caveats
1. A fast `302` plus asynchronous `after()` database write is **best-effort**, not exactly-once logging. To reliably record each accepted scan event, first place it in a durable event queue/inbox; only acknowledge guarantees that the implemented ingestion system can prove. Track dropped-write rate and consumer lag.
2. Timestamp in UTC, business date in `Asia/Kolkata` (Company timezone customization requires a separately planned migration). Daily aggregates include `device` and `isBot`; all totals define whether bots count.
3. `ipHash` is pseudonymous and still privacy-relevant, and hashing raw IP with a static salt can enable linkability. Default to no stored IP hash and use bounded/rotating abuse controls only if needed with a documented retention and notice.
4. `Company.id` derived from verified Clerk org claim; no trusted client-supplied company ID. Organization may change between requests: resolve each request server-side.
5. Redirect destination validation must disallow dangerous URL schemes, userinfo, localhost/internal addresses where applicable; define policy on IP literal redirects, SSRF if URL is later fetched, and malicious redirects. Store a full HTTPS URL with allow/deny policy.
6. Soft deletion: never reuse a printed slug; avoid removing historic QR/Scan relationships.
7. Billing webhook payloads and AuditLog before/after must be **redacted/minimized**, not blindly saved if they contain secrets, PII or credentials.

This file describes **user-supplied requirements vs explicit engineering recommendations**. Actual SQL migrations require review and tests before production deployment.
