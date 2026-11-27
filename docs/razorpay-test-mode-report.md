# Razorpay subscription test report · 27 November 2026

**Ready for isolated Test Mode onboarding.** Starter and Growth open Razorpay Checkout from the selected card. The Starter provider fixture completed authorization and cancellation. StoreScan processed both signed events and preserved access for the remaining trial period.

| Published plan | Monthly price | Store limit | Verified monthly Razorpay Test Mode plan |
| -------------- | ------------: | ----------: | ---------------------------------------- |
| Starter        |          ₹999 |           5 | `plan_U5DyXRTiFJTBYo`                    |
| Growth         |        ₹2,499 |          25 | `plan_U5Eh5Q2s1PLEIx`                    |

The isolated database contained only Starter. The configured catalog returned zero plan rows in a read-only query. Growth was initialized in the isolated database from StoreScan’s existing pricing-page offer. Each screen reads the published price and store limit from PostgreSQL. Feature descriptions come from the existing pricing catalog because the Plan model stores the store limit and has no per-feature fields.

## Results

| Check                                         | Result                   | Evidence                                                                                                                                                                                                                                                                                             |
| --------------------------------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Database isolation                            | Passed                   | Created a private PostgreSQL 18 cluster and applied all four project migrations to an empty database. Both database connection variables pointed to that cluster. The integration fixtures created fresh companies without existing subscriptions.                                                   |
| Concurrent and resumed checkout               | Passed locally           | A second request during creation returned a conflict. Reopening after creation returned the same subscription ID, with one provider create call. The provider was mocked.                                                                                                                            |
| Webhook authentication                        | Passed locally           | The handler rejected an invalid signature before saving a receipt. Tests also verified the exact raw bytes and rejected a modified body. Valid deliveries used a fixture signing secret.                                                                                                             |
| Duplicate and out-of-order events             | Passed locally           | Concurrent duplicates resolved to a single receipt. Replaying a processed event skipped processing. An older failed event did not overwrite a newer successful charge.                                                                                                                               |
| Failed-event recovery                         | Passed locally           | A temporarily missing plan mapping caused processing to fail after receipt. The company stayed locked. Restoring the mapping and running the inbox worker applied the original event and granted trial access once.                                                                                  |
| Workspace access and company roles            | Passed locally after fix | Pending checkout denied access. A valid processed authorization granted trial access. A member attempting to subscribe or cancel received 403 before a provider call.                                                                                                                                |
| Trial cancellation                            | Passed locally           | Two cancellation requests produced one immediate provider cancellation call. The signed cancellation fixture preserved access until the trial end. Access was denied at the exact expiry time.                                                                                                       |
| Razorpay Test Mode authentication             | Passed                   | A read-only request to the official plans endpoint returned HTTP 200. The provider fixture paginated the plan list and used a verified monthly Starter plan for 99900 paise.                                                                                                                         |
| Public webhook reachability                   | Reachable                | A temporary read-only probe through the new tunnel verified the actual PostgreSQL database name and cluster data directory. Razorpay reported the matching test webhook enabled with all selected subscription events.                                                                               |
| Razorpay-hosted checkout and webhook delivery | Passed in Test Mode      | StoreScan created and resumed `sub_U5DyXueunmVkMI`. Its genuine `subscription.authenticated` receipt granted trial access. StoreScan canceled the same test subscription, received `subscription.cancelled`, and verified Razorpay’s terminal state and the original trial-end entitlement boundary. |

**Test runs.** The existing database-enabled suite passed 156/156. The new database-backed recovery and trial test passed separately. The final default suite passed 147 tests and skipped 12 opt-in tests. These counts overlap. The opt-in real provider creation/resumption smoke test subsequently passed (1/1). The original confirmation attempt timed out while awaiting browser authorization. After authorization, the targeted genuine-receipt and provider cancellation check passed (1/1).

**Failed test and fix.** A regression test reproduced a three-day access grant when an unpaid Razorpay subscription's first event was a payment failure. StoreScan now requires a recorded trial end or paid-period end before granting Razorpay past-due grace. The regression passed after the change.

## Newly connected UI

TypeScript, focused ESLint and four trial-button rendering checks passed. The controls cover admin, member and viewer permissions, and resuming the selected plan while the other plan is disabled. Unauthenticated requests to onboarding, billing start, verification and workspace billing returned HTTP 307.

The automated checks did not exercise the new embedded checkout in a signed-in browser. Growth's provider plan and database mapping are verified. A separate Growth payment authorization was not performed.

For a signed-in browser check, use an unpaid development company with a company-admin session. Open [onboarding plan selection](http://localhost:3000/onboarding/company?step=plan), select Growth, and confirm the monthly amount in Test Mode. Close the modal, resume the selected plan, and complete the simulated payment. Expect verification followed by automatic entry to the workspace. [Workspace billing](http://localhost:3000/app/billing) should show the trial, its first billing date, and the cancellation control. [Razorpay test card instructions](https://razorpay.com/docs/payments/subscriptions/test/)

## Files changed for this test run

- `src/features/billing/access.ts` — fixed premature grace access.
- `src/features/billing/access.test.ts` — added the failing-first access regression.
- `src/features/billing/trial.integration.test.ts` — added signed webhook, failed-event recovery, replay and trial cancellation coverage.
- `src/features/billing/razorpay-provider.integration.test.ts` — added an opt-in Test Mode provider smoke test guarded by test key prefix and a disposable local database URL.
- `docs/razorpay-test-mode-report.md` — this report.

## Files changed for the onboarding integration

- `src/app/onboarding/company/page.tsx` and `src/app/(billing)/app/billing/start/page.tsx` use the shared plan selector.
- `src/components/billing/onboarding-plan-cards.tsx` reads the published plans and the current company's pending checkout.
- `src/app/(billing)/app/billing/start/plan-actions.tsx` and `plan-actions.test.ts` cover checkout state, resumption and admin controls.
- `src/app/(billing)/app/billing/start/payment-confirmation.tsx` waits for verified access and redirects to the workspace.
- `src/app/app/billing/page.tsx` and `src/components/billing/cancel-subscription.tsx` display trial days, billing dates and cancellation confirmation.
- `src/features/billing/checkout.ts` and `src/features/billing/trial-schedule.ts` share the trial schedule between checkout creation and the displayed billing date.
