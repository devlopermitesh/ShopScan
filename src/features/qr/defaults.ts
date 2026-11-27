import { type Channel, type Prisma, QRStatus } from "@/generated/prisma/client";
import { DEFAULT_QR_STATUS, buildDemoDestinationUrl, DEFAULT_CHANNELS } from "./channels";
import { validateDestinationUrl } from "./destination";
import { generateQrSlug } from "./slug";

/**
 * Four QR rows are created with every new Store in one database transaction.
 * Destinations are deliberately labelled DEMO placeholders and must be
 * replaced with real, validated URLs before printing.
 */
export function createDefaultQrRows(input: {
  companyId: string;
  storeId: string;
  channels?: readonly Channel[];
}): Prisma.QRCodeCreateManyInput[] {
  return (input.channels ?? DEFAULT_CHANNELS).map((channel) => ({
    companyId: input.companyId,
    storeId: input.storeId,
    channel,
    slug: generateQrSlug(),
    destinationUrl: validateDestinationUrl(buildDemoDestinationUrl(channel)),
    status: QRStatus[DEFAULT_QR_STATUS],
  }));
}
