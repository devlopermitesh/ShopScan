import { connection } from "next/server";
import { analyticsErrorResponse } from "@/features/analytics/errors";
import { leaderboardQuerySchema } from "@/features/analytics/schemas";
import { listAnalyticsStores } from "@/features/analytics/service";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

export async function GET(request: Request) {
  await connection();

  const auth = await authorizeWorkspace("reports:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, leaderboardQuerySchema);
  if (!query.ok) return query.response;

  try {
    return Response.json(await listAnalyticsStores(auth.context, query.data));
  } catch (error) {
    return analyticsErrorResponse(error);
  }
}
