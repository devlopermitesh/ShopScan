# Prisma design baseline reconciliation (Phases 0–3)

The initial SQL migration has been generated and applied to a development Neon branch. This file records why `prisma/schema.prisma` differs from `storescan-blueprint/prisma/schema.prisma`.

## Source of truth

`storescan-blueprint/docs/17-source-schema-and-reconciliation.md` (Nov 23, 2026) overrides the older starter vocabulary in `docs/03-domain-and-data.md`.

| Blueprint starter                               | This baseline                                    | Reason                                                                                                |
| ----------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `ScanEvent`                                     | `Scan`                                           | Doc 17 supplied model name                                                                            |
| `occurredAt`                                    | `scannedAt`                                      | Doc 17 index contract                                                                                 |
| No `storeId`, `channel`, `os`, `city`, `ipHash` | Added                                            | Doc 17 supplied fields; `ipHash` stays optional/off by default                                        |
| `ScanDaily.dayUTC`                              | `ScanDaily.date` (`@db.Date`)                    | Asia/Kolkata business day per doc 17                                                                  |
| Daily key `(qrCodeId, dayUTC, deviceType)`      | `(qrCodeId, date, deviceType, isBot)`            | Prevent bots inflating human metrics                                                                  |
| `rawHits`/`humanScans` without bot split        | Both retained + `isBot`                          | Keep raw and estimated-human reporting distinct                                                       |
| `eventKey`                                      | `ingestionKey`                                   | Doc 17 retry-dedupe vocabulary; dedupes delivery retries only, not visits                             |
| Multiple `Subscription` rows per company        | `companyId @unique` (one current subscription)   | Doc 17; history belongs in `PaymentEvent` or a future history table                                   |
| `Plan` without provider plan id                 | `razorpayPlanId String? @unique`                 | Doc 17                                                                                                |
| `Integration` without encryption fields         | `apiKeyEnc`, `apiSecretEnc`, `encryptionVersion` | Doc 17; no encryption implementation exists yet, fields must hold envelope JSON only when implemented |
| `SubStatus` in doc 17 omits `PENDING`           | `PENDING` retained                               | `docs/07-billing.md` requires a local pre-activation state; explicit deviation                        |
| Cascade-style DBML relations                    | Restrictive `onDelete: Restrict` + soft delete   | Protect printed slugs and historical analytics (doc 17 safety deviation)                              |

## Hot-path and tenant integrity notes

- `Store` and `QRCode` have `@@unique([id, companyId])` so `Scan` can use composite foreign keys that prevent cross-tenant associations.
- `QRCode.slug` is globally unique and immutable; never recycle a printed slug.
- `(storeId, channel)` is unique to guarantee exactly four default QR rows per store.
- `Scan.scannedAt` is UTC. `ScanDaily.date` is a Kolkata business date. Phase 2 implements the conversion for best-effort scan writes and Phase 3 reporting uses the same 05:30 UTC business-day boundary.
- No IP address is stored by default. `ipHash` is pseudonymous, not anonymous, and requires privacy review if ever enabled.

## Phase 3 aggregate rules

- Reports read `ScanDaily` grouped by business date, QR/channel and device; raw `Scan` is read only for the Asia/Kolkata hour-of-day histogram.
- `rawHits` includes bot/preview requests; `humanScans` excludes rows with `isBot=true`. Bots are never presented as verified humans.
- URL filters use half-open `[from,to)` Asia/Kolkata business dates. Comparison windows are the immediately preceding equal-length range.
- Tenant scoping is applied before aggregation in every repository query; cross-tenant resource IDs return 404.
- CSV export is permission-gated (`reports:export`), tenant-scoped and escapes spreadsheet formula triggers. No rate-limit guarantee is claimed.

## Migration status

1. This reconciliation file and blueprint doc were reviewed before any schema change.
2. `DATABASE_URL` (pooled) and `DIRECT_URL` (direct) were configured for a development Neon branch. The branch had no public tables before migration.
3. Initial migration `20261123110955_init` was created and applied on 2026-11-23. Generated SQL is in `prisma/migrations/20261123110955_init/migration.sql` and includes the indexes, composite FKs, date types and unique constraints described above.
4. Phase 2 database integration tests passed against that branch: tenant isolation and Store + four default QR creation are verified. Real redirect smoke rows were cleaned up afterwards.
5. Phase 3 analytics integration tests passed against that branch: seeded aggregate totals, IST/UTC boundaries, bot separation and tenant isolation are verified. All temporary rows were cleaned up.
6. Staging rehearsal with backup and any production migration remain pending and require explicit approval. Never run `db:migrate:deploy` against production without that review.
