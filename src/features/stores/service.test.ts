import { describe, expect, it } from "vitest";
import type { Permission } from "@/features/auth/permissions";
import type { Company } from "@/features/companies/types";
import { createDefaultQrRows } from "@/features/qr/defaults";
import type { QRCode } from "@/generated/prisma/client";
import type { TenantContext } from "@/lib/auth/context";
import type { CreateStoreInput, ListStoresQuery } from "./schemas";
import { createStore, getStore, listStores, StoreServiceError, updateStore } from "./service";
import type { Store, StoreRepository } from "./types";

function makeCompany(id: string): Company {
  return {
    id,
    clerkOrgId: `org_${id}`,
    name: `Company ${id}`,
    reportEmail: null,
    qrChannels: ["INSTAGRAM", "FACEBOOK", "GOOGLE_REVIEW", "WEBSITE"],
    timezone: "Asia/Kolkata",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
}

function makeContext(id: string, permissions: readonly Permission[]): TenantContext {
  return {
    userId: "user_1",
    orgId: `org_${id}`,
    orgRole: "org:admin",
    orgSlug: null,
    companyId: id,
    company: makeCompany(id),
    permissions,
  };
}

const owner = () => makeContext("company-a", ["stores:write", "reports:read"]);
const outsider = () => makeContext("company-b", ["stores:write", "reports:read"]);

function makeStore(companyId: string, id = "store-1"): Store {
  return {
    id,
    companyId,
    name: "Ghansoli",
    city: "Navi Mumbai",
    isActive: true,
    deletedAt: null,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
}

function fakeRepository(initial: Store[] = []) {
  const stores = new Map(initial.map((store) => [`${store.companyId}:${store.id}`, store]));
  const calls: Array<{ method: string; companyId: string; payload?: unknown }> = [];

  const repository: StoreRepository = {
    async list(params) {
      calls.push({ method: "list", companyId: params.companyId, payload: params });
      return { items: [], nextCursor: null };
    },
    async findById({ companyId, storeId }) {
      calls.push({ method: "findById", companyId, payload: { storeId } });
      return stores.get(`${companyId}:${storeId}`) ?? null;
    },
    async create(params) {
      calls.push({ method: "create", companyId: params.companyId, payload: params });
      const store = makeStore(params.companyId, "new-store");
      store.name = params.name;
      store.city = params.city ?? null;
      stores.set(`${store.companyId}:${store.id}`, store);

      const qrCodes: QRCode[] = createDefaultQrRows({
        companyId: params.companyId,
        storeId: store.id,
      }).map((row, index) => ({
        ...row,
        id: `qr-${index}`,
        status: row.status ?? "ACTIVE",
        createdAt: new Date("2026-01-01T00:00:00Z"),
        updatedAt: new Date("2026-01-01T00:00:00Z"),
      }));

      return { store, qrCodes };
    },
    async update(params) {
      calls.push({ method: "update", companyId: params.companyId, payload: params });
      const key = `${params.companyId}:${params.storeId}`;
      const existing = stores.get(key);
      if (!existing) return null;
      const updated = { ...existing, ...(params.name ? { name: params.name } : {}) };
      stores.set(key, updated);
      return updated;
    },
  };

  return { repository, calls };
}

const deps = (repository: StoreRepository) => ({ stores: repository });
const listQuery: ListStoresQuery = { sort: "recent", limit: 20 };

describe("store service tenant isolation", () => {
  it("creates a store using only the session-derived companyId", async () => {
    const { repository, calls } = fakeRepository();
    const input = { name: "Powai", city: "Mumbai" } as CreateStoreInput;

    const result = await createStore(owner(), input, deps(repository));

    expect(result.store.companyId).toBe("company-a");
    expect(result.qrCodes).toHaveLength(4);
    expect(calls[0]).toMatchObject({ method: "create", companyId: "company-a" });
    expect(calls[0]?.payload).toEqual({ companyId: "company-a", ...input });
  });

  it("cannot read a store belonging to another company", async () => {
    const { repository } = fakeRepository([makeStore("company-a")]);

    await expect(getStore(outsider(), "store-1", deps(repository))).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });

  it("cannot update a store belonging to another company", async () => {
    const { repository } = fakeRepository([makeStore("company-a")]);

    await expect(
      updateStore(outsider(), "store-1", { name: "Renamed" }, deps(repository)),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });

  it("scopes list queries to the resolved company", async () => {
    const { repository, calls } = fakeRepository();

    await listStores(owner(), listQuery, deps(repository));

    expect(calls[0]).toMatchObject({ method: "list", companyId: "company-a" });
  });

  it("enforces permissions even when called directly", async () => {
    const { repository } = fakeRepository();
    const viewer = makeContext("company-a", ["reports:read", "links:read"]);

    await expect(createStore(viewer, { name: "Powai" }, deps(repository))).rejects.toBeInstanceOf(
      StoreServiceError,
    );

    await expect(
      listStores(makeContext("company-a", []), listQuery, deps(repository)),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });
  });
});
