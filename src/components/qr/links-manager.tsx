"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import type { QrCodeView } from "@/features/qr/types";

interface LinksManagerProps {
  items: QrCodeView[];
  canManageLinks: boolean;
  canAddStores: boolean;
}

interface StoreGroup {
  storeId: string;
  storeName: string;
  city: string | null;
  storeActive: boolean;
  codes: QrCodeView[];
}

function errorMessageFrom(payload: unknown, fallback: string): string {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: { message?: string } }).error;
    if (error?.message) return error.message;
  }
  return fallback;
}

function StatusBadge({ status }: { status: QrCodeView["status"] }) {
  const active = status === "ACTIVE";
  return (
    <span
      className={`rounded-full px-2 py-1 text-xs font-medium ${
        active ? "bg-green-50 text-positive" : "bg-canvas text-muted"
      }`}
    >
      {active ? "Active" : status === "PAUSED" ? "Paused" : "Archived"}
    </span>
  );
}

const secondaryButton =
  "rounded-control border border-line bg-card min-h-11 px-3 text-sm font-medium hover:bg-canvas";

export function LinksManager({ items, canManageLinks, canAddStores }: LinksManagerProps) {
  const router = useRouter();
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const addDialogRef = useRef<HTMLDialogElement>(null);

  const groups = useMemo<StoreGroup[]>(() => {
    const byStore = new Map<string, StoreGroup>();
    for (const item of items) {
      const existing = byStore.get(item.storeId);
      if (existing) {
        existing.codes.push(item);
        continue;
      }
      byStore.set(item.storeId, {
        storeId: item.storeId,
        storeName: item.storeName,
        city: item.city,
        storeActive: item.storeActive,
        codes: [item],
      });
    }
    return [...byStore.values()].sort((a, b) => a.storeName.localeCompare(b.storeName));
  }, [items]);

  const [openStores, setOpenStores] = useState<Set<string>>(
    () => new Set(groups[0] ? [groups[0].storeId] : []),
  );
  const [editing, setEditing] = useState<QrCodeView | null>(null);
  const [destination, setDestination] = useState("");
  const [status, setStatus] = useState<QrCodeView["status"]>("ACTIVE");
  const [newStoreName, setNewStoreName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  function toggleStore(storeId: string) {
    setOpenStores((previous) => {
      const next = new Set(previous);
      if (next.has(storeId)) next.delete(storeId);
      else next.add(storeId);
      return next;
    });
  }

  function openEdit(qr: QrCodeView) {
    setEditing(qr);
    setDestination(qr.destinationUrl);
    setStatus(qr.status);
    setError(null);
    editDialogRef.current?.showModal();
  }

  async function copyShortLink(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setToast("Copied short link");
    } catch {
      setToast("Copy failed — select the short URL manually");
    }
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;

    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/v1/qr-codes/${editing.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ destinationUrl: destination, status }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(errorMessageFrom(payload, "Could not update this link"));
      }

      editDialogRef.current?.close();
      setEditing(null);
      setToast("Link updated");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this link");
    } finally {
      setBusy(false);
    }
  }

  async function addStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newStoreName.trim();
    if (!name) return;

    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/v1/stores", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(errorMessageFrom(payload, "Could not add this store"));
      }

      addDialogRef.current?.close();
      setNewStoreName("");
      setToast("Store and 4 QR links added");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add this store");
    } finally {
      setBusy(false);
    }
  }

  if (groups.length === 0) {
    return (
      <div className="card p-6">
        <p className="text-sm text-muted">No matching stores.</p>
        {canAddStores && (
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() => addDialogRef.current?.showModal()}
          >
            Add store
          </button>
        )}
        {renderAddDialog()}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const open = openStores.has(group.storeId);
        const panelId = `store-links-${group.storeId}`;
        return (
          <section key={group.storeId} className="card overflow-hidden">
            <button
              type="button"
              className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-canvas"
              onClick={() => toggleStore(group.storeId)}
              aria-expanded={open}
              aria-controls={panelId}
            >
              <span>
                <span className="block font-semibold">{group.storeName}</span>
                <span className="block text-sm text-muted">
                  {group.city ?? "No city"} · {group.codes.length} links
                  {group.storeActive ? "" : " · Inactive store"}
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-muted">
                {open ? "−" : "+"}
              </span>
            </button>

            {open && (
              <div id={panelId} className="grid gap-3 border-t border-line p-4 md:grid-cols-2">
                {group.codes.map((qr) => {
                  const meta = CHANNEL_META[qr.channel];
                  return (
                    <article
                      key={qr.id}
                      className="rounded-control border border-line bg-card p-4"
                      style={{ borderLeft: `4px solid ${meta.accent}` }}
                    >
                      <header className="flex items-center justify-between gap-3">
                        <h3 className="font-semibold">{meta.label}</h3>
                        <StatusBadge status={qr.status} />
                      </header>

                      <dl className="mt-3 space-y-2 text-sm">
                        <div>
                          <dt className="text-xs font-medium text-muted">
                            Short URL (never changes)
                          </dt>
                          <dd className="break-all font-mono text-xs">{qr.shortUrl}</dd>
                        </div>
                        <div>
                          <dt className="text-xs font-medium text-muted">Destination</dt>
                          <dd className="break-all">{qr.destinationUrl}</dd>
                        </div>
                      </dl>

                      {qr.isDemoDestination && (
                        <p className="mt-2 inline-block rounded-full bg-orange-50 px-2 py-1 text-xs text-orange-800">
                          DEMO destination — replace before printing
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          className={secondaryButton}
                          onClick={() => copyShortLink(qr.shortUrl)}
                        >
                          Copy
                        </button>
                        <a
                          className={`${secondaryButton} inline-flex items-center`}
                          href={`/api/v1/qr-codes/${qr.id}/download?format=svg`}
                          download
                        >
                          SVG
                        </a>
                        <a
                          className={`${secondaryButton} inline-flex items-center`}
                          href={`/api/v1/qr-codes/${qr.id}/download?format=png`}
                          download
                        >
                          PNG
                        </a>
                        {canManageLinks && (
                          <button
                            type="button"
                            className={secondaryButton}
                            onClick={() => openEdit(qr)}
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}

      {renderEditDialog()}
      {renderAddDialog()}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-control bg-ink px-4 py-3 text-sm text-white shadow-lg md:bottom-6"
        >
          {toast}
          <button type="button" aria-label="Dismiss message" onClick={() => setToast(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  );

  function renderEditDialog() {
    return (
      <dialog
        ref={editDialogRef}
        className="card w-full max-w-lg p-6"
        aria-labelledby="edit-link-title"
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={saveEdit} className="space-y-4">
            <h2 id="edit-link-title" className="text-lg font-semibold">
              Edit {CHANNEL_META[editing.channel].label} link
            </h2>
            <label className="block text-sm">
              Short URL (immutable)
              <input
                readOnly
                value={editing.shortUrl}
                className="mt-1 min-h-11 w-full rounded-control border border-line bg-canvas px-3 font-mono text-xs"
              />
            </label>
            <label className="block text-sm">
              Destination URL
              <input
                type="url"
                required
                maxLength={2048}
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-control border border-line bg-card px-3"
              />
            </label>
            <label className="block text-sm">
              Status
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value as QrCodeView["status"])}
                className="mt-1 min-h-11 w-full rounded-control border border-line bg-card px-3"
              >
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={secondaryButton}
                onClick={() => editDialogRef.current?.close()}
              >
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={busy}>
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </form>
        )}
      </dialog>
    );
  }

  function renderAddDialog() {
    return (
      <dialog
        ref={addDialogRef}
        className="card w-full max-w-lg p-6"
        aria-labelledby="add-store-title"
      >
        <form onSubmit={addStore} className="space-y-4">
          <h2 id="add-store-title" className="text-lg font-semibold">
            Add store
          </h2>
          <p className="text-sm text-muted">
            Creates the store and four DEMO QR links in one transaction. Replace destinations before
            printing.
          </p>
          <label className="block text-sm">
            Store name
            <input
              required
              maxLength={80}
              value={newStoreName}
              onChange={(event) => setNewStoreName(event.target.value)}
              className="mt-1 min-h-11 w-full rounded-control border border-line bg-card px-3"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className={secondaryButton}
              onClick={() => addDialogRef.current?.close()}
            >
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={busy}>
              {busy ? "Adding…" : "Add store"}
            </button>
          </div>
        </form>
      </dialog>
    );
  }
}
