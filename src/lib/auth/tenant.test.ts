import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionContext } from "./session";
import { getTenant } from "./tenant";

const mocks = vi.hoisted(() => ({
  session: vi.fn<() => Promise<SessionContext | null>>(),
  memberships: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: async () => ({ users: { getOrganizationMembershipList: mocks.memberships } }),
}));
vi.mock("./session", () => ({ getSessionContext: mocks.session }));

const session: SessionContext = {
  userId: "user_test",
  orgId: "org_test",
  orgRole: "org:admin",
  orgSlug: "old-name",
};

const membership = {
  role: "org:member",
  organization: { id: "org_test", name: "Example Shop", slug: "example-shop" },
};

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(session);
  mocks.memberships.mockResolvedValue({ totalCount: 1, data: [membership] });
});

describe("tenant lookup", () => {
  it("skips Clerk's membership API for signed-out users", async () => {
    mocks.session.mockResolvedValue(null);
    expect(await getTenant()).toEqual({ status: "signed-out" });
    expect(mocks.memberships).not.toHaveBeenCalled();
  });

  it("returns no company when the user has no membership", async () => {
    mocks.memberships.mockResolvedValue({ totalCount: 0, data: [] });
    expect(await getTenant()).toEqual({ status: "no-company" });
  });

  it.each([null, "org_stale"])(
    "activates only the verified membership when the session has %s",
    async (orgId) => {
      mocks.session.mockResolvedValue({ ...session, orgId });
      expect(await getTenant()).toEqual({ status: "activation-required", companyId: "org_test" });
      expect(mocks.memberships).toHaveBeenCalledWith({ userId: session.userId, limit: 2 });
    },
  );

  it("uses the current membership role and organization name", async () => {
    expect(await getTenant()).toEqual({
      status: "ready",
      companyName: "Example Shop",
      session: { ...session, orgRole: "org:member", orgSlug: "example-shop" },
    });
  });

  it("fails closed when membership lookup fails", async () => {
    mocks.memberships.mockRejectedValue(new Error("Clerk is unavailable"));
    expect(await getTenant()).toEqual({ status: "unavailable" });
  });
});
