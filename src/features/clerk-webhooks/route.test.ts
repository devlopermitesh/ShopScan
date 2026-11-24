import { verifyWebhook } from "@clerk/nextjs/webhooks";
import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/webhooks/clerk/route";
import { processClerkWebhook } from "@/features/clerk-webhooks/service";

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, connection: vi.fn(async () => undefined) };
});

vi.mock("@clerk/nextjs/webhooks", () => ({
  verifyWebhook: vi.fn(),
}));

vi.mock("@/features/clerk-webhooks/service", () => ({
  processClerkWebhook: vi.fn(),
}));

const mockedVerify = vi.mocked(verifyWebhook);
const mockedProcess = vi.mocked(processClerkWebhook);

const verifiedEvent = {
  object: "event",
  type: "organization.created",
  data: { id: "org_1", name: "Acme" },
  timestamp: 1700000000,
  instance_id: "ins_1",
};

const normalizedEvent = {
  type: verifiedEvent.type,
  data: verifiedEvent.data,
  timestamp: verifiedEvent.timestamp,
  instanceId: verifiedEvent.instance_id,
};

function makeRequest(headers: Record<string, string> = {}): NextRequest {
  return new Request("https://example.com/api/webhooks/clerk", {
    method: "POST",
    headers: {
      "svix-id": "msg_123",
      "svix-timestamp": "1700000000",
      "svix-signature": "v1,test",
      ...headers,
    },
    body: "{}",
  }) as NextRequest;
}

describe("POST /api/webhooks/clerk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects a delivery without a svix-id before verification", async () => {
    const request = new Request("https://example.com/api/webhooks/clerk", {
      method: "POST",
      body: "{}",
    }) as NextRequest;

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("BAD_REQUEST");
    expect(mockedVerify).not.toHaveBeenCalled();
  });

  it("rejects an invalid signature without touching the service", async () => {
    mockedVerify.mockRejectedValueOnce(new Error("bad signature"));

    const response = await POST(makeRequest());
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.message).toBe("Invalid webhook signature or payload");
    expect(mockedProcess).not.toHaveBeenCalled();
  });

  it("normalizes the verified event and passes the svix-id as a delivery reference", async () => {
    mockedVerify.mockResolvedValueOnce(verifiedEvent as never);
    mockedProcess.mockResolvedValueOnce({ status: "processed" });

    const response = await POST(makeRequest({ "svix-id": "msg_456" }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ received: true, status: "processed" });
    expect(mockedProcess).toHaveBeenCalledWith({
      event: normalizedEvent,
      providerEventId: "msg_456",
    });
  });

  it("returns 500 when processing fails", async () => {
    mockedVerify.mockResolvedValueOnce(verifiedEvent as never);
    mockedProcess.mockRejectedValueOnce(new Error("database down"));

    const response = await POST(makeRequest());
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(body.error.code).toBe("INTERNAL");
  });
});
