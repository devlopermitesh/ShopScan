import { channelAccent } from "@/features/channels/meta";
import { isDemoDestinationUrl } from "./destination";
import { buildShortUrl } from "./short-url";
import type { QrCodeView, QrCodeWithStore } from "./types";

export function toQrCodeView(qr: QrCodeWithStore): QrCodeView {
  return {
    id: qr.id,
    storeId: qr.storeId,
    storeName: qr.store.name,
    city: qr.store.city,
    storeActive: qr.store.isActive && qr.store.deletedAt === null,
    channelId: qr.channelId,
    channel: qr.channel.key,
    channelName: qr.channel.name,
    channelIcon: qr.channel.icon,
    channelAccent: channelAccent(qr.channel.icon),
    slug: qr.slug,
    shortUrl: buildShortUrl(qr.slug),
    destinationUrl: qr.destinationUrl,
    status: qr.status,
    isDemoDestination: isDemoDestinationUrl(qr.destinationUrl),
  };
}
