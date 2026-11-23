import { apiError } from "@/lib/api/response";
import { getSessionContext, type SessionContext } from "@/lib/auth/session";
import { isClerkConfigured } from "@/lib/config/env";
import {
  defaultCompanyDeps,
  ensureCompanyForOrg,
  type CompanyServiceDeps,
} from "@/features/companies/service";
import type { Company } from "@/features/companies/types";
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

export type AuthResult = { ok: true; context: TenantContext } | { ok: false; response: Response };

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

  const session = await getSessionContext();
  if (!session) {
    return { ok: false, response: apiError("UNAUTHENTICATED", "Sign in is required", 401) };
  }

  if (!session.orgId) {
    return {
      ok: false,
      response: apiError("UNAUTHORIZED", "Select an active organization first", 403),
    };
  }

  if (permission && !roleHasPermission(session.orgRole, permission)) {
    return { ok: false, response: apiError("UNAUTHORIZED", "Permission denied", 403) };
  }

  try {
    const company = await ensureCompanyForOrg(
      { orgId: session.orgId, suggestedName: session.orgSlug },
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
