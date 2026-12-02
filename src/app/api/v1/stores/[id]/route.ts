import { connection } from "next/server";
import { qrErrorResponse } from "@/features/qr/errors";
import { prismaQrCodeRepository } from "@/features/qr/repository";
import { listQrCodes } from "@/features/qr/service";
import { storeErrorResponse } from "@/features/stores/errors";
import { updateStoreSchema } from "@/features/stores/schemas";
import { getStore, updateStore } from "@/features/stores/service";
import { parseJsonBody } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: RouteContext) {
  await connection();
  const auth = await authorizeWorkspace("reports:read");
  if (!auth.ok) return auth.response;

  const { id } = await params;
  let store;
  try {
    store = await getStore(auth.context, id);
  } catch (error) {
    return storeErrorResponse(error);
  }

  try {
    const qrCodes = await listQrCodes(
      auth.context,
      { storeId: id, limit: 200 },
      { qrCodes: prismaQrCodeRepository },
    );
    return Response.json({ store, qrCodes });
  } catch (error) {
    return qrErrorResponse(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  await connection();
  const auth = await authorizeWorkspace("stores:write");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, updateStoreSchema);
  if (!body.ok) return body.response;

  const { id } = await params;
  try {
    return Response.json(await updateStore(auth.context, id, body.data));
  } catch (error) {
    return storeErrorResponse(error);
  }
}
