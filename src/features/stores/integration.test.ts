import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Company } from "@/features/companies/types";
import { getPrisma } from "@/lib/db/client";
import { prismaStoreRepository } from "./repository";

// Run ONLY against an isolated development Neon branch with migrations applied:
//   RUN_DB_TESTS=1 npm test
const enabled = process.env.RUN_DB_TESTS === "1";
const suffix = `it-${Date.now()}`;

describe.skipIf(!enabled)("store repository tenant isolation (database)", () => {
  let companyA: Company;
  let companyB: Company;

  beforeAll(async () => {
    const prisma = getPrisma();
    companyA = await prisma.company.create({
      data: { clerkOrgId: `${suffix}-a`, name: "Integration tenant A" },
    });
    companyB = await prisma.company.create({
      data: { clerkOrgId: `${suffix}-b`, name: "Integration tenant B" },
    });
  });

  afterAll(async () => {
    const prisma = getPrisma();
    const companyIds = [companyA.id, companyB.id];
    // Restrictive FKs protect printed-code history; test cleanup must reverse order.
    await prisma.scanDaily.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.scan.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.qRCode.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.store.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
  });

  it("creates four default QRs and does not expose company A's store to company B", async () => {
    const { store, qrCodes } = await prismaStoreRepository.create({
      companyId: companyA.id,
      name: "Ghansoli",
      city: "Navi Mumbai",
    });

    expect(qrCodes).toHaveLength(4);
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
