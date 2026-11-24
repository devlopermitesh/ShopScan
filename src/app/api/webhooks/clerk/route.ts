import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { connection, type NextRequest } from "next/server";
import { InvalidClerkWebhookEventError } from "@/features/clerk-webhooks/errors";
import { processClerkWebhook } from "@/features/clerk-webhooks/service";
import type { ClerkWebhookEventInput } from "@/features/clerk-webhooks/types";
import { apiError, newRequestId } from "@/lib/api/response";

export async function POST(request: NextRequest) {
  await connection();
  const requestId = newRequestId();
  const providerEventId = request.headers.get("svix-id")?.trim();

  if (!providerEventId) {
    return apiError("BAD_REQUEST", "Missing svix-id header", 400, requestId);
  }

  let event: ClerkWebhookEventInput;
  try {
    const verified = await verifyWebhook(request);
    event = {
      type: verified.type,
      data: verified.data,
      timestamp: verified.timestamp,
      instanceId: verified.instance_id,
    };
  } catch {
    return apiError("BAD_REQUEST", "Invalid webhook signature or payload", 400, requestId);
  }

  try {
    const result = await processClerkWebhook({ event, providerEventId });
    return Response.json({ received: true, status: result.status });
  } catch (error) {
    if (error instanceof InvalidClerkWebhookEventError) {
      return apiError("BAD_REQUEST", error.message, 400, requestId);
    }
    return apiError("INTERNAL", "Webhook processing failed", 500, requestId);
  }
}
