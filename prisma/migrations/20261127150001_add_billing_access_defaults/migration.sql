CREATE TYPE "SubscriptionSource" AS ENUM ('RAZORPAY', 'ACCESS_CODE');

ALTER TABLE "Company"
    ADD COLUMN "qrChannels" "Channel"[] NOT NULL
    DEFAULT ARRAY['INSTAGRAM', 'FACEBOOK', 'GOOGLE_REVIEW', 'WEBSITE']::"Channel"[];

ALTER TABLE "Subscription"
    ADD COLUMN "pastDueSince" TIMESTAMP(3),
    ADD COLUMN "source" "SubscriptionSource" NOT NULL DEFAULT 'RAZORPAY',
    ALTER COLUMN "status" SET DEFAULT 'NONE';
