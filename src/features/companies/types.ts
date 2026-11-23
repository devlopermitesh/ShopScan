import type { Company } from "@/generated/prisma/client";

export type { Company };

export interface CompanyRepository {
  findByClerkOrgId(clerkOrgId: string): Promise<Company | null>;
  upsert(input: { clerkOrgId: string; name: string }): Promise<Company>;
}
