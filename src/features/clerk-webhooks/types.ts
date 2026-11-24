export type WebhookInboxState = "PENDING" | "PROCESSED" | "FAILED";

export interface ClerkWebhookEventInput {
  type: string;
  data: unknown;
  /** Signed event timestamp; included in the idempotency fingerprint. */
  timestamp?: number;
  /** Clerk instance identifier from the verified event. */
  instanceId?: string;
}

export interface WebhookInboxRecord {
  id: string;
  providerEventId: string;
  /** Raw svix-id of the first delivery that claimed this logical event. */
  deliveryId: string | null;
  state: WebhookInboxState;
  eventType: string;
  receivedAt: Date;
  processedAt: Date | null;
  errorMessage: string | null;
}

export interface CreateWebhookInboxInput {
  providerEventId: string;
  eventType: string;
  deliveryId: string;
  payload: Record<string, unknown>;
}

export interface ClerkWebhookInboxRepository {
  findByProviderEventId(providerEventId: string): Promise<WebhookInboxRecord | null>;
  /** Returns null when another invocation already claimed this provider event ID. */
  createPending(input: CreateWebhookInboxInput): Promise<WebhookInboxRecord | null>;
  resetPending(id: string): Promise<void>;
  markProcessed(id: string): Promise<void>;
  markFailed(id: string, errorMessage: string): Promise<void>;
}

export interface CompanyFromClerkInput {
  clerkOrgId: string;
  name: string;
}

export interface ClerkWebhookCompanyRepository {
  upsertFromOrganization(input: CompanyFromClerkInput): Promise<void>;
}
