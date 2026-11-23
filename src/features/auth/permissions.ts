/** Explicit permission matrix. Clerk remains the identity/role source; this map is the local policy. */
export const PERMISSIONS = [
  "stores:write",
  "links:read",
  "links:write",
  "reports:read",
  "reports:export",
  "billing:read",
  "billing:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const ALL: readonly Permission[] = PERMISSIONS;

const ROLE_PERMISSIONS: Record<string, readonly Permission[]> = {
  // Owner: full control, including billing and team.
  "org:admin": ALL,
  // Manager: analytics and operational QR management, no billing.
  "org:member": ["stores:write", "links:read", "links:write", "reports:read"],
  // Read-only observer.
  "org:viewer": ["reports:read", "links:read"],
};

/** Unknown or missing roles deny by default. */
export function permissionsForRole(role: string | null | undefined): readonly Permission[] {
  if (!role) return [];
  return ROLE_PERMISSIONS[role] ?? [];
}

export function roleHasPermission(
  role: string | null | undefined,
  permission: Permission,
): boolean {
  return permissionsForRole(role).includes(permission);
}
