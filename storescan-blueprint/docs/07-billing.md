# Billing + Razorpay subscriptions
## Pricing assumptions (NOT approved prices)
Prototype only: Starter up to 5 stores ₹999/month; Growth up to 25 ₹2,499/month; Business custom. Trial length, annual discount, taxes and refunds must be signed off before launch. Paid plans are an experiment, not validated willingness-to-pay.

## Reliable lifecycle
1. Owner chooses plan -> server checks eligibility/company.
2. Server creates provider plan/subscription (using preconfigured Razorpay IDs) and stores local `PENDING`/`TRIALING` record with idempotency reference.
3. Client opens checkout with public Razorpay key; browser callback is a UX signal, not authorization.
4. Razorpay signed webhook -> read raw `request.text()`, HMAC SHA256 verify with constant-time comparison and webhook secret, persist unique event ID; safely process repeats. Never rely on processed callback before DB state update.
5. Fetch current provider state for reconciliation where needed; update local subscription + entitlement atomically. Handle authorization, activation, recurring charges, failed charges, pauses, cancellation and expiry based on official supported event names.
6. On payment failure: grace-period policy explicit; do not delete QR and break printed destinations. Prevent new store creation if limits exceeded, keep already-printed redirects serving where policy permits.
7. Refund request -> documented policy + provider refund flow + audit; tax invoices only after confirming legal/tax obligations with CA.

## Risk controls
User cannot activate subscription by posting status. Incoming events may arrive twice or out of order. Use event inbox with unique provider event ID + timestamp and state machine guards; reconcile on schedule. Keep live vs test credentials isolated; do webhook test replay before enabling paid rollout. Billing endpoints owner-only, throttled and audited. Secret stored only in server env.

## Reconciliation
Nightly poll active/cancel-pending subscriptions when supported; compare provider vs local state. Alert on mismatch, aged `PENDING`, repeated failure, webhook signature failures, and missing provider IDs.
