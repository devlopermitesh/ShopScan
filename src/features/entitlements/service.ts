import type { Permission } from "@/features/auth/permissions";
import { getEntitlements, type Entitlements } from "@/features/billing/access";
import type { CompanyWithSubscription } from "@/features/companies/types";
import type { TenantContext } from "@/lib/auth/context";

export interface WorkspaceEntitlements extends Entitlements {
  permissions: readonly Permission[];
  canCustomizeChannels: boolean;
}

export function getWorkspaceEntitlements(
  context: TenantContext & { company: CompanyWithSubscription },
): WorkspaceEntitlements {
  const entitlements = getEntitlements(context.company);
  return {
    ...entitlements,
    permissions: context.permissions,
    canCustomizeChannels:
      entitlements.hasAccess &&
      entitlements.features.customChannels &&
      context.permissions.includes("channels:manage"),
  };
}
