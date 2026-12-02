"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CHANNEL_ICONS } from "@/features/channels/meta";
import { channelPresentation } from "@/features/channels/presentation";
import type { ChannelView } from "@/features/channels/types";

export function ChannelManager({
  initialItems,
  canManage,
}: {
  initialItems: ChannelView[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [icon, setIcon] = useState<string>("generic");
  const [destination, setDestination] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function request(url: string, method: string, body: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok)
        throw new Error(payload?.error?.message ?? "The channel could not be saved.");
      setItems((current) =>
        method === "POST"
          ? [...current, payload as ChannelView]
          : current.map((item) => (item.id === (payload as ChannelView).id ? payload : item)),
      );
      setNotice(method === "POST" ? "Channel created." : "Channel updated.");
      if (method === "POST") {
        setKey("");
        setName("");
        setIcon("generic");
        setDestination("");
      }
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The channel could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void request("/api/v1/channels", "POST", {
      key,
      name,
      icon,
      ...(destination ? { defaultDestinationUrl: destination } : {}),
    });
  }

  return (
    <div className="workspace-stack">
      {error && (
        <p className="workspace-error-text" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="workspace-description" role="status">
          {notice}
        </p>
      )}
      <section className="workspace-card workspace-pad">
        <h2>Workspace channels</h2>
        <p className="workspace-description">
          Keys are permanent so existing QR reports keep working. Names, icons and default
          destinations can be changed.
        </p>
        <ul className="workspace-device-list mt-4">
          {items.map((item) => {
            const presentation = channelPresentation(item.key, item.name);
            return (
              <li key={item.id} className="workspace-between">
                <span className="workspace-inline">
                  <i className="workspace-dot" style={{ color: item.accent }} />
                  <strong>{presentation.label}</strong>
                  <span className="workspace-description">{item.key}</span>
                  {item.archivedAt && (
                    <span className="workspace-pill workspace-demo">Archived</span>
                  )}
                </span>
                {canManage && (
                  <form
                    className="workspace-filter-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      const form = new FormData(event.currentTarget);
                      void request(`/api/v1/channels/${item.id}`, "PATCH", {
                        name: String(form.get("name") ?? "").trim(),
                        icon: String(form.get("icon") ?? "generic"),
                        defaultDestinationUrl: String(form.get("destination") ?? "").trim() || null,
                        archived: form.get("archived") === "1",
                      });
                    }}
                  >
                    <input
                      className="workspace-field"
                      name="name"
                      defaultValue={item.name}
                      maxLength={40}
                      aria-label={`Name for ${item.key}`}
                    />
                    <select
                      className="workspace-field"
                      name="icon"
                      defaultValue={item.icon}
                      aria-label={`Icon for ${item.key}`}
                    >
                      {CHANNEL_ICONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <input
                      className="workspace-field"
                      name="destination"
                      type="url"
                      defaultValue={item.defaultDestinationUrl ?? ""}
                      placeholder="Default destination"
                      maxLength={2048}
                      aria-label={`Default destination for ${item.key}`}
                    />
                    <label className="workspace-inline">
                      <input
                        type="checkbox"
                        name="archived"
                        value="1"
                        defaultChecked={item.archivedAt !== null}
                      />
                      Archived
                    </label>
                    <button className="workspace-button workspace-button-secondary" disabled={busy}>
                      Save
                    </button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      </section>
      {canManage && (
        <section className="workspace-card workspace-pad">
          <h2>Add a channel</h2>
          <form onSubmit={create} className="workspace-filter-form">
            <label>
              Key
              <input
                className="workspace-field"
                value={key}
                onChange={(event) => setKey(event.target.value.toLowerCase())}
                pattern="[a-z][a-z0-9_]{1,39}"
                maxLength={40}
                required
              />
            </label>
            <label>
              Name
              <input
                className="workspace-field"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
                required
              />
            </label>
            <label>
              Icon
              <select
                className="workspace-field"
                value={icon}
                onChange={(event) => setIcon(event.target.value)}
              >
                {CHANNEL_ICONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Default destination
              <input
                className="workspace-field"
                type="url"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
                maxLength={2048}
              />
            </label>
            <button className="workspace-button workspace-button-primary" disabled={busy}>
              Create channel
            </button>
          </form>
        </section>
      )}
      {!canManage && (
        <p className="workspace-card workspace-pad workspace-description">
          Channel customization requires an admin role and a plan with custom channels enabled.
        </p>
      )}
      {!items.length && (
        <p className="workspace-card workspace-pad workspace-description">No channels available.</p>
      )}
    </div>
  );
}
