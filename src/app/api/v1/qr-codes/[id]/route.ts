import { connection } from "next/server";
import { qrErrorResponse } from "@/features/qr/errors";
import { updateQrCodeSchema } from "@/features/qr/schemas";
import { updateQrCode } from "@/features/qr/service";
import { parseJsonBody } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: RouteContext) {
  await connection();

  const auth = await authorizeWorkspace("links:write");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, updateQrCodeSchema);
  if (!body.ok) return body.response;

  const { id } = await params;
  try {
    return Response.json(await updateQrCode(auth.context, id, body.data));
  } catch (error) {
    return qrErrorResponse(error);
  }
}
