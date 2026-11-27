import { describe, expect, it, vi } from "vitest";
import { cancelSubscription, subscribe } from "./checkout";

describe("billing role check", () => {
  it("forbids members from creating and canceling subscriptions even if local permissions are stale", async () => {
    const context = {
      companyId: "company_test",
      orgRole: "org:member",
      permissions: ["billing:manage"],
    };
    const provider = vi.fn();
    await expect(subscribe(context, "plan_1", provider)).rejects.toMatchObject({ status: 403 });
    await expect(cancelSubscription(context, provider)).rejects.toMatchObject({ status: 403 });
    expect(provider).not.toHaveBeenCalled();
  });
});
