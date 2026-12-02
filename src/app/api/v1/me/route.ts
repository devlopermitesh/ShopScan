import { connection } from "next/server";
import { getEntitlements } from "@/features/billing/access";
import { authorize } from "@/lib/auth/context";

export async function GET() {
  await connection();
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
    entitlements: getEntitlements(company),
  });
}
