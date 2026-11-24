import { buildProviderEventKey } from "./idempotency";
import {
  prismaClerkWebhookCompanyRepository,
  prismaClerkWebhookInboxRepository,
} from "./repository";
import { extractCompanyFromClerkEvent } from "./schemas";
import type {
  ClerkWebhookCompanyRepository,
  ClerkWebhookEventInput,
  ClerkWebhookInboxRepository,
  WebhookInboxRecord,
} from "./types";

export interface ClerkWebhookServiceDeps {
  inbox: ClerkWebhookInboxRepository;
  companies: ClerkWebhookCompanyRepository;
}

export const defaultClerkWebhookDeps: ClerkWebhookServiceDeps = {
  inbox: prismaClerkWebhookInboxRepository,
  companies: prismaClerkWebhookCompanyRepository,
};

export interface ProcessClerkWebhookInput {
  event: ClerkWebhookEventInput;
  /** Raw svix-id header, kept as a delivery reference only. */
  providerEventId: string;
}

export type ProcessClerkWebhookStatus = "processed" | "ignored" | "duplicate";

function redactedError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Unknown error";
  return message.slice(0, 500);
}

/**
 * Verify signature before calling this function. Idempotency uses a stable
 * fingerprint of the signed event, so a Clerk resend with a new svix-id is
 * still recognized as a duplicate. No schema change is needed.
 */
export async function processClerkWebhook(
  input: ProcessClerkWebhookInput,
  deps: ClerkWebhookServiceDeps = defaultClerkWebhookDeps,
): Promise<{ status: ProcessClerkWebhookStatus }> {
  const company = extractCompanyFromClerkEvent(input.event);
  const providerEventId = buildProviderEventKey(input.event);
  let record: WebhookInboxRecord | null = null;

  try {
    const existing = await deps.inbox.findByProviderEventId(providerEventId);
    if (existing && existing.state !== "FAILED") {
      return { status: "duplicate" };
    }

    if (existing) {
      await deps.inbox.resetPending(existing.id);
      record = existing;
    } else {
      record = await deps.inbox.createPending({
        providerEventId,
        eventType: input.event.type,
        deliveryId: input.providerEventId,
        payload: {
          type: input.event.type,
          orgId: company?.clerkOrgId ?? null,
          deliveryId: input.providerEventId,
        },
      });
      if (!record) return { status: "duplicate" };
    }

    if (company) {
      await deps.companies.upsertFromOrganization(company);
    }

    await deps.inbox.markProcessed(record.id);
    return { status: company ? "processed" : "ignored" };
  } catch (error) {
    if (record) {
      await deps.inbox.markFailed(record.id, redactedError(error));
    }
    throw error;
  }
}
