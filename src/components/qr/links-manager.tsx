"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, type FormEvent } from "react";
import { WorkspaceIcon } from "@/components/layout/workspace-icon";
import { numberLabel, TrendPill } from "@/components/analytics/workspace-ui";
import { CHANNEL_META } from "@/features/qr/channel-meta";
import type { StoreRow } from "@/features/analytics/types";
import type { QrCodeView } from "@/features/qr/types";

interface StoreGroup {
  id: string;
  name: string;
  city: string | null;
  codes: QrCodeView[];
  stats?: StoreRow;
}

function QrStatus({ qr }: { qr: QrCodeView }) {
  const active = qr.storeActive && qr.status === "ACTIVE";
  const status = qr.storeActive
    ? { ACTIVE: "Active", PAUSED: "Paused", ARCHIVED: "Archived" }[qr.status]
    : "Store inactive";
  return (
    <span className={`workspace-pill${active ? " workspace-pill-positive" : ""}`}>{status}</span>
  );
}

export function LinksManager({
  items,
  analytics,
  canManageLinks,
  selectedStore,
  initialSearch,
}: {
  items: QrCodeView[];
  analytics: StoreRow[];
  canManageLinks: boolean;
  selectedStore?: string;
  initialSearch?: string;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const dialogTitle = useId();
  const groups = useMemo(() => {
    const byStore = new Map<string, StoreGroup>();
    const byRank = new Map(analytics.map((row) => [row.storeId, row]));
    for (const item of items) {
      const group = byStore.get(item.storeId) ?? {
        id: item.storeId,
        name: item.storeName,
        city: item.city,
        codes: [],
        stats: byRank.get(item.storeId),
      };
      group.codes.push(item);
      byStore.set(group.id, group);
    }
    return [...byStore.values()].sort(
      (a, b) =>
        (b.stats?.humanScans ?? 0) - (a.stats?.humanScans ?? 0) || a.name.localeCompare(b.name),
    );
  }, [items, analytics]);

  const [search, setSearch] = useState(initialSearch ?? "");
  const [region, setRegion] = useState("");
  const [storeFilter, setStoreFilter] = useState(selectedStore);
  const [openStores, setOpenStores] = useState(
    () => new Set([selectedStore ?? groups[0]?.id].filter(Boolean)),
  );
  const [editing, setEditing] = useState<QrCodeView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const regions = new Map<string, number>();
  for (const group of groups) {
    if (group.city) regions.set(group.city, (regions.get(group.city) ?? 0) + 1);
  }
  const needle = search.trim().toLowerCase();
  const visible = groups.filter(
    (store) =>
      (!storeFilter || storeFilter === store.id) &&
      (!region || region === store.city) &&
      (store.name.toLowerCase().includes(needle) || store.city?.toLowerCase().includes(needle)),
  );
  const allExpanded = visible.length > 0 && visible.every((store) => openStores.has(store.id));

  function toggleStore(id: string) {
    setOpenStores((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setOpenStores((current) => {
      const next = new Set(current);
      for (const store of visible) {
        if (allExpanded) next.delete(store.id);
        else next.add(store.id);
      }
      return next;
    });
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setToast("Copied short link.");
    } catch {
      setToast("Could not copy. Open the short link to copy its address.");
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/v1/qr-codes/${editing.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          destinationUrl: fields.get("destination"),
          status: fields.get("status"),
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.error?.message ?? "The link could not be saved.");
      dialog.current?.close();
      setToast("Link updated.");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The link could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="workspace-card workspace-filter-form workspace-qr-filters">
        <label className="workspace-search">
          <WorkspaceIcon name="search" />
          <span className="sr-only">Search stores</span>
          <input
            className="workspace-field"
            type="search"
            placeholder="Filter stores by name or city"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <div className="workspace-qr-region" role="group" aria-label="Filter by city or cluster">
          <button
            type="button"
            aria-pressed={!region && !storeFilter}
            onClick={() => {
              setRegion("");
              setStoreFilter(undefined);
            }}
          >
            All stores ({groups.length})
          </button>
          {[...regions]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([city, count]) => (
              <button
                type="button"
                aria-pressed={!storeFilter && region === city}
                key={city}
                onClick={() => {
                  setRegion(city);
                  setStoreFilter(undefined);
                }}
              >
                {city} ({count})
              </button>
            ))}
        </div>
      </div>
      <section id="store-deployments" className="workspace-stack">
        <header className="workspace-between">
          <div className="workspace-inline">
            <h2 className="text-lg font-bold">Store deployments</h2>
            <span className="workspace-description" role="status">
              {visible.length} of {groups.length} locations
            </span>
          </div>
          {visible.length > 0 && (
            <button
              className="workspace-button workspace-button-secondary"
              type="button"
              onClick={toggleAll}
            >
              {allExpanded ? "Collapse all" : "Expand all"}
            </button>
          )}
        </header>
        {!visible.length && (
          <p className="workspace-card workspace-pad workspace-description">No matching stores.</p>
        )}
        {visible.map((store) => {
          const open = openStores.has(store.id);
          const active = store.codes.filter(
            (code) => code.storeActive && code.status === "ACTIVE",
          ).length;
          return (
            <article key={store.id} className="workspace-card workspace-deployment workspace-enter">
              <button
                type="button"
                className="workspace-deployment-toggle"
                aria-expanded={open}
                aria-controls={`store-qr-${store.id}`}
                onClick={() => toggleStore(store.id)}
              >
                <span className="workspace-icon-box">
                  <WorkspaceIcon name="store" />
                </span>
                <span className="workspace-deployment-label">
                  <span className="workspace-inline">
                    <strong>{store.name}</strong>
                    <span className={`workspace-pill${active ? " workspace-pill-positive" : ""}`}>
                      <span className="workspace-dot" />
                      {active}/{store.codes.length} active
                    </span>
                  </span>
                  <span className="workspace-description">
                    {store.city ?? "No city"} · {store.codes.length} QR codes
                  </span>
                </span>
                {store.stats && (
                  <span className="workspace-deployment-stats">
                    <span className="workspace-description">Scans (30 days)</span>
                    <span className="workspace-inline">
                      <strong>{numberLabel(store.stats.humanScans)}</strong>
                      <TrendPill value={store.stats.changePct} />
                    </span>
                  </span>
                )}
                <span className="workspace-icon-box workspace-deployment-chevron">
                  <WorkspaceIcon name="chevron" />
                </span>
              </button>
              <div id={`store-qr-${store.id}`} hidden={!open} className="workspace-deployment-body">
                {open && (
                  <div className="workspace-qr-grid">
                    {store.codes.map((code) => {
                      const meta = CHANNEL_META[code.channel];
                      const scans = store.stats?.channelMix.find(
                        (channel) => channel.channel === code.channel,
                      )?.humanScans;
                      const asset = `/api/v1/qr-codes/${code.id}/download`;
                      return (
                        <div key={code.id} className="workspace-qr-card">
                          <div className="workspace-between">
                            <span className="workspace-pill">
                              <span className="workspace-dot" style={{ color: meta.accent }} />
                              {meta.label}
                            </span>
                            <QrStatus qr={code} />
                          </div>
                          <h3>{meta.label} QR code</h3>
                          <div className="workspace-qr-preview">
                            <Image
                              unoptimized
                              src={`${asset}?format=svg&preview=1`}
                              width={72}
                              height={72}
                              alt={`${meta.label} QR code for ${store.name}`}
                            />
                            <div>
                              <small>Short link</small>
                              <div className="workspace-qr-short">
                                <a
                                  href={code.shortUrl}
                                  title={code.shortUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {code.shortUrl.replace(/^https?:\/\//, "")}
                                </a>
                                <button
                                  type="button"
                                  aria-label={`Copy ${meta.label} short link`}
                                  onClick={() => copy(code.shortUrl)}
                                >
                                  <WorkspaceIcon name="copy" width="15" height="15" />
                                </button>
                              </div>
                              <small>Destination</small>
                              <span className="workspace-qr-url" title={code.destinationUrl}>
                                {code.destinationUrl}
                              </span>
                            </div>
                          </div>
                          <div className="workspace-between workspace-qr-caption">
                            {scans !== undefined && <strong>{numberLabel(scans)} scans</strong>}
                            {code.isDemoDestination && (
                              <span className="workspace-pill workspace-demo">
                                Demo destination
                              </span>
                            )}
                          </div>
                          <div className="workspace-qr-card-actions">
                            {canManageLinks && (
                              <button
                                type="button"
                                className="workspace-button workspace-button-secondary"
                                onClick={() => {
                                  setError("");
                                  setEditing(code);
                                  dialog.current?.showModal();
                                }}
                              >
                                <WorkspaceIcon name="edit" width="14" height="14" />
                                Edit link
                              </button>
                            )}
                            <a
                              href={`${asset}?format=svg`}
                              className="workspace-button workspace-button-secondary"
                              download
                              aria-label={`Download ${meta.label} SVG`}
                            >
                              SVG
                            </a>
                            <a
                              href={`${asset}?format=png`}
                              className="workspace-button workspace-button-secondary"
                              download
                              aria-label={`Download ${meta.label} PNG`}
                            >
                              PNG
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {open && (
                  <div className="workspace-between workspace-deployment-footer">
                    <Link className="workspace-link" href={`/app/stores/${store.id}`}>
                      View store details
                    </Link>
                    <a
                      href={`/api/v1/qr-codes/download?storeId=${encodeURIComponent(store.id)}`}
                      className="workspace-link"
                    >
                      Download store pack
                    </a>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </section>
      <dialog
        ref={dialog}
        onClose={() => setEditing(null)}
        onCancel={(event) => {
          if (busy) event.preventDefault();
        }}
        className="workspace-card workspace-pad workspace-dialog"
        aria-labelledby={dialogTitle}
      >
        {editing && (
          <form key={editing.id} onSubmit={save} className="workspace-stack">
            <div>
              <h2 id={dialogTitle}>Edit {CHANNEL_META[editing.channel].label} link</h2>
              <p className="workspace-description">{editing.storeName}</p>
            </div>
            <label>
              Printed short URL{" "}
              <input className="workspace-field" value={editing.shortUrl} readOnly />
            </label>
            <label>
              Destination URL{" "}
              <input
                className="workspace-field"
                name="destination"
                type="url"
                defaultValue={editing.destinationUrl}
                maxLength={2048}
                required
              />
            </label>
            <label>
              Status{" "}
              <select className="workspace-field" name="status" defaultValue={editing.status}>
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </label>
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
                {busy ? "Saving…" : "Save changes"}
              </button>
            </div>
          </form>
        )}
      </dialog>
      {toast && (
        <div className="workspace-toast" role="status">
          {toast}
          <button type="button" aria-label="Dismiss message" onClick={() => setToast("")}>
            ×
          </button>
        </div>
      )}
    </>
  );
}
