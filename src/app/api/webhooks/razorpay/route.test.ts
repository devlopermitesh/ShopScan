import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const { store, process, after } = vi.hoisted(() => ({
  store: vi.fn(),
  process: vi.fn(),
  after: vi.fn(),
}));
vi.mock("next/server", () => ({ connection: async () => undefined, after }));
vi.mock("@/features/billing/razorpay", () => ({
  getTestRazorpayConfig: () => ({ webhookSecret: "secret-for-tests" }),
}));
vi.mock("@/features/billing/razorpay-inbox", () => ({
  storeRazorpayEvent: store,
  processRazorpayEvent: process,
}));

const body =
  '{ "event": "subscription.authenticated", "created_at": 100, "payload": { "subscription": { "entity": { "id": "sub_Test", "plan_id": "plan_Test", "status": "authenticated" } } } }\n';
const signature = createHmac("sha256", "secret-for-tests").update(body).digest("hex");
function request(signed = signature) {
  return new Request("https://storescan.example/api/webhooks/razorpay", {
    method: "POST",
    body,
    headers: { "X-Razorpay-Signature": signed, "X-Razorpay-Event-Id": "evt_Test" },
  });
}

describe("Razorpay webhook route", () => {
  beforeEach(() => vi.resetAllMocks());

  it("rejects a bad signature before saving anything", async () => {
    expect((await POST(request("a".repeat(64)))).status).toBe(400);
    expect(store).not.toHaveBeenCalled();
  });

  it("acknowledges a durable receipt before processing", async () => {
    store.mockResolvedValueOnce("inbox_1");
    const response = await POST(request());
    expect(response.status).toBe(200);
    expect(store).toHaveBeenCalledWith(
      "evt_Test",
      expect.objectContaining({
        subscription: expect.objectContaining({ event: "subscription.authenticated" }),
      }),
    );
    expect(process).not.toHaveBeenCalled();
    await after.mock.calls[0][0]();
    expect(process).toHaveBeenCalledWith("inbox_1");
  });

  it("acknowledges completed duplicates without rescheduling processing", async () => {
    store.mockResolvedValueOnce(null);
    expect((await POST(request())).status).toBe(200);
    expect(after).not.toHaveBeenCalled();
  });

  it("returns a retryable error when the receipt could not be committed", async () => {
    store.mockRejectedValueOnce(new Error("database unavailable"));
    expect((await POST(request())).status).toBe(500);
    expect(after).not.toHaveBeenCalled();
  });
});
