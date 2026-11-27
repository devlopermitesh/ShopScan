import type { Channel, DeviceType, QRCode, Store } from "@/generated/prisma/client";
import type { UpdateQrCodeInput } from "./schemas";

export type QrCodeWithStore = QRCode & {
  store: Pick<Store, "id" | "name" | "city" | "isActive" | "deletedAt">;
};

export type RedirectRecord = QRCode & {
  store: Pick<Store, "id" | "isActive" | "deletedAt">;
};

export interface QrCodeView {
  id: string;
  storeId: string;
  storeName: string;
  city: string | null;
  storeActive: boolean;
  channel: Channel;
  slug: string;
  shortUrl: string;
  destinationUrl: string;
  status: QRCode["status"];
  isDemoDestination: boolean;
}

/** Minimal, privacy-preserving scan event. No raw user agent, IP or city. */
export interface ScanEventInput {
  companyId: string;
  storeId: string;
  qrCodeId: string;
  channel: Channel;
  scannedAt: Date;
  deviceType: DeviceType;
  os: string | null;
  isBot: boolean;
  /** Retry dedupe only; it does NOT identify an independent human visit. */
  ingestionKey: string;
}

export interface QrCodeRepository {
  list(params: {
    companyId: string;
    storeId?: string;
    search?: string;
    limit?: number | null;
  }): Promise<QrCodeWithStore[]>;
  findById(params: { companyId: string; qrCodeId: string }): Promise<QrCodeWithStore | null>;
  findForRedirect(slug: string): Promise<RedirectRecord | null>;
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
