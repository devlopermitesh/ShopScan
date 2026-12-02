-- Dynamic, company-owned channels and JSON plan capabilities.
-- Applied after a reset of the approved development database; no historical backfill.

-- DropIndex
DROP INDEX "QRCode_storeId_channel_key";

-- AlterTable
ALTER TABLE "Company" DROP COLUMN "qrChannels";

-- AlterTable
ALTER TABLE "Plan" ADD COLUMN "capabilities" JSONB NOT NULL DEFAULT '{"limits":{"stores":5},"features":{"customChannels":false}}'::jsonb,
DROP COLUMN "storeLimit";
ALTER TABLE "Plan" ALTER COLUMN "capabilities" DROP DEFAULT;

-- AlterTable
ALTER TABLE "QRCode" DROP COLUMN "channel",
ADD COLUMN "channelId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "Scan" DROP COLUMN "channel",
ADD COLUMN "channelId" TEXT NOT NULL;

-- DropEnum
DROP TYPE "Channel";

-- CreateTable
CREATE TABLE "Channel" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'generic',
    "defaultDestinationUrl" TEXT,
    "archivedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Channel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Channel_companyId_archivedAt_idx" ON "Channel"("companyId", "archivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Channel_companyId_key_key" ON "Channel"("companyId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "Channel_id_companyId_key" ON "Channel"("id", "companyId");

-- CreateIndex
CREATE UNIQUE INDEX "QRCode_storeId_channelId_key" ON "QRCode"("storeId", "channelId");

-- CreateIndex
CREATE INDEX "Scan_companyId_channelId_scannedAt_idx" ON "Scan"("companyId", "channelId", "scannedAt");

-- AddForeignKey
ALTER TABLE "Channel" ADD CONSTRAINT "Channel_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QRCode" ADD CONSTRAINT "QRCode_channelId_companyId_fkey" FOREIGN KEY ("channelId", "companyId") REFERENCES "Channel"("id", "companyId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Scan" ADD CONSTRAINT "Scan_channelId_companyId_fkey" FOREIGN KEY ("channelId", "companyId") REFERENCES "Channel"("id", "companyId") ON DELETE RESTRICT ON UPDATE CASCADE;
