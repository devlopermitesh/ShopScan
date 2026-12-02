import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Company, Plan } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/client";
import { prismaStoreRepository } from "./repository";

// Run only against an isolated test database with migrations applied:
//   RUN_DB_TESTS=1 npm test
const enabled = process.env.RUN_DB_TESTS === "1";
const suffix = `it-${Date.now()}`;

describe.skipIf(!enabled)("store repository tenant isolation (database)", () => {
  let companyA: Company;
  let companyB: Company;
  let plan: Plan;

  beforeEach(async () => {
    const prisma = getPrisma();
    companyA = await prisma.company.create({
      data: { clerkOrgId: `${suffix}-a`, name: "Integration tenant A" },
    });
    companyB = await prisma.company.create({
      data: { clerkOrgId: `${suffix}-b`, name: "Integration tenant B" },
    });
    plan = await prisma.plan.create({
      data: {
        code: `store-${suffix}`,
        name: "Store limits test",
        capabilities: { limits: { stores: 2 }, features: { customChannels: false } },
      },
    });
    await prisma.subscription.create({
      data: { companyId: companyA.id, planId: plan.id, status: "ACTIVE" },
    });
  });

  afterEach(async () => {
    const prisma = getPrisma();
    const companyIds = [companyA.id, companyB.id];
    // Restrictive FKs protect printed-code history; test cleanup must reverse order.
    await prisma.scanDaily.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.scan.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.qRCode.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.channel.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.store.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.subscription.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.plan.delete({ where: { id: plan.id } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
  });

  it("allows only one concurrent create when there is a single store slot left", async () => {
    await prismaStoreRepository.create({ companyId: companyA.id, name: "Ghansoli" });
    const results = await Promise.allSettled([
      prismaStoreRepository.create({ companyId: companyA.id, name: "Powai" }),
      prismaStoreRepository.create({ companyId: companyA.id, name: "Thane" }),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results).toContainEqual(
      expect.objectContaining({
        status: "rejected",
        reason: expect.objectContaining({ code: "STORE_LIMIT_REACHED" }),
      }),
    );
    expect(await getPrisma().qRCode.count({ where: { companyId: companyA.id } })).toBe(0);
  }, 30_000);

  it("rejects new stores after a plan lapses without creating QR codes", async () => {
    await prismaStoreRepository.create({ companyId: companyA.id, name: "Ghansoli" });
    await getPrisma().subscription.update({
      where: { companyId: companyA.id },
      data: { status: "EXPIRED" },
    });
    await expect(
      prismaStoreRepository.create({ companyId: companyA.id, name: "Bandra" }),
    ).rejects.toMatchObject({ status: 402 });
    expect(await getPrisma().qRCode.count({ where: { companyId: companyA.id } })).toBe(0);
  });

  it("creates a store without QRs and does not expose company A's store to company B", async () => {
    const { store, qrCodes } = await prismaStoreRepository.create({
      companyId: companyA.id,
      name: "Ghansoli",
      city: "Navi Mumbai",
    });

    expect(qrCodes).toHaveLength(0);
    expect(
      await prismaStoreRepository.findById({ companyId: companyA.id, storeId: store.id }),
    ).not.toBeNull();
    expect(
      await prismaStoreRepository.findById({ companyId: companyB.id, storeId: store.id }),
    ).toBeNull();

    const listA = await prismaStoreRepository.list({
      companyId: companyA.id,
      sort: "recent",
      limit: 20,
    });
    const listB = await prismaStoreRepository.list({
      companyId: companyB.id,
      sort: "recent",
      limit: 20,
    });
    expect(listA.items.map((item) => item.id)).toContain(store.id);
    expect(listB.items).toEqual([]);

    expect(
      await prismaStoreRepository.update({
        companyId: companyB.id,
        storeId: store.id,
        name: "Stolen",
      }),
    ).toBeNull();
  });
});
