"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";

interface EditableStore {
  id: string;
  name: string;
  city: string | null;
  isActive: boolean;
}

export function StoreEditor({
  store,
  label,
  initiallyOpen = false,
}: {
  store?: EditableStore;
  label?: string;
  initiallyOpen?: boolean;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (initiallyOpen && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [initiallyOpen]);

  function closeDialog() {
    const url = new URL(window.location.href);
    if (url.searchParams.has("add")) {
      url.searchParams.delete("add");
      window.history.replaceState(null, "", url);
    }
    setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const city = String(data.get("city") ?? "").trim();
    setBusy(true);
    setError("");
    try {
      const response = await fetch(store ? `/api/v1/stores/${store.id}` : "/api/v1/stores", {
        method: store ? "PATCH" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          store
            ? { name, city: city || null, isActive: data.get("status") === "active" }
            : { name, city: city || undefined },
        ),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message ?? "The store could not be saved.");
      dialog.current?.close();
      closeDialog();
      if (!store) form.reset();
      setNotice(store ? "Store updated." : "Store and four QR codes added.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The store could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`workspace-button workspace-button-${store ? "secondary" : "primary"}`}
        onClick={() => {
          setNotice("");
          dialog.current?.showModal();
        }}
      >
        <WorkspaceIcon name={store ? "edit" : "plus"} />
        {label ?? (store ? "Edit store" : "Add store")}
      </button>
      <dialog
        ref={dialog}
        onClose={closeDialog}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        className="workspace-card workspace-pad workspace-dialog"
        aria-labelledby={id}
      >
        <form onSubmit={save} className="workspace-stack">
          <div>
            <h2 id={id}>{store ? "Edit store" : "Add a store"}</h2>
            {!store && (
              <p className="workspace-description">
                StoreScan creates four editable QR destinations for every new location.
              </p>
            )}
          </div>
          <label>
            Store name{" "}
            <input
              className="workspace-field"
              name="name"
              maxLength={80}
              required
              defaultValue={store?.name}
            />
          </label>
          <label>
            City or cluster{" "}
            <input
              className="workspace-field"
              name="city"
              maxLength={80}
              defaultValue={store?.city ?? ""}
            />
          </label>
          {store && (
            <label>
              Status{" "}
              <select
                className="workspace-field"
                name="status"
                defaultValue={store.isActive ? "active" : "inactive"}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          )}
          {error && (
            <p className="workspace-error-text" role="alert">
              {error}
            </p>
          )}
          <div className="workspace-actions justify-end">
            <button
              type="button"
              className="workspace-button workspace-button-secondary"
              disabled={busy}
              onClick={() => dialog.current?.close()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="workspace-button workspace-button-primary"
              disabled={busy}
            >
              {busy ? "Saving…" : store ? "Save changes" : "Create store"}
            </button>
          </div>
        </form>
      </dialog>
      {notice && (
        <div className="workspace-toast" role="status">
          {notice}
          <button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}>
            ×
          </button>
        </div>
      )}
    </>
  );
}
