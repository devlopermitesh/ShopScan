import { describe, expect, it } from "vitest";
import { PERMISSIONS, permissionsForRole, roleHasPermission } from "./permissions";

describe("permission matrix", () => {
  it("gives owners every permission, including billing", () => {
    expect(permissionsForRole("org:admin")).toEqual(PERMISSIONS);
    expect(roleHasPermission("org:admin", "billing:manage")).toBe(true);
  });

  it("gives managers analytics and link operations but not billing", () => {
    const permissions = permissionsForRole("org:member");
    expect(permissions).toContain("reports:read");
    expect(permissions).toContain("stores:write");
    expect(permissions).toContain("links:write");
    expect(permissions).not.toContain("billing:manage");
    expect(permissions).not.toContain("billing:read");
  });

  it("gives viewers read-only access", () => {
    expect(roleHasPermission("org:viewer", "reports:read")).toBe(true);
    expect(roleHasPermission("org:viewer", "stores:write")).toBe(false);
  });

  it("denies unknown and missing roles by default", () => {
    expect(permissionsForRole(null)).toEqual([]);
    expect(permissionsForRole("unexpected-role")).toEqual([]);
    expect(roleHasPermission("unexpected-role", "reports:read")).toBe(false);
  });
});
