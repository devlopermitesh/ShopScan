import { describe, expect, it } from "vitest";
import { getEntitlements } from "@/features/billing/access";
import type { CompanyWithSubscription } from "@/features/companies/types";
import type { TenantContext } from "@/lib/auth/context";
import { NO_PLAN_CAPABILITIES, parsePlanCapabilities } from "./capabilities";
import { getWorkspaceEntitlements } from "./service";

function company(
  capabilities: unknown = { limits: { stores: 25 }, features: { customChannels: true } },
  status: "ACTIVE" | "EXPIRED" = "ACTIVE",
): CompanyWithSubscription {
  return {
    id: "company-a",
    clerkOrgId: "org-a",
    name: "Company A",
    reportEmail: null,
    timezone: "Asia/Kolkata",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    subscription: {
      status,
      source: "RAZORPAY",
      trialEnd: null,
      pastDueSince: null,
      currentPeriodEnd: null,
      planId: "plan-test",
      plan: { capabilities: capabilities as never },
    },
  };
}

function context(
  permissions: readonly string[],
  capabilities?: unknown,
  status?: "ACTIVE" | "EXPIRED",
): TenantContext & { company: CompanyWithSubscription } {
  return {
    userId: "user-1",
    orgId: "org-a",
    orgRole: "org:admin",
    orgSlug: null,
    companyId: "company-a",
    company: company(capabilities, status),
    permissions: permissions as TenantContext["permissions"],
  };
}

describe("plan capabilities", () => {
  it("parses valid capabilities", () => {
    expect(
      parsePlanCapabilities({ limits: { stores: 5 }, features: { customChannels: true } }),
    ).toEqual({
      limits: { stores: 5 },
      features: { customChannels: true },
    });
  });

  it("rejects malformed capabilities instead of guessing", () => {
    expect(() => parsePlanCapabilities({ storeLimit: 5 })).toThrow("Invalid plan capabilities");
  });

  it("fails closed for a company without a plan", () => {
    expect(getEntitlements({ subscription: null }).capabilities).toEqual(NO_PLAN_CAPABILITIES);
  });
});

describe("workspace entitlements", () => {
  it("requires access, the feature flag and the role permission", () => {
    expect(getWorkspaceEntitlements(context(["channels:manage"])).canCustomizeChannels).toBe(true);
    expect(getWorkspaceEntitlements(context(["links:read"])).canCustomizeChannels).toBe(false);
    expect(
      getWorkspaceEntitlements(
        context(["channels:manage"], {
          limits: { stores: 5 },
          features: { customChannels: false },
        }),
      ).canCustomizeChannels,
    ).toBe(false);
    expect(
      getWorkspaceEntitlements(context(["channels:manage"], undefined, "EXPIRED"))
        .canCustomizeChannels,
    ).toBe(false);
  });

  it("exposes immutable permission and limit data", () => {
    const result = getWorkspaceEntitlements(context(["channels:manage"]));
    expect(result.permissions).toEqual(["channels:manage"]);
    expect(result.limits).toEqual({ stores: 25 });
    expect(result.features).toEqual({ customChannels: true });
  });
});
