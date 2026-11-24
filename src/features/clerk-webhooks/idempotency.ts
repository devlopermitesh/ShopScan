import { createHash } from "node:crypto";
import type { ClerkWebhookEventInput } from "./types";

function stableStringify(value: unknown): string {
  if (value === undefined || value === null) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(",")}]`;

  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  return `{${entries.map(([key, child]) => `${JSON.stringify(key)}:${stableStringify(child)}`).join(",")}}`;
}

/**
 * Clerk resends can carry a new svix-id while repeating the same signed event.
 * Fingerprint the logical event instead of the delivery header so replays are
 * still caught by the unique providerEventId constraint.
 */
export function clerkEventFingerprint(event: ClerkWebhookEventInput): string {
  return createHash("sha256")
    .update(
      stableStringify({
        type: event.type,
        data: event.data,
        timestamp: event.timestamp ?? null,
        instanceId: event.instanceId ?? null,
      }),
    )
    .digest("hex");
}

export function buildProviderEventKey(event: ClerkWebhookEventInput): string {
  return `clerk:${clerkEventFingerprint(event)}`;
}
