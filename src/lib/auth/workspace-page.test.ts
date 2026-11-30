import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as readProfile } from "@/app/api/v1/me/route";
import { GET as listStores } from "@/app/api/v1/stores/route";
import type { CompanyWithSubscription } from "@/features/companies/types";
import type { SessionContext } from "./session";
import { authorizeWorkspacePage } from "./workspace-page";

const mocks = vi.hoisted(() => ({
  session: vi.fn<() => Promise<SessionContext | null>>(),
  company: vi.fn<() => Promise<CompanyWithSubscription>>(),
  signedInConfig: vi.fn(() => true),
  memberships: vi.fn(),
}));

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`Redirect to ${path}`);
  },
}));
vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: async () => ({ users: { getOrganizationMembershipList: mocks.memberships } }),
}));
vi.mock("@/lib/auth/session", () => ({ getSessionContext: mocks.session }));
vi.mock("@/lib/config/env", () => ({ isClerkConfigured: mocks.signedInConfig }));
vi.mock("@/features/companies/service", () => ({
  defaultCompanyDeps: { companies: {} },
  ensureCompanyForOrg: mocks.company,
}));

const session: SessionContext = {
  userId: "user_test",
  orgId: "org_test",
  orgRole: "org:admin",
  orgSlug: "example",
};

const company: CompanyWithSubscription = {
  id: "company_test",
  clerkOrgId: "org_test",
  name: "Test",
  reportEmail: null,
  timezone: "Asia/Kolkata",
  createdAt: new Date(0),
  updatedAt: new Date(0),
  subscription: null,
};

beforeEach(() => {
  mocks.memberships.mockResolvedValue({ totalCount: 1, data: [membership("org:admin")] });
});

function membership(role: string) {
  return { role, organization: { id: "org_test", name: "Test", slug: "example" } };
}

afterEach(() => {
  vi.clearAllMocks();
  mocks.signedInConfig.mockReturnValue(true);
});

describe("dashboard and API subscription gates", () => {
  it("sends signed-out users to sign in", async () => {
    mocks.session.mockResolvedValue(null);
    await expect(authorizeWorkspacePage(null)).rejects.toThrow("Redirect to /sign-in");
  });

  it("sends users without a company to onboarding", async () => {
    mocks.session.mockResolvedValue({ ...session, orgId: null });
    mocks.memberships.mockResolvedValue({ totalCount: 0, data: [] });
    await expect(authorizeWorkspacePage(null)).rejects.toThrow("Redirect to /onboarding/company");
    expect(mocks.company).not.toHaveBeenCalled();
  });

  it("blocks multi-company accounts even with an active company", async () => {
    mocks.session.mockResolvedValue(session);
    mocks.memberships.mockResolvedValue({ totalCount: 2, data: [membership("org:admin")] });

    await expect(authorizeWorkspacePage(null)).rejects.toThrow("Redirect to /onboarding/company");
    const response = await listStores(new Request("http://localhost/api/v1/stores"));
    expect(response.status).toBe(403);
    expect(mocks.company).not.toHaveBeenCalled();
  });

  it("sends an unpaid company to the plan screen and returns 402 from protected APIs", async () => {
    mocks.session.mockResolvedValue(session);
    mocks.company.mockResolvedValue(company);
    await expect(authorizeWorkspacePage(null)).rejects.toThrow("Redirect to /app/billing/start");
    const response = await listStores(new Request("http://localhost/api/v1/stores"));
    expect(response.status).toBe(402);
    expect(await response.json()).toMatchObject({ error: { code: "SUBSCRIPTION_REQUIRED" } });
  });

  it("keeps /me available to an unpaid organization", async () => {
    mocks.session.mockResolvedValue(session);
    mocks.company.mockResolvedValue(company);
    const response = await readProfile();
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      entitlements: { hasAccess: false, status: "NONE" },
    });
  });

  it("lets an active organization enter the dashboard and still checks permissions", async () => {
    mocks.session.mockResolvedValue(session);
    mocks.memberships.mockResolvedValue({ totalCount: 1, data: [membership("org:member")] });
    mocks.company.mockResolvedValue({
      ...company,
      subscription: {
        status: "ACTIVE",
        source: "RAZORPAY",
        planId: "plan_starter",
        plan: {
          capabilities: { limits: { stores: 5 }, features: { customChannels: false } },
        },
        trialEnd: null,
        pastDueSince: null,
        currentPeriodEnd: null,
      },
    });
    await expect(authorizeWorkspacePage(null)).resolves.toMatchObject({ ok: true });
    const billing = await authorizeWorkspacePage("billing:manage");
    expect(billing.ok ? undefined : billing.response.status).toBe(403);
  });
});
