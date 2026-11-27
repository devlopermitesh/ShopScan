import type { Prisma } from "@/generated/prisma/client";

/** Serialize plan, entitlement, and store creation writes for this company. */
export async function lockCompany(tx: Prisma.TransactionClient, companyId: string) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${"billing:" + companyId}, 0))::text`;
}
