import { connection } from "next/server";
import { qrErrorResponse } from "@/features/qr/errors";
import { listQrCodesQuerySchema } from "@/features/qr/schemas";
import { listQrCodes } from "@/features/qr/service";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

export async function GET(request: Request) {
  await connection();

  const auth = await authorizeWorkspace("links:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, listQrCodesQuerySchema);
  if (!query.ok) return query.response;

  try {
    return Response.json({ items: await listQrCodes(auth.context, query.data) });
  } catch (error) {
    return qrErrorResponse(error);
  }
}
