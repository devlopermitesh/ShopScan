import { hasAccess, subscriptionAccessSelect } from "@/features/billing/access";
import { lockCompany } from "@/features/billing/company-lock";
import { createDefaultQrRows } from "@/features/qr/defaults";
import { getPrisma } from "@/lib/db/client";
import { StoreServiceError } from "./errors";
import {
  InvalidCursorError,
  type ListStoresParams,
  type Store,
  type StoreCreationResult,
  type StoreListResult,
  type StoreRepository,
} from "./types";

function findStore(companyId: string, storeId: string): Promise<Store | null> {
  // Always query by both IDs; cross-tenant and soft-deleted rows look absent.
  return getPrisma().store.findFirst({
    where: { id: storeId, companyId, deletedAt: null },
  });
}

export const prismaStoreRepository: StoreRepository = {
  async list(params: ListStoresParams): Promise<StoreListResult> {
    const prisma = getPrisma();

    let cursorId: string | undefined;
    if (params.cursor) {
      const cursorRow = await prisma.store.findFirst({
        where: { id: params.cursor, companyId: params.companyId, deletedAt: null },
        select: { id: true },
      });
      if (!cursorRow) throw new InvalidCursorError();
      cursorId = cursorRow.id;
    }

    const rows = await prisma.store.findMany({
      where: {
        companyId: params.companyId,
        deletedAt: null,
        ...(params.search
          ? { name: { contains: params.search, mode: "insensitive" as const } }
          : {}),
      },
      orderBy:
        params.sort === "name"
          ? [{ name: "asc" as const }, { id: "asc" as const }]
          : [{ createdAt: "desc" as const }, { id: "desc" as const }],
      take: params.limit + 1,
      ...(cursorId ? { cursor: { id: cursorId }, skip: 1 } : {}),
    });

    const hasMore = rows.length > params.limit;
    const items = hasMore ? rows.slice(0, params.limit) : rows;
    return { items, nextCursor: hasMore ? (items.at(-1)?.id ?? null) : null };
  },

  findById({ companyId, storeId }): Promise<Store | null> {
    return findStore(companyId, storeId);
  },

  async create({ companyId, name, city }): Promise<StoreCreationResult> {
    const prisma = getPrisma();
    return prisma.$transaction(async (tx) => {
      await lockCompany(tx, companyId);
      const company = await tx.company.findUniqueOrThrow({
        where: { id: companyId },
        select: { qrChannels: true, subscription: { select: subscriptionAccessSelect } },
      });
      if (!company.subscription || !hasAccess(company)) {
        throw new StoreServiceError("SUBSCRIPTION_REQUIRED", "Choose a plan to add stores", 402);
      }
      const storeCount = await tx.store.count({ where: { companyId, deletedAt: null } });
      if (storeCount >= company.subscription.plan.storeLimit) {
        throw new StoreServiceError(
          "STORE_LIMIT_REACHED",
          "Your plan's store limit is reached",
          409,
        );
      }
      const store = await tx.store.create({ data: { companyId, name, city } });
      const qrCodes = await tx.qRCode.createManyAndReturn({
        data: createDefaultQrRows({ companyId, storeId: store.id, channels: company.qrChannels }),
      });
      return { store, qrCodes };
    });
  },

  async update({ companyId, storeId, name, city, isActive }): Promise<Store | null> {
    const result = await getPrisma().store.updateMany({
      where: { id: storeId, companyId, deletedAt: null },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(city !== undefined ? { city } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    if (result.count === 0) return null;
    return findStore(companyId, storeId);
  },
};
