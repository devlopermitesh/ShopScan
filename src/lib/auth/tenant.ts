import { clerkClient } from "@clerk/nextjs/server";
import { cache } from "react";
import { getSessionContext, type SessionContext } from "./session";

type ClerkClient = Awaited<ReturnType<typeof clerkClient>>;

export async function getCompanyMembership(clerk: ClerkClient, userId: string) {
  const { data, totalCount } = await clerk.users.getOrganizationMembershipList({
    userId,
    limit: 2,
  });
  if (totalCount > 1 || data.length > 1) return { status: "multiple-companies" } as const;
  const membership = data[0];
  if (membership) return { status: "one-company", membership } as const;
  if (totalCount === 0) return { status: "no-company" } as const;
  throw new Error("Clerk returned an incomplete organization membership list");
}

export const getTenant = cache(async () => {
  const session = await getSessionContext();
  if (!session) return { status: "signed-out" } as const;

  try {
    const result = await getCompanyMembership(await clerkClient(), session.userId);
    if (result.status !== "one-company") return result;

    const { organization, role } = result.membership;
    if (session.orgId !== organization.id) {
      return { status: "activation-required", companyId: organization.id } as const;
    }

    const tenantSession = {
      ...session,
      orgId: organization.id,
      orgSlug: organization.slug ?? null,
      orgRole: role,
    } satisfies SessionContext;

    return { status: "ready", session: tenantSession, companyName: organization.name } as const;
  } catch {
    return { status: "unavailable" } as const;
  }
});
