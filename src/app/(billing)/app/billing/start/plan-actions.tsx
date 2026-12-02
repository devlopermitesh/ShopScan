"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";

const ownerMessage = "Ask your account owner to choose a plan.";
const primaryButton =
  "min-h-11 cursor-pointer rounded-control bg-primary px-4 py-2.5 font-semibold text-[#18181b] disabled:cursor-not-allowed disabled:opacity-60";

type CheckoutOptions = {
  key: string;
  subscription_id: string;
  name: string;
  theme: { color: string };
  handler: () => void;
  modal: { ondismiss: () => void };
};

type Checkout = new (options: CheckoutOptions) => {
  open: () => void;
  on: (event: "payment.failed", handler: () => void) => void;
};
let checkoutScript: Promise<Checkout> | undefined;

function loadCheckout() {
  checkoutScript ??= new Promise<Checkout>((resolve, reject) => {
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => {
      const { Razorpay } = window as Window & { Razorpay?: Checkout };
      if (Razorpay) resolve(Razorpay);
      else reject(new Error("Razorpay Checkout did not load."));
    };
    script.onerror = () => reject(new Error("Razorpay Checkout could not load. Try again."));
    document.head.append(script);
  }).catch((error: unknown) => {
    checkoutScript = undefined;
    throw error;
  });
  return checkoutScript;
}

export function TrialButton({
  canManageBilling,
  planId,
  checkoutAvailable,
  otherPlanPending = false,
  resume = false,
}: {
  canManageBilling: boolean;
  planId: string;
  checkoutAvailable: boolean;
  otherPlanPending?: boolean;
  resume?: boolean;
}) {
  const router = useRouter();
  const tooltipId = useId();
  const [notice, setNotice] = useState("");
  const [opening, setOpening] = useState(false);

  async function startTrial() {
    setNotice("");
    setOpening(true);
    try {
      const Razorpay = await loadCheckout();
      const response = await fetch("/api/v1/billing/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || "Checkout could not start.");

      let failed = false;
      const checkout = new Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "StoreScan",
        theme: { color: "#f2643b" },
        handler: () => router.replace("/app/billing/start?confirm=1"),
        modal: {
          ondismiss: () => {
            setOpening(false);
            setNotice(
              failed
                ? "Authorization failed. Resume checkout to try again."
                : "Checkout closed. You can resume this plan.",
            );
            router.refresh();
          },
        },
      });
      checkout.on("payment.failed", () => {
        failed = true;
        setNotice("Authorization failed. You can retry in Razorpay Checkout.");
      });
      checkout.open();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Checkout could not start. Try again.");
      setOpening(false);
    }
  }

  if (!canManageBilling) {
    return (
      <span
        className="group relative block rounded-control"
        tabIndex={0}
        aria-describedby={tooltipId}
      >
        <button
          className={`w-full ${primaryButton}`}
          type="button"
          disabled
          aria-describedby={tooltipId}
        >
          Start 14-day free trial
        </button>
        <span
          id={tooltipId}
          role="tooltip"
          className="pointer-events-none absolute inset-x-0 bottom-full z-10 mb-2 rounded-control bg-ink px-3 py-2 text-sm text-canvas opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          {ownerMessage}
        </span>
      </span>
    );
  }

  return (
    <>
      <button
        className={`w-full ${primaryButton}`}
        type="button"
        disabled={opening || !checkoutAvailable || otherPlanPending}
        onClick={startTrial}
      >
        {opening ? "Opening checkout…" : resume ? "Resume checkout" : "Start 14-day free trial"}
      </button>
      {otherPlanPending && (
        <p className="mt-2 text-sm text-muted">Resume the open checkout on your selected plan.</p>
      )}
      {!checkoutAvailable && <p className="mt-2 text-sm text-muted">Checkout unavailable</p>}
      {notice && (
        <p className="mt-2 text-sm text-muted" role="status">
          {notice}
        </p>
      )}
    </>
  );
}

export function AccessCodeDialog({ canManageBilling }: { canManageBilling: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useId();
  const [message, setMessage] = useState("");

  function previewCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.currentTarget.reset();
    setMessage("Access code redemption is coming soon.");
  }

  return (
    <>
      <button
        className="min-h-11 cursor-pointer underline underline-offset-4"
        type="button"
        onClick={() => {
          setMessage("");
          dialog.current?.showModal();
        }}
      >
        Have an access code?
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={dialogTitle}
        className="card m-auto w-[calc(100%_-_2rem)] max-w-md p-6 text-ink backdrop:bg-black/55"
        onClose={() => dialog.current?.querySelector("form")?.reset()}
      >
        <form className="space-y-4" onSubmit={previewCode}>
          <h2 id={dialogTitle} className="text-xl font-semibold">
            Enter an access code
          </h2>
          {canManageBilling ? (
            <>
              <label className="block font-medium">
                Access code
                <input
                  className="field mt-1"
                  name="accessCode"
                  autoComplete="off"
                  required
                  maxLength={128}
                />
              </label>
              <p className="text-sm text-muted">Code redemption is in preview.</p>
            </>
          ) : (
            <p className="text-sm text-muted">{ownerMessage}</p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={() => dialog.current?.close()}>
              Close
            </button>
            {canManageBilling && (
              <button type="submit" className={primaryButton}>
                Apply code
              </button>
            )}
          </div>
          {message && (
            <p className="text-sm text-muted" role="status">
              {message}
            </p>
          )}
        </form>
      </dialog>
    </>
  );
}
