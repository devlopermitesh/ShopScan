import { redirect } from "next/navigation";
import { isClerkConfigured } from "@/lib/config/env";
import type { Permission } from "@/features/auth/permissions";
import { authorizeWorkspace } from "./context";

export async function authorizeWorkspacePage(permission: Permission | null) {
  const auth = await authorizeWorkspace(permission);

  if (!auth.ok) {
    if (auth.response.status === 401 || (auth.response.status === 503 && !isClerkConfigured())) {
      redirect("/sign-in");
    }
    if (auth.reason === "ORGANIZATION_REQUIRED") redirect("/onboarding/company");
    if (auth.response.status === 402) redirect("/app/billing/start");
  }

  return auth;
}
