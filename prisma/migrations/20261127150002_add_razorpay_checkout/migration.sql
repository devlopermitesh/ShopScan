ALTER TYPE "SubStatus" ADD VALUE 'PAUSED';

ALTER TABLE "Subscription"
  ADD COLUMN "nextChargeAt" TIMESTAMP(3),
  ADD COLUMN "cancelRequestedAt" TIMESTAMP(3),
  ADD COLUMN "checkoutAttemptId" TEXT,
  ADD COLUMN "checkoutExpiresAt" TIMESTAMP(3),
  ADD COLUMN "providerEventAt" TIMESTAMP(3),
  ADD COLUMN "providerPaidCount" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "PaymentEvent_provider_processedAt_receivedAt_idx"
  ON "PaymentEvent"("provider", "processedAt", "receivedAt");
