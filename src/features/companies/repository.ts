import { Prisma } from "@/generated/prisma/client";
import { subscriptionAccessSelect } from "@/features/billing/access";
import { ensureDefaultChannels } from "@/features/channels/repository";
import { getPrisma } from "@/lib/db/client";
import type { CompanyRepository, CompanyWithSubscription } from "./types";

const include = { subscription: { select: subscriptionAccessSelect } } as const;

function findByClerkOrgId(clerkOrgId: string): Promise<CompanyWithSubscription | null> {
  return getPrisma().company.findUnique({ where: { clerkOrgId }, include });
}

export const prismaCompanyRepository: CompanyRepository = {
  findByClerkOrgId,

  async upsert({ clerkOrgId, name }) {
    try {
      return await getPrisma().$transaction(async (tx) => {
        const company = await tx.company.upsert({
          where: { clerkOrgId },
          create: { clerkOrgId, name },
          update: {},
          include,
        });
        await ensureDefaultChannels(company.id, tx);
        return company;
      });
    } catch (error) {
      // Clerk's webhook and the first signed-in request can provision the same company.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const company = await findByClerkOrgId(clerkOrgId);
        if (company) {
          await ensureDefaultChannels(company.id);
          return company;
        }
      }
      throw error;
    }
  },
};
