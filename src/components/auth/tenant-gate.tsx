import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth/session";
import { isClerkConfigured } from "@/lib/config/env";

/**
 * Resource-level guard. The orgId used for tenant-scoped resources comes only
 * from the verified Clerk session; a client-supplied companyId is never accepted.
 */
export async function TenantGate({ children }: { children: React.ReactNode }) {
  if (!isClerkConfigured()) {
    return (
      <>
        <div className="demo-banner" role="status">
          DEMO dashboard — connect Clerk and Neon to load tenant data.
        </div>
        {children}
      </>
    );
  }

  const session = await getSessionContext();
  if (!session) redirect("/sign-in");

  if (!session.orgId) {
    return (
      <section className="card p-6">
        <h1 className="text-xl font-semibold">Choose an organization</h1>
        <p className="mt-2 text-sm text-muted">
          An active Clerk organization is required before company data can be resolved.
        </p>
        <Link href="/app/select-organization" className="btn-primary mt-5 inline-flex items-center">
          Select organization
        </Link>
      </section>
    );
  }

  return <>{children}</>;
}
