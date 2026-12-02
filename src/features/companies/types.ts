import type { Company } from "@/generated/prisma/client";
import type { SubscriptionAccess } from "@/features/billing/access";

export type { Company };

export type CompanyWithSubscription = Company & { subscription: SubscriptionAccess | null };

export interface CompanyRepository {
  findByClerkOrgId(clerkOrgId: string): Promise<CompanyWithSubscription | null>;
  upsert(input: { clerkOrgId: string; name: string }): Promise<CompanyWithSubscription>;
}
