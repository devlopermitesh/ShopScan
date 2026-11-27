"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function CancelSubscription({
  trial,
  pending = false,
  accessUntil,
}: {
  trial: boolean;
  pending?: boolean;
  accessUntil?: string;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!pending || !trial) return;
    // Trial cancellations take effect at Razorpay immediately. Refresh the receipt-backed status.
    const timers = [2500, 7500, 20000, 60000].map((delay) =>
      window.setTimeout(() => router.refresh(), delay),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [pending, trial, router]);

  async function cancel() {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/v1/billing/cancel", { method: "POST" });
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.error?.message || "Cancellation could not be scheduled.");
      setRequested(true);
      router.refresh();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Cancellation could not be scheduled.");
    } finally {
      setBusy(false);
    }
  }

  if (pending) return null;
  if (requested) return <p role="status">Cancellation requested.</p>;
  if (!confirming) {
    return (
      <button className="btn-secondary" type="button" onClick={() => setConfirming(true)}>
        {trial ? "Cancel trial" : "Cancel subscription"}
      </button>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted">
        {trial
          ? `Cancel before the first charge. Your trial access continues until ${accessUntil ?? "its end date"}.`
          : "Request cancellation at the end of the current billing cycle."}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-secondary"
          disabled={busy}
          onClick={() => setConfirming(false)}
        >
          Keep subscription
        </button>
        <button type="button" className="btn-primary" disabled={busy} onClick={cancel}>
          {busy ? "Requesting…" : "Confirm cancellation"}
        </button>
      </div>
      {error && (
        <p className="text-sm" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
