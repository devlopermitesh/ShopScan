import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { getTestRazorpayConfig } from "@/features/billing/razorpay";
import { drainRazorpayInbox } from "@/features/billing/razorpay-inbox";
import { apiError } from "@/lib/api/response";
import { getServerEnv } from "@/lib/config/env";

export async function GET(request: Request) {
  await connection();
  const secret = getServerEnv().CRON_SECRET;
  if (!secret || !getTestRazorpayConfig()) {
    return apiError("NOT_CONFIGURED", "Test webhook recovery is unavailable", 503);
  }
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(request.headers.get("authorization") ?? "");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return apiError("UNAUTHORIZED", "Permission denied", 403);
  }

  try {
    const result = await drainRazorpayInbox();
    return Response.json(result, { status: result.failed ? 503 : 200 });
  } catch {
    return apiError("INTERNAL", "Webhook recovery failed", 500);
  }
}
