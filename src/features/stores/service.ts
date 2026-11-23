import type { Permission } from "@/features/auth/permissions";
import type { ApiErrorCode } from "@/lib/api/response";
import type { TenantContext } from "@/lib/auth/context";
import { prismaStoreRepository } from "./repository";
import type { CreateStoreInput, ListStoresQuery, UpdateStoreInput } from "./schemas";
import type { Store, StoreCreationResult, StoreListResult, StoreRepository } from "./types";

export class StoreServiceError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "StoreServiceError";
  }
}

export interface StoreServiceDeps {
  stores: StoreRepository;
}

export const defaultStoreDeps: StoreServiceDeps = {
  stores: prismaStoreRepository,
};

function assertPermission(context: TenantContext, permission: Permission): void {
  if (!context.permissions.includes(permission)) {
    throw new StoreServiceError("UNAUTHORIZED", "Permission denied", 403);
  }
}

export async function listStores(
  context: TenantContext,
  query: ListStoresQuery,
  deps: StoreServiceDeps = defaultStoreDeps,
): Promise<StoreListResult> {
  assertPermission(context, "reports:read");
  return deps.stores.list({ ...query, companyId: context.companyId });
}

export async function getStore(
  context: TenantContext,
  storeId: string,
  deps: StoreServiceDeps = defaultStoreDeps,
): Promise<Store> {
  assertPermission(context, "reports:read");

  const store = await deps.stores.findById({ companyId: context.companyId, storeId });
  if (!store) throw new StoreServiceError("NOT_FOUND", "Store not found", 404);
  return store;
}

export async function createStore(
  context: TenantContext,
  input: CreateStoreInput,
  deps: StoreServiceDeps = defaultStoreDeps,
): Promise<StoreCreationResult> {
  assertPermission(context, "stores:write");
  // The tenant comes only from the verified session context.
  return deps.stores.create({ companyId: context.companyId, ...input });
}

export async function updateStore(
  context: TenantContext,
  storeId: string,
  input: UpdateStoreInput,
  deps: StoreServiceDeps = defaultStoreDeps,
): Promise<Store> {
  assertPermission(context, "stores:write");

  const store = await deps.stores.update({ companyId: context.companyId, storeId, ...input });
  if (!store) throw new StoreServiceError("NOT_FOUND", "Store not found", 404);
  return store;
}
