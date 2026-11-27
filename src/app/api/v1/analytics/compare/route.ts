import { connection } from "next/server";
import { analyticsErrorResponse } from "@/features/analytics/errors";
import { compareQuerySchema } from "@/features/analytics/schemas";
import { compareStores } from "@/features/analytics/service";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

export async function GET(request: Request) {
  await connection();

  const auth = await authorizeWorkspace("reports:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, compareQuerySchema);
  if (!query.ok) return query.response;

  try {
    return Response.json(await compareStores(auth.context, query.data));
  } catch (error) {
    return analyticsErrorResponse(error);
  }
}
