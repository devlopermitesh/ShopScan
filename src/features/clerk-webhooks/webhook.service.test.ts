import { describe, expect, it, vi } from "vitest";
import { InvalidClerkWebhookEventError } from "./errors";
import { buildProviderEventKey } from "./idempotency";
import { processClerkWebhook } from "./service";
import type {
  ClerkWebhookCompanyRepository,
  ClerkWebhookInboxRepository,
  WebhookInboxRecord,
} from "./types";

const organizationCreated = {
  type: "organization.created",
  data: { id: "org_1", name: "Acme Stores" },
  timestamp: 1700000000,
  instanceId: "ins_1",
};
const organizationCreatedKey = buildProviderEventKey(organizationCreated);

function makeRecord(overrides: Partial<WebhookInboxRecord> = {}): WebhookInboxRecord {
  return {
    id: "inbox_1",
    providerEventId: organizationCreatedKey,
    deliveryId: "msg_1",
    state: "PENDING",
    eventType: organizationCreated.type,
    receivedAt: new Date("2026-11-24T00:00:00Z"),
    processedAt: null,
    errorMessage: null,
    ...overrides,
  };
}

function makeDeps() {
  const inbox: ClerkWebhookInboxRepository = {
    findByProviderEventId: vi.fn(async () => null),
    createPending: vi.fn(async (input) =>
      makeRecord({
        providerEventId: input.providerEventId,
        deliveryId: input.deliveryId,
        eventType: input.eventType,
      }),
    ),
    markProcessed: vi.fn(async () => undefined),
    markFailed: vi.fn(async () => undefined),
  };
  const companies: ClerkWebhookCompanyRepository = {
    upsertFromOrganization: vi.fn(async () => undefined),
  };
  return { inbox, companies, deps: { inbox, companies } };
}

describe("processClerkWebhook", () => {
  it("upserts the Company and records the payload fingerprint", async () => {
    const { deps, inbox, companies } = makeDeps();

    const result = await processClerkWebhook(
      {
        event: organizationCreated,
        providerEventId: "msg_1",
      },
      deps,
    );

    expect(result).toEqual({ status: "processed" });
    expect(inbox.findByProviderEventId).toHaveBeenCalledWith(organizationCreatedKey);
    expect(inbox.createPending).toHaveBeenCalledWith({
      providerEventId: organizationCreatedKey,
      eventType: "organization.created",
      deliveryId: "msg_1",
      payload: { type: "organization.created", orgId: "org_1", deliveryId: "msg_1" },
    });
    expect(companies.upsertFromOrganization).toHaveBeenCalledWith({
      clerkOrgId: "org_1",
      name: "Acme Stores",
    });
    expect(inbox.markProcessed).toHaveBeenCalledWith("inbox_1");
  });

  it("detects a replay that arrives with a new svix-id", async () => {
    const { deps, inbox, companies } = makeDeps();
    vi.mocked(inbox.findByProviderEventId).mockResolvedValueOnce(
      makeRecord({ state: "PROCESSED", deliveryId: "msg_1", processedAt: new Date() }),
    );

    const result = await processClerkWebhook(
      {
        event: organizationCreated,
        providerEventId: "msg_resend_with_new_svix_id",
      },
      deps,
    );

    expect(result).toEqual({ status: "duplicate" });
    expect(inbox.findByProviderEventId).toHaveBeenCalledWith(organizationCreatedKey);
    expect(inbox.findByProviderEventId).not.toHaveBeenCalledWith(
      "clerk:msg_resend_with_new_svix_id",
    );
    expect(inbox.createPending).not.toHaveBeenCalled();
    expect(companies.upsertFromOrganization).not.toHaveBeenCalled();
  });

  it("retries an event previously marked failed", async () => {
    const { deps, inbox, companies } = makeDeps();
    vi.mocked(inbox.findByProviderEventId).mockResolvedValueOnce(
      makeRecord({ state: "FAILED", errorMessage: "previous failure" }),
    );

    const result = await processClerkWebhook(
      {
        event: organizationCreated,
        providerEventId: "msg_retry",
      },
      deps,
    );

    expect(result).toEqual({ status: "processed" });
    expect(inbox.findByProviderEventId).toHaveBeenCalledWith(organizationCreatedKey);
    expect(inbox.createPending).not.toHaveBeenCalled();
    expect(companies.upsertFromOrganization).toHaveBeenCalledOnce();
  });

  it("skips a concurrent claim after the other delivery has completed", async () => {
    const { deps, inbox, companies } = makeDeps();
    vi.mocked(inbox.createPending).mockResolvedValueOnce(null);
    vi.mocked(inbox.findByProviderEventId)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(makeRecord({ state: "PROCESSED", processedAt: new Date() }));

    const result = await processClerkWebhook(
      {
        event: organizationCreated,
        providerEventId: "msg_1",
      },
      deps,
    );

    expect(result).toEqual({ status: "duplicate" });
    expect(inbox.createPending).toHaveBeenCalledWith(
      expect.objectContaining({
        providerEventId: organizationCreatedKey,
        deliveryId: "msg_1",
      }),
    );
    expect(companies.upsertFromOrganization).not.toHaveBeenCalled();
  });

  it("processes a PENDING delivery left by a crash after inbox insertion", async () => {
    const { deps, inbox, companies } = makeDeps();
    vi.mocked(inbox.findByProviderEventId).mockResolvedValueOnce(makeRecord());

    await expect(
      processClerkWebhook({ event: organizationCreated, providerEventId: "msg_retry" }, deps),
    ).resolves.toEqual({ status: "processed" });
    expect(inbox.createPending).not.toHaveBeenCalled();
    expect(companies.upsertFromOrganization).toHaveBeenCalledOnce();
    expect(inbox.markProcessed).toHaveBeenCalledWith("inbox_1");
  });

  it("marks failed events so Clerk can retry", async () => {
    const { deps, inbox, companies } = makeDeps();
    vi.mocked(companies.upsertFromOrganization).mockRejectedValueOnce(new Error("database down"));

    await expect(
      processClerkWebhook({ event: organizationCreated, providerEventId: "msg_1" }, deps),
    ).rejects.toThrow("database down");

    expect(inbox.markFailed).toHaveBeenCalledWith("inbox_1", "database down");
    expect(inbox.markProcessed).not.toHaveBeenCalled();
  });

  it("rejects a malformed handled payload before opening an inbox record", async () => {
    const { deps, inbox } = makeDeps();

    await expect(
      processClerkWebhook(
        {
          event: { type: "organization.created", data: { id: "org_1" } },
          providerEventId: "msg_1",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(InvalidClerkWebhookEventError);

    expect(inbox.findByProviderEventId).not.toHaveBeenCalled();
  });

  it("acknowledges unrelated or non-destructive events without company writes", async () => {
    const { deps, inbox, companies } = makeDeps();

    const result = await processClerkWebhook(
      {
        event: { type: "organization.deleted", data: { id: "org_1", deleted: true } },
        providerEventId: "msg_2",
      },
      deps,
    );

    expect(result).toEqual({ status: "ignored" });
    expect(companies.upsertFromOrganization).not.toHaveBeenCalled();
    expect(inbox.markProcessed).toHaveBeenCalledWith("inbox_1");
  });

  it("uses the nested organization from membership events", async () => {
    const { deps, companies } = makeDeps();

    const result = await processClerkWebhook(
      {
        event: {
          type: "organizationMembership.created",
          data: { id: "membership_1", organization: { id: "org_2", name: "Membership Org" } },
        },
        providerEventId: "msg_3",
      },
      deps,
    );

    expect(result).toEqual({ status: "processed" });
    expect(companies.upsertFromOrganization).toHaveBeenCalledWith({
      clerkOrgId: "org_2",
      name: "Membership Org",
    });
  });
});
