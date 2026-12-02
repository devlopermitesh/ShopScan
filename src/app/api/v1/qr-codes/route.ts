import { connection } from "next/server";
import { qrErrorResponse } from "@/features/qr/errors";
import { createQrCodeSchema, listQrCodesQuerySchema } from "@/features/qr/schemas";
import { createQrCode, listQrCodes } from "@/features/qr/service";
import { parseJsonBody, parseQuery } from "@/lib/api/validation";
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

export async function POST(request: Request) {
  await connection();

  const auth = await authorizeWorkspace("links:write");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, createQrCodeSchema);
  if (!body.ok) return body.response;

  try {
    return Response.json(await createQrCode(auth.context, body.data), { status: 201 });
  } catch (error) {
    return qrErrorResponse(error);
  }
}
