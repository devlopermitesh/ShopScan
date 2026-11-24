import { describe, expect, it } from "vitest";
import { buildProviderEventKey, clerkEventFingerprint } from "./idempotency";
import type { ClerkWebhookEventInput } from "./types";

const baseEvent: ClerkWebhookEventInput = {
  type: "organization.created",
  data: { id: "org_1", name: "Acme Stores" },
  timestamp: 1700000000,
  instanceId: "ins_1",
};

describe("clerkEventFingerprint", () => {
  it("is stable when signed JSON object keys are reordered", () => {
    const reordered: ClerkWebhookEventInput = {
      instanceId: "ins_1",
      data: { name: "Acme Stores", id: "org_1" },
      type: "organization.created",
      timestamp: 1700000000,
    };

    expect(clerkEventFingerprint(reordered)).toBe(clerkEventFingerprint(baseEvent));
    expect(buildProviderEventKey(reordered)).toBe(buildProviderEventKey(baseEvent));
    expect(buildProviderEventKey(baseEvent)).toMatch(/^clerk:[a-f0-9]{64}$/);
  });

  it("changes when the signed timestamp changes", () => {
    expect(clerkEventFingerprint({ ...baseEvent, timestamp: 1700000001 })).not.toBe(
      clerkEventFingerprint(baseEvent),
    );
  });

  it("changes when the Clerk instance changes", () => {
    expect(clerkEventFingerprint({ ...baseEvent, instanceId: "ins_2" })).not.toBe(
      clerkEventFingerprint(baseEvent),
    );
  });

  it("changes when the event type or payload changes", () => {
    expect(clerkEventFingerprint({ ...baseEvent, type: "organization.updated" })).not.toBe(
      clerkEventFingerprint(baseEvent),
    );
    expect(
      clerkEventFingerprint({
        ...baseEvent,
        data: { id: "org_1", name: "Renamed Stores" },
      }),
    ).not.toBe(clerkEventFingerprint(baseEvent));
  });
});
