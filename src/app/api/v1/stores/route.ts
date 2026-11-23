import { Prisma } from "@/generated/prisma/client";
import { storeErrorResponse } from "@/features/stores/errors";
import { createStoreSchema, listStoresQuerySchema } from "@/features/stores/schemas";
import { createStore, listStores } from "@/features/stores/service";
import { apiError } from "@/lib/api/response";
import { parseJsonBody, parseQuery } from "@/lib/api/validation";
import { authorize } from "@/lib/auth/context";

export async function GET(request: Request) {
  const auth = await authorize("reports:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, listStoresQuerySchema);
  if (!query.ok) return query.response;

  try {
    return Response.json(await listStores(auth.context, query.data));
  } catch (error) {
    return storeErrorResponse(error);
  }
}

export async function POST(request: Request) {
  const auth = await authorize("stores:write");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, createStoreSchema);
  if (!body.ok) return body.response;

  try {
    const created = await createStore(auth.context, body.data);
    return Response.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return apiError("CONFLICT", "A store with that name already exists", 409);
    }
    return storeErrorResponse(error);
  }
}
