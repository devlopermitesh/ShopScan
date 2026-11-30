import { describe, expect, it } from "vitest";
import { QRStatus } from "@/generated/prisma/client";
import { generateQrSlug } from "./slug";
import { handlePublicRedirect, resolveRedirect } from "./redirect";
import type { QrCodeRepository, RedirectRecord } from "./types";

const MOBILE_HEADERS = new Headers({
  "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148",
});

function makeQr(overrides: Partial<RedirectRecord> = {}): RedirectRecord {
  return {
    id: "qr-1",
    companyId: "company-a",
    storeId: "store-a",
    channelId: "channel-instagram",
    channel: {
      id: "channel-instagram",
      key: "instagram",
      name: "Instagram",
      icon: "instagram",
    },
    slug: generateQrSlug(),
    destinationUrl: "https://example.com/demo/instagram",
    status: QRStatus.ACTIVE,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    store: { id: "store-a", isActive: true, deletedAt: null },
    ...overrides,
  };
}

function fakeQrRepo(qr: RedirectRecord | null): Pick<QrCodeRepository, "findForRedirect"> {
  return { findForRedirect: async () => qr };
}

describe("public redirect", () => {
  it("returns the current destination for an active QR", async () => {
    const qr = makeQr();
    const decision = await resolveRedirect(qr.slug, fakeQrRepo(qr));

    expect(decision).toMatchObject({ kind: "REDIRECT", destinationUrl: qr.destinationUrl });
  });

  it("uses the edited destination, not a cached original, on a later request", async () => {
    const qr = makeQr();
    const repo = fakeQrRepo(qr);

    expect(await resolveRedirect(qr.slug, repo)).toMatchObject({ kind: "REDIRECT" });

    qr.destinationUrl = "https://www.example.com/instagram/updated";
    qr.updatedAt = new Date("2026-02-01T00:00:00Z");

    expect(await resolveRedirect(qr.slug, repo)).toMatchObject({
      kind: "REDIRECT",
      destinationUrl: "https://www.example.com/instagram/updated",
    });
  });

  it("does not redirect paused, archived, deleted-store or unknown links", async () => {
    expect(
      await resolveRedirect(generateQrSlug(), fakeQrRepo(makeQr({ status: QRStatus.PAUSED }))),
    ).toEqual({ kind: "INACTIVE", reason: "PAUSED" });
    expect(
      await resolveRedirect(generateQrSlug(), fakeQrRepo(makeQr({ status: QRStatus.ARCHIVED }))),
    ).toEqual({ kind: "INACTIVE", reason: "ARCHIVED" });
    expect(
      await resolveRedirect(
        generateQrSlug(),
        fakeQrRepo(makeQr({ store: { id: "store-a", isActive: false, deletedAt: null } })),
      ),
    ).toEqual({ kind: "INACTIVE", reason: "STORE_UNAVAILABLE" });
    expect(await resolveRedirect(generateQrSlug(), fakeQrRepo(null))).toEqual({
      kind: "NOT_FOUND",
    });
    expect(await resolveRedirect("ghansoli-ig", fakeQrRepo(makeQr()))).toEqual({
      kind: "NOT_FOUND",
    });
  });

  it("never redirects to a destination that fails validation", async () => {
    const qr = makeQr({ destinationUrl: "javascript:alert(1)" });
    expect(await resolveRedirect(qr.slug, fakeQrRepo(qr))).toEqual({
      kind: "UNSAFE_DESTINATION",
    });
  });

  it("still returns a redirect when telemetry fails", async () => {
    const qr = makeQr();
    const tasks: Array<() => Promise<void>> = [];
    const decision = await handlePublicRedirect(qr.slug, MOBILE_HEADERS, {
      qrCodes: fakeQrRepo(qr),
      scanSink: {
        recordScan: async () => {
          throw new Error("database unavailable");
        },
      },
      scheduler: (task) => {
        tasks.push(task);
      },
      now: () => new Date("2026-01-01T12:00:00Z"),
    });

    expect(decision.kind).toBe("REDIRECT");
    expect(tasks).toHaveLength(1);
    await expect(tasks[0]?.()).resolves.toBeUndefined();
  });

  it("does not schedule telemetry for a non-redirect decision", async () => {
    let scheduled = 0;
    const decision = await handlePublicRedirect(generateQrSlug(), MOBILE_HEADERS, {
      qrCodes: fakeQrRepo(null),
      scanSink: { recordScan: async () => undefined },
      scheduler: () => {
        scheduled += 1;
      },
    });

    expect(decision.kind).toBe("NOT_FOUND");
    expect(scheduled).toBe(0);
  });
});
