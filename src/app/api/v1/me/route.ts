import { authorize } from "@/lib/auth/context";

export async function GET() {
  const auth = await authorize(null);
  if (!auth.ok) return auth.response;

  const { userId, company, permissions } = auth.context;
  return Response.json({
    user: { id: userId },
    company: {
      id: company.id,
      name: company.name,
      timezone: company.timezone,
    },
    permissions,
    // Billing entitlements are implemented in Phase 5; no limits are invented here.
    entitlements: { status: "NOT_IMPLEMENTED" },
  });
}
