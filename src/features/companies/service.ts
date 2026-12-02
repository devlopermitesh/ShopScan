import { prismaCompanyRepository } from "./repository";
import type { CompanyRepository, CompanyWithSubscription } from "./types";

export interface CompanyServiceDeps {
  companies: CompanyRepository;
}

export const defaultCompanyDeps: CompanyServiceDeps = {
  companies: prismaCompanyRepository,
};

/**
 * Resolve the app Company for a verified Clerk organization. Idempotent by the
 * unique `clerkOrgId` constraint. The trusted orgId comes from the session only.
 */
export async function ensureCompanyForOrg(
  input: { orgId: string; suggestedName?: string | null },
  deps: CompanyServiceDeps = defaultCompanyDeps,
): Promise<CompanyWithSubscription> {
  const existing = await deps.companies.findByClerkOrgId(input.orgId);
  if (existing) return existing;

  const name = input.suggestedName?.trim() || `Organization ${input.orgId}`;

  return deps.companies.upsert({
    clerkOrgId: input.orgId,
    name,
  });
}
