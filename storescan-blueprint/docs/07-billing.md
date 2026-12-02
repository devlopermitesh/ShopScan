# Billing and Razorpay subscriptions

The example Starter and Growth prices are placeholders for Stage 4. Confirm pricing before publishing it. StoreScan stores INR prices as integer paise. Plans that use custom pricing link to Contact.

## Account and workspace access

- Sign-up continues to `/app`. Signed-in users without an active company go to `/onboarding/company` to create a company or activate their sole membership. Users with multiple memberships need manual resolution. See the [Clerk settings](01-user-lifecycle-and-routes.md#clerk-settings-for-one-company-per-account).
- A new company gets default QR channels. Its default billing status is `NONE`, and setup does not start a trial.
- `TRIALING` and `ACTIVE` grant access. `PAST_DUE` grants access for three days from the first failed payment recorded for that period. `CANCELED` grants access until the recorded paid or trial end. `PAUSED`, `PENDING`, `EXPIRED`, and `NONE` deny access.
- Unpaid tenants go to `/app/billing/start`. Protected API endpoints return `402 SUBSCRIPTION_REQUIRED`. The plan screen, billing API, and `/api/v1/me` remain available to signed-in tenants. Only admins can subscribe or cancel. The access-code dialog is a preview.
- The store limit counts stores that have not been soft-deleted. Store creation checks the current entitlement and count in the same company-locked transaction that writes the store and its QR codes. A full plan returns `409 STORE_LIMIT_REACHED`. Printed QR redirects stay independent of billing.

## Test checkout

1. In the development environment, apply the three additive billing migrations with `npm run db:migrate:deploy` after confirming that `DIRECT_URL` targets the intended development database.
2. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and `RAZORPAY_WEBHOOK_SECRET` in the server environment. Use a Razorpay Test Mode key beginning with `rzp_test_` and a separate webhook signing secret. Keep these values out of Git. Configure `CRON_SECRET` for inbox recovery.
3. In Razorpay Test Mode, configure the HTTPS webhook at `/api/webhooks/razorpay`. Select subscription authenticated, activated, charged, pending, halted, cancelled, completed, paused, resumed, and updated. See the [Razorpay subscription webhook events](https://razorpay.com/docs/webhooks/subscriptions).
4. For a smoke test before Stage 4 seeding, configure one published INR plan in the development database and give it the ID of a matching monthly test plan in Razorpay. Use an admin account in a company without active access. Confirm that closing checkout can resume the same subscription and that successful authorization unlocks Dashboard only after the signed webhook is processed.
5. Schedule a call to `GET /api/cron/razorpay-inbox` with `Authorization: Bearer <CRON_SECRET>` for each test environment serving webhooks. It retries a batch of 20 unprocessed events. A `503` indicates one or more receipts still need processing. Test recovery by replaying a verified delivery whose inbox row has no `processedAt`.

## Subscription flow

- `POST /api/v1/billing/subscribe` accepts a local `planId`. The server creates a checkout reservation before calling Razorpay. Each checkout allows one day for authorization, sets the first charge 14 days from creation, and uses 60 monthly cycles. An open checkout can be resumed for the same plan.
- The browser receives the test key ID and subscription ID. Checkout success opens the confirmation screen, which polls `/api/v1/me` for up to 90 seconds and offers a retry. Verified webhook processing is the only checkout path that changes access.
- The webhook verifies HMAC-SHA256 over the raw bytes and stores a minimized payload keyed by Razorpay event ID. The event is acknowledged after the inbox write. Processing runs after the response under database locks and sets `processedAt` in the same transaction as subscription updates. Duplicate or interrupted deliveries can safely be retried. The handler orders snapshots by provider event time and uses paid-cycle count for charges in the same second. Clerk also retries inbox entries that lack `processedAt`.
- Active subscriptions are canceled at cycle end from **Settings → Billing**. Razorpay requires immediate mandate cancellation during a trial to prevent the first charge. The verified cancellation webhook preserves access through the original trial end. See the [Razorpay cancellation API](https://razorpay.com/docs/api/payments/subscriptions/cancel-subscription).
- A request with an ambiguous provider outcome keeps the local checkout reservation to prevent a second mandate. If it stays pending with no provider ID, check the Test Mode account for the matching `companyId` and `checkoutAttemptId` in subscription notes. Resolve the existing attempt before releasing the reservation. A verified event carrying those notes can restore the provider ID after an interrupted response.
