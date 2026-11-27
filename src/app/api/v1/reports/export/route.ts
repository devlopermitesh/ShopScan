import { connection } from "next/server";
import { analyticsErrorResponse } from "@/features/analytics/errors";
import { exportQuerySchema } from "@/features/analytics/schemas";
import { exportAnalytics } from "@/features/analytics/service";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

export async function GET(request: Request) {
  await connection();

  const auth = await authorizeWorkspace("reports:export");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, exportQuerySchema);
  if (!query.ok) return query.response;

  try {
    const report = await exportAnalytics(auth.context, query.data);
    return new Response(report.body, {
      headers: {
        "content-type": report.contentType,
        "content-disposition": `attachment; filename="${report.filename}"`,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return analyticsErrorResponse(error);
  }
}
