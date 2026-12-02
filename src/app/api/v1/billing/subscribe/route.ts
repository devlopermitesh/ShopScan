import { connection } from "next/server";
import { z } from "zod";
import { subscribe } from "@/features/billing/checkout";
import { billingErrorResponse } from "@/features/billing/errors";
import { parseJsonBody } from "@/lib/api/validation";
import { authorize } from "@/lib/auth/context";

const schema = z.strictObject({ planId: z.string().min(1).max(128) });

export async function POST(request: Request) {
  await connection();
  const auth = await authorize("billing:manage");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody(request, schema);
  if (!body.ok) return body.response;

  try {
    return Response.json(await subscribe(auth.context, body.data.planId));
  } catch (error) {
    return billingErrorResponse(error);
  }
}
