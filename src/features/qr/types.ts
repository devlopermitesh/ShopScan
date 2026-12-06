import type { Channel, DeviceType, QRCode, Store } from "@/generated/prisma/client";
import type { UpdateQrCodeInput } from "./schemas";

type ChannelRef = Pick<Channel, "id" | "key" | "name" | "icon">;

export type QrCodeWithStore = QRCode & {
  store: Pick<Store, "id" | "name" | "city" | "isActive" | "deletedAt">;
  channel: ChannelRef;
};

export type RedirectIdentity = Pick<QRCode, "id" | "slug" | "companyId" | "storeId" | "channelId">;
export type RedirectRecord = RedirectIdentity &
  Pick<QRCode, "status" | "destinationUrl"> & {
    store: Pick<Store, "isActive" | "deletedAt">;
  };

export interface QrCodeView {
  id: string;
  storeId: string;
  storeName: string;
  city: string | null;
  storeActive: boolean;
  channelId: string;
  channel: string;
  channelName: string;
  channelIcon: string;
  channelAccent: string;
  slug: string;
  shortUrl: string;
  destinationUrl: string;
  status: QRCode["status"];
  isDemoDestination: boolean;
}

export interface ScanEventInput {
  companyId: string;
  storeId: string;
  qrCodeId: string;
  channelId: string;
  scannedAt: Date;
  deviceType: DeviceType;
  os: string | null;
  isBot: boolean;
  ingestionKey: string;
}

export interface QrCodeRepository {
  list(params: {
    companyId: string;
    storeId?: string;
    channelId?: string;
    search?: string;
    limit?: number | null;
  }): Promise<QrCodeWithStore[]>;
  findById(params: { companyId: string; qrCodeId: string }): Promise<QrCodeWithStore | null>;
  findForRedirect(slug: string): Promise<RedirectRecord | null>;
  create(input: {
    companyId: string;
    storeId: string;
    channelId: string;
    destinationUrl: string;
  }): Promise<QrCodeWithStore>;
  update(params: {
    companyId: string;
    qrCodeId: string;
    data: UpdateQrCodeInput;
  }): Promise<QrCodeWithStore | null>;
  recordScan(event: ScanEventInput): Promise<void>;
}

export interface ScanSink {
  recordScan(event: ScanEventInput): Promise<void>;
}

/** Next.js `after()` wrapper. In tests this can run the task immediately. */
export type TelemetryScheduler = (task: () => Promise<void>) => void;
