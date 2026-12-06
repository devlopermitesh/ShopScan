import { randomUUID } from "node:crypto";
import { QRStatus } from "@/generated/prisma/client";
import { InvalidDestinationError, validateDestinationUrl } from "./destination";
import type { QrCache } from "./cache";
import { observe, timed } from "./metrics";
import { isQrSlug } from "./slug";
import { classifyRequest } from "./telemetry";
import type {
  QrCodeRepository,
  RedirectRecord,
  RedirectIdentity,
  ScanEventInput,
  ScanSink,
  TelemetryScheduler,
} from "./types";

export type RedirectDecision =
  | { kind: "REDIRECT"; destinationUrl: string; qr: RedirectRecord }
  | { kind: "NOT_FOUND" }
  | { kind: "INACTIVE"; reason: "PAUSED" | "ARCHIVED" | "STORE_UNAVAILABLE" }
  | { kind: "UNSAFE_DESTINATION" }
  | { kind: "UNAVAILABLE" };

interface RedirectCacheDeps {
  entries: QrCache;
  readCurrent: (identity: RedirectIdentity) => Promise<RedirectRecord | null>;
}

export async function resolveRedirect(
  slug: string,
  qrCodes: Pick<QrCodeRepository, "findForRedirect">,
  cache?: RedirectCacheDeps,
): Promise<RedirectDecision> {
  if (!isQrSlug(slug)) return { kind: "NOT_FOUND" };
  const identity = await cache?.entries.get(slug);
  if (identity && cache) {
    const qr = await timed("qr.db.eligibility.duration", () => cache.readCurrent(identity));
    if (qr) {
      observe("qr.cache.hit");
      return redirectDecision(qr);
    }
  }
  if (cache) observe("qr.cache.miss");
  const qr = await timed("qr.db.lookup.duration", () => qrCodes.findForRedirect(slug));
  const decision = redirectDecision(qr);
  if (cache && identity !== undefined && decision.kind === "REDIRECT") {
    await cache.entries.set(decision.qr);
  }
  return decision;
}

function redirectDecision(qr: RedirectRecord | null): RedirectDecision {
  if (!qr) return { kind: "NOT_FOUND" };

  if (qr.status === QRStatus.PAUSED) return { kind: "INACTIVE", reason: "PAUSED" };
  if (qr.status === QRStatus.ARCHIVED) return { kind: "INACTIVE", reason: "ARCHIVED" };
  if (qr.status !== QRStatus.ACTIVE || !qr.store.isActive || qr.store.deletedAt !== null) {
    return { kind: "INACTIVE", reason: "STORE_UNAVAILABLE" };
  }

  try {
    return { kind: "REDIRECT", destinationUrl: validateDestinationUrl(qr.destinationUrl), qr };
  } catch (error) {
    if (error instanceof InvalidDestinationError) return { kind: "UNSAFE_DESTINATION" };
    throw error;
  }
}

export interface PublicRedirectDeps {
  cache?: RedirectCacheDeps;
  qrCodes: Pick<QrCodeRepository, "findForRedirect">;
  scanSink: ScanSink;
  scheduler: TelemetryScheduler;
  now?: () => Date;
}

/**
 * The redirect decision never awaits telemetry. `after()` is best-effort:
 * function termination can lose the write. Do not describe this as exactly-once.
 */
export async function handlePublicRedirect(
  slug: string,
  headers: Headers,
  deps: PublicRedirectDeps,
): Promise<RedirectDecision> {
  const decision = await resolveRedirect(slug, deps.qrCodes, deps.cache);
  if (decision.kind !== "REDIRECT") return decision;

  const event: ScanEventInput = {
    companyId: decision.qr.companyId,
    storeId: decision.qr.storeId,
    qrCodeId: decision.qr.id,
    channelId: decision.qr.channelId,
    scannedAt: deps.now?.() ?? new Date(),
    ...classifyRequest(headers),
    ingestionKey: randomUUID(),
  };

  try {
    deps.scheduler(async () => {
      try {
        await deps.scanSink.recordScan(event);
      } catch {
        // Telemetry outage must never affect an already-issued redirect.
      }
    });
  } catch {
    // Some runtimes may reject registration; still return the redirect.
  }

  return decision;
}
