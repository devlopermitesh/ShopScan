"use client";

import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const POLL_INTERVAL_MS = 2_000;
const POLL_TIMEOUT_MS = 90_000;

export function PaymentConfirmation() {
  const [attempt, setAttempt] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const deadline = Date.now() + POLL_TIMEOUT_MS;

    async function poll() {
      while (!controller.signal.aborted) {
        try {
          const response = await fetch("/api/v1/me", {
            cache: "no-store",
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8_000)]),
          });
          if (response.ok) {
            const data = await response.json();
            if (data.entitlements?.hasAccess === true && !controller.signal.aborted) {
              window.location.replace("/app");
              return;
            }
          }
        } catch {
          // A request can fail while the confirmation is being delivered. Try again.
        }
        if (!controller.signal.aborted) {
          const delayed = Date.now() >= deadline;
          if (delayed) setTimedOut(true);
          await new Promise((resolve) => setTimeout(resolve, delayed ? 10_000 : POLL_INTERVAL_MS));
        }
      }
    }

    void poll();
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className="card mx-auto max-w-xl space-y-4 p-6 sm:p-8">
      <ShieldCheck aria-hidden="true" className="size-7 text-primary" />
      <h1 className="text-xl font-semibold">
        {timedOut ? "Still waiting for authorization" : "Verifying your subscription…"}
      </h1>
      <p className="text-muted" role="status">
        {timedOut
          ? "Razorpay’s confirmation is taking longer. We’ll keep checking while this page is open."
          : "Your workspace will open automatically when StoreScan receives and verifies Razorpay’s confirmation."}
      </p>
      {timedOut && (
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            setTimedOut(false);
            setAttempt((value) => value + 1);
          }}
        >
          Check again
        </button>
      )}
      <Link className="block underline underline-offset-4" href="/app/billing/start">
        Back to plans
      </Link>
    </section>
  );
}
