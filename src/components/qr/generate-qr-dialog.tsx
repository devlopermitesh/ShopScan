"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type FormEvent } from "react";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import type { QrCodeView } from "@/features/qr/types";

export interface GenerateQrStore {
  id: string;
  name: string;
  city: string | null;
}

export interface GenerateQrChannel {
  id: string;
  key: string;
  name: string;
  accent: string;
  archived: boolean;
}

export function GenerateQrDialog({
  stores,
  channels,
  qrCodes,
}: {
  stores: GenerateQrStore[];
  channels: GenerateQrChannel[];
  qrCodes: QrCodeView[];
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [storeId, setStoreId] = useState(stores[0]?.id ?? "");
  const [channelId, setChannelId] = useState("");
  const [mode, setMode] = useState<"new" | "copy">("new");
  const [destination, setDestination] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");

  const activeChannels = channels.filter((channel) => !channel.archived);
  const selectedChannel = activeChannels.find((channel) => channel.id === channelId);
  const storeCodes = qrCodes.filter((code) => code.storeId === storeId);
  const existing = storeCodes.find((code) => code.channelId === channelId);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setCreated("");
    try {
      const response = await fetch("/api/v1/qr-codes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          mode === "copy"
            ? { storeId, channelId, reuseQrId: sourceId }
            : { storeId, channelId, destinationUrl: destination },
        ),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(payload?.error?.message ?? "The QR code could not be created.");
      setCreated(payload.shortUrl ?? "");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The QR code could not be created.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className="workspace-button workspace-button-primary workspace-generate"
        onClick={() => {
          setError("");
          setCreated("");
          dialog.current?.showModal();
        }}
      >
        <WorkspaceIcon name="plus" />
        <span>Generate QR</span>
      </button>
      <dialog
        ref={dialog}
        className="workspace-card workspace-pad workspace-dialog"
        aria-labelledby={titleId}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <form onSubmit={submit} className="workspace-stack">
          <div>
            <h2 id={titleId}>Generate a QR code</h2>
            <p className="workspace-description">
              One QR per store and channel. The printed short link never changes.
            </p>
          </div>
          {!stores.length ? (
            <p className="workspace-description">Create a store before generating a QR code.</p>
          ) : (
            <>
              <label>
                Store
                <select
                  className="workspace-field"
                  value={storeId}
                  onChange={(event) => {
                    setStoreId(event.target.value);
                    setChannelId("");
                    setSourceId("");
                    setCreated("");
                  }}
                  required
                >
                  {stores.map((store) => (
                    <option key={store.id} value={store.id}>
                      {store.name}
                      {store.city ? ` · ${store.city}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Channel
                <select
                  className="workspace-field"
                  value={channelId}
                  onChange={(event) => {
                    setChannelId(event.target.value);
                    setSourceId("");
                    setCreated("");
                  }}
                  required
                >
                  <option value="">Choose a channel</option>
                  {activeChannels.map((channel) => (
                    <option key={channel.id} value={channel.id}>
                      {channel.name}
                    </option>
                  ))}
                </select>
              </label>
              {!activeChannels.length && (
                <p className="workspace-description">No active channels are available.</p>
              )}
              {existing && (
                <p className="workspace-description" role="status">
                  This store already has a {existing.channelName} QR.{" "}
                  <Link className="workspace-link" href="/app/links#store-deployments">
                    Manage it in Links
                  </Link>
                  .
                </p>
              )}
              {selectedChannel && !existing && (
                <>
                  <div className="workspace-qr-region" role="group" aria-label="Destination source">
                    <button
                      type="button"
                      aria-pressed={mode === "new"}
                      onClick={() => setMode("new")}
                    >
                      New destination
                    </button>
                    <button
                      type="button"
                      aria-pressed={mode === "copy"}
                      onClick={() => setMode("copy")}
                      disabled={!storeCodes.length}
                    >
                      Copy from this store
                    </button>
                  </div>
                  {mode === "new" ? (
                    <label>
                      Destination URL
                      <input
                        className="workspace-field"
                        type="url"
                        value={destination}
                        onChange={(event) => setDestination(event.target.value)}
                        placeholder="https://example.com/reviews"
                        maxLength={2048}
                        required
                      />
                    </label>
                  ) : (
                    <label>
                      QR to copy
                      <select
                        className="workspace-field"
                        value={sourceId}
                        onChange={(event) => setSourceId(event.target.value)}
                        required
                      >
                        <option value="">Choose a QR code</option>
                        {storeCodes.map((code) => (
                          <option key={code.id} value={code.id}>
                            {code.channelName} · {code.destinationUrl}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </>
              )}
              {error && (
                <p className="workspace-error-text" role="alert">
                  {error}
                </p>
              )}
              {created && (
                <p className="workspace-description" role="status">
                  QR created: <a href={created}>{created}</a>
                </p>
              )}
              <div className="workspace-actions justify-end">
                <button
                  type="button"
                  className="workspace-button workspace-button-secondary"
                  disabled={busy}
                  onClick={() => dialog.current?.close()}
                >
                  Close
                </button>
                {selectedChannel && !existing && (
                  <button
                    type="submit"
                    className="workspace-button workspace-button-primary"
                    disabled={busy}
                  >
                    {busy ? "Creating…" : "Create QR"}
                  </button>
                )}
              </div>
            </>
          )}
        </form>
      </dialog>
    </>
  );
}
