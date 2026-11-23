import { getPrisma } from "@/lib/db/client";
import type { Company, CompanyRepository } from "./types";

export const prismaCompanyRepository: CompanyRepository = {
  findByClerkOrgId(clerkOrgId: string): Promise<Company | null> {
    return getPrisma().company.findUnique({ where: { clerkOrgId } });
  },

  upsert({ clerkOrgId, name }): Promise<Company> {
    return getPrisma().company.upsert({
      where: { clerkOrgId },
      create: { clerkOrgId, name },
      update: {},
    });
  },
};
