import { connection } from "next/server";
import { cancelSubscription } from "@/features/billing/checkout";
import { billingErrorResponse } from "@/features/billing/errors";
import { apiError } from "@/lib/api/response";
import { authorize } from "@/lib/auth/context";

export async function POST(request: Request) {
  await connection();
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return apiError("UNAUTHORIZED", "Permission denied", 403);
  }
  const auth = await authorize("billing:manage");
  if (!auth.ok) return auth.response;

  try {
    return Response.json(await cancelSubscription(auth.context));
  } catch (error) {
    return billingErrorResponse(error);
  }
}
