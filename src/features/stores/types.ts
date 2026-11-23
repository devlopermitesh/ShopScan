import type { QRCode, Store } from "@/generated/prisma/client";
import type { CreateStoreInput, ListStoresQuery, UpdateStoreInput } from "./schemas";

export type { Store };

export interface StoreCreationResult {
  store: Store;
  qrCodes: QRCode[];
}

export interface ListStoresParams extends ListStoresQuery {
  companyId: string;
}

export interface StoreListResult {
  items: Store[];
  nextCursor: string | null;
}

export class InvalidCursorError extends Error {
  constructor() {
    super("Invalid pagination cursor");
    this.name = "InvalidCursorError";
  }
}

export interface StoreRepository {
  list(params: ListStoresParams): Promise<StoreListResult>;
  findById(params: { companyId: string; storeId: string }): Promise<Store | null>;
  /** Store + four default QR rows are created atomically. */
  create(params: { companyId: string } & CreateStoreInput): Promise<StoreCreationResult>;
  update(params: { companyId: string; storeId: string } & UpdateStoreInput): Promise<Store | null>;
}
