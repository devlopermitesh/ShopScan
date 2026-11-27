"use client";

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
      while (!controller.signal.aborted && Date.now() < deadline) {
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
          await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
        }
      }
      if (!controller.signal.aborted) setTimedOut(true);
    }

    void poll();
    return () => controller.abort();
  }, [attempt]);

  return (
    <section className="card max-w-xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">
        {timedOut ? "Payment confirmation is taking longer" : "Confirming your payment…"}
      </h1>
      <p className="text-muted" role="status">
        {timedOut
          ? "Check again for Razorpay’s confirmation before starting checkout again."
          : "You’ll enter the Dashboard once Razorpay confirms your authorization."}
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
