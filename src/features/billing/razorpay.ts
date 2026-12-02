import Razorpay from "razorpay";
import { getServerEnv } from "@/lib/config/env";
import { BillingError } from "./errors";

export function getTestRazorpayConfig() {
  const {
    RAZORPAY_KEY_ID: keyId,
    RAZORPAY_KEY_SECRET: keySecret,
    RAZORPAY_WEBHOOK_SECRET: webhookSecret,
  } = getServerEnv();
  return keyId?.startsWith("rzp_test_") && keySecret && webhookSecret
    ? { keyId, keySecret, webhookSecret }
    : null;
}

type RazorpaySubscriptions = Razorpay["subscriptions"];

export interface BillingProvider {
  keyId: string;
  subscriptions: {
    create(input: Parameters<RazorpaySubscriptions["create"]>[0]): Promise<{ id: string }>;
    fetch(id: string): Promise<{ id: string; status: string }>;
    cancel(id: string, atCycleEnd: boolean): Promise<unknown>;
  };
}

export function getRazorpay(): BillingProvider {
  const config = getTestRazorpayConfig();
  if (!config) throw new BillingError("NOT_CONFIGURED", "Test checkout is unavailable", 503);

  return {
    keyId: config.keyId,
    subscriptions: new Razorpay({
      key_id: config.keyId,
      key_secret: config.keySecret,
    }).subscriptions,
  };
}
