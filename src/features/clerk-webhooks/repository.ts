import { Prisma } from "@/generated/prisma/client";
import { ensureDefaultChannels } from "@/features/channels/repository";
import { getPrisma } from "@/lib/db/client";
import type {
  ClerkWebhookCompanyRepository,
  ClerkWebhookInboxRepository,
  WebhookInboxRecord,
} from "./types";

function toInboxRecord(row: {
  id: string;
  providerEventId: string;
  providerSubId: string | null;
  state: string;
  eventType: string;
  receivedAt: Date;
  processedAt: Date | null;
  errorMessage: string | null;
}): WebhookInboxRecord {
  return {
    id: row.id,
    providerEventId: row.providerEventId,
    deliveryId: row.providerSubId,
    state: row.state as WebhookInboxRecord["state"],
    eventType: row.eventType,
    receivedAt: row.receivedAt,
    processedAt: row.processedAt,
    errorMessage: row.errorMessage,
  };
}

/**
 * `PaymentEvent` is used as the shared webhook inbox for both providers. Clerk
 * rows have `provider: "clerk"` and `clerk:`-prefixed payload-fingerprint keys,
 * so they cannot collide with Razorpay IDs. The raw svix-id is kept in
 * `providerSubId` as a delivery reference. A generic WebhookEvent model can
 * replace this in a reviewed migration without changing the service contract.
 */
export const prismaClerkWebhookInboxRepository: ClerkWebhookInboxRepository = {
  async findByProviderEventId(providerEventId) {
    const row = await getPrisma().paymentEvent.findUnique({ where: { providerEventId } });
    return row ? toInboxRecord(row) : null;
  },

  async createPending(input) {
    try {
      const row = await getPrisma().paymentEvent.create({
        data: {
          providerEventId: input.providerEventId,
          provider: "clerk",
          providerSubId: input.deliveryId,
          eventType: input.eventType,
          state: "PENDING",
          payload: input.payload as Prisma.InputJsonValue,
        },
      });
      return toInboxRecord(row);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return null;
      }
      throw error;
    }
  },

  async markProcessed(id) {
    await getPrisma().paymentEvent.update({
      where: { id },
      data: { state: "PROCESSED", processedAt: new Date(), errorMessage: null },
    });
  },

  async markFailed(id, errorMessage) {
    await getPrisma().paymentEvent.updateMany({
      where: { id, processedAt: null },
      data: { state: "FAILED", errorMessage: errorMessage.slice(0, 500) },
    });
  },
};

export const prismaClerkWebhookCompanyRepository: ClerkWebhookCompanyRepository = {
  async upsertFromOrganization({ clerkOrgId, name }) {
    await getPrisma().$transaction(async (tx) => {
      const company = await tx.company.upsert({
        where: { clerkOrgId },
        create: { clerkOrgId, name },
        update: { name },
        select: { id: true },
      });
      await ensureDefaultChannels(company.id, tx);
    });
  },
};
