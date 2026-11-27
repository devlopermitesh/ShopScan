import { after, connection } from "next/server";
import { getTestRazorpayConfig } from "@/features/billing/razorpay";
import { parseRazorpayEvent, verifyRazorpaySignature } from "@/features/billing/razorpay-event";
import { processRazorpayEvent, storeRazorpayEvent } from "@/features/billing/razorpay-inbox";
import { apiError } from "@/lib/api/response";

export async function POST(request: Request) {
  await connection();
  const config = getTestRazorpayConfig();
  if (!config) return apiError("NOT_CONFIGURED", "Test webhooks are unavailable", 503);

  const externalId = request.headers.get("x-razorpay-event-id")?.trim();
  const signature = request.headers.get("x-razorpay-signature");
  if (!externalId || externalId.length > 200 || !signature) {
    return apiError("BAD_REQUEST", "Missing or invalid webhook headers", 400);
  }

  let event: ReturnType<typeof parseRazorpayEvent>;
  try {
    const body = Buffer.from(await request.arrayBuffer());
    if (!verifyRazorpaySignature(body, signature, config.webhookSecret)) {
      return apiError("BAD_REQUEST", "Invalid webhook signature", 400);
    }
    event = parseRazorpayEvent(JSON.parse(body.toString("utf8")));
  } catch {
    return apiError("BAD_REQUEST", "Invalid webhook payload", 400);
  }

  try {
    const id = await storeRazorpayEvent(externalId, event);
    if (id) {
      after(async () => {
        try {
          await processRazorpayEvent(id);
        } catch {
          // Leave the persisted event pending for the next inbox drain.
          console.error("Razorpay inbox processing failed", { id });
        }
      });
    }
    return Response.json({ received: true });
  } catch {
    return apiError("INTERNAL", "Webhook receipt could not be stored", 500);
  }
}
