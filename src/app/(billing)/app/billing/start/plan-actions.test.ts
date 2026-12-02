import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { roleHasPermission } from "@/features/auth/permissions";
import { TrialButton } from "./plan-actions";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

describe("trial button permissions", () => {
  it.each(["org:member", "org:viewer"])("disables trial control for %s", (role) => {
    const markup = renderToStaticMarkup(
      createElement(TrialButton, {
        canManageBilling: roleHasPermission(role, "billing:manage"),
        planId: "starter",
        checkoutAvailable: true,
      }),
    );
    expect(markup).toMatch(/<button[^>]* disabled=""/);
    expect(markup).toContain('role="tooltip"');
    expect(markup).toContain("Ask your account owner to choose a plan.");
  });

  it("enables checkout for the organization admin", () => {
    const markup = renderToStaticMarkup(
      createElement(TrialButton, {
        canManageBilling: roleHasPermission("org:admin", "billing:manage"),
        planId: "starter",
        checkoutAvailable: true,
      }),
    );
    expect(markup).toContain("Start 14-day free trial");
    expect(markup).not.toMatch(/<button[^>]* disabled=""/);
  });
  it("lets the admin resume the selected plan and disables the other plan", () => {
    const props = { canManageBilling: true, checkoutAvailable: true };
    const selected = renderToStaticMarkup(
      createElement(TrialButton, { ...props, planId: "starter", resume: true }),
    );
    const other = renderToStaticMarkup(
      createElement(TrialButton, { ...props, planId: "growth", otherPlanPending: true }),
    );
    expect(selected).toContain("Resume checkout");
    expect(selected).not.toMatch(/<button[^>]* disabled=""/);
    expect(other).toMatch(/<button[^>]* disabled=""/);
  });
});
