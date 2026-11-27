import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "@/lib/config/env";

export interface SessionContext {
  userId: string;
  /** Verified Clerk active organization. Null until the company is activated. */
  orgId: string | null;
  orgRole: string | null;
  orgSlug: string | null;
}

/**
 * Server-only session lookup. In DEMO mode (no Clerk keys) this returns null.
 * With Cache Components enabled, call this inside a <Suspense> boundary.
 */
export async function getSessionContext(): Promise<SessionContext | null> {
  if (!isClerkConfigured()) return null;

  const session = await auth();
  if (!session.userId) return null;

  return {
    userId: session.userId,
    orgId: session.orgId ?? null,
    orgRole: session.orgRole ?? null,
    orgSlug: session.orgSlug ?? null,
  };
}
