import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { requireConfig } from "@/lib/config/env";

// Reuse the client across serverless invocations in the same process.
// It is created lazily so configuration-free routes (health, DEMO pages) still work.
const globalForPrisma = globalThis as typeof globalThis & {
  storescanPrisma?: PrismaClient;
};

export function getPrisma(): PrismaClient {
  if (!globalForPrisma.storescanPrisma) {
    const adapter = new PrismaPg({ connectionString: requireConfig("DATABASE_URL") });
    globalForPrisma.storescanPrisma = new PrismaClient({ adapter });
  }
  return globalForPrisma.storescanPrisma;
}
