import { connection } from "next/server";
import { analyticsErrorResponse } from "@/features/analytics/errors";
import { analyticsQuerySchema } from "@/features/analytics/schemas";
import { getStoreDetail } from "@/features/analytics/service";
import { apiError } from "@/lib/api/response";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  await connection();

  const auth = await authorizeWorkspace("reports:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, analyticsQuerySchema);
  if (!query.ok) return query.response;

  const { id } = await context.params;
  if (!id) return apiError("BAD_REQUEST", "Store id is required", 400);

  try {
    return Response.json(await getStoreDetail(auth.context, id, query.data));
  } catch (error) {
    return analyticsErrorResponse(error);
  }
}
