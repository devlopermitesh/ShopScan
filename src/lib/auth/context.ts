import { hasAccess } from "@/features/billing/access";
import { apiError } from "@/lib/api/response";
import type { SessionContext } from "@/lib/auth/session";
import { getTenant } from "@/lib/auth/tenant";
import { isClerkConfigured } from "@/lib/config/env";
import {
  defaultCompanyDeps,
  ensureCompanyForOrg,
  type CompanyServiceDeps,
} from "@/features/companies/service";
import type { Company, CompanyWithSubscription } from "@/features/companies/types";
import {
  permissionsForRole,
  roleHasPermission,
  type Permission,
} from "@/features/auth/permissions";

export interface TenantContext extends SessionContext {
  orgId: string;
  companyId: string;
  company: Company;
  permissions: readonly Permission[];
}

export type AuthResult =
  | { ok: true; context: TenantContext & { company: CompanyWithSubscription } }
  | { ok: false; response: Response; reason?: "ORGANIZATION_REQUIRED" };

interface AuthorizeDeps {
  companies: CompanyServiceDeps["companies"];
}

/**
 * Single server-side authorization entry point for API and dashboard code.
 * Tenant identity is derived from the Clerk session; no client companyId is read.
 */
export async function authorize(
  permission: Permission | null,
  deps: AuthorizeDeps = defaultCompanyDeps,
): Promise<AuthResult> {
  if (!isClerkConfigured()) {
    return {
      ok: false,
      response: apiError("NOT_CONFIGURED", "Authentication is not configured in DEMO mode", 503),
    };
  }

  const tenant = await getTenant();
  if (tenant.status === "signed-out") {
    return { ok: false, response: apiError("UNAUTHENTICATED", "Sign in is required", 401) };
  }

  if (tenant.status === "unavailable") {
    return {
      ok: false,
      response: apiError("NOT_CONFIGURED", "Company membership could not be verified", 503),
    };
  }

  if (tenant.status !== "ready") {
    return {
      ok: false,
      reason: "ORGANIZATION_REQUIRED",
      response: apiError(
        "UNAUTHORIZED",
        tenant.status === "multiple-companies"
          ? "Your account must belong to exactly one company"
          : "Create or activate your company first",
        403,
      ),
    };
  }

  const { session } = tenant;
  if (permission && !roleHasPermission(session.orgRole, permission)) {
    return { ok: false, response: apiError("UNAUTHORIZED", "Permission denied", 403) };
  }

  try {
    const company = await ensureCompanyForOrg(
      { orgId: session.orgId, suggestedName: tenant.companyName },
      deps,
    );

    return {
      ok: true,
      context: {
        ...session,
        orgId: session.orgId,
        companyId: company.id,
        company,
        permissions: permissionsForRole(session.orgRole),
      },
    };
  } catch {
    // Never leak DB/config details to the caller.
    return {
      ok: false,
      response: apiError("NOT_CONFIGURED", "Tenant directory is unavailable", 503),
    };
  }
}

/** Workspace access is resolved from the current tenant on every protected request. */
export async function authorizeWorkspace(
  permission: Permission | null,
  deps: AuthorizeDeps = defaultCompanyDeps,
): Promise<AuthResult> {
  const auth = await authorize(null, deps);
  if (!auth.ok) return auth;

  if (!hasAccess(auth.context.company)) {
    return {
      ok: false,
      response: apiError("SUBSCRIPTION_REQUIRED", "Choose a plan to access the workspace", 402),
    };
  }

  if (permission && !auth.context.permissions.includes(permission)) {
    return { ok: false, response: apiError("UNAUTHORIZED", "Permission denied", 403) };
  }

  return auth;
}
