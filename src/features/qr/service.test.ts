import { describe, expect, it } from "vitest";
import type { Permission } from "@/features/auth/permissions";
import type { ChannelView } from "@/features/channels/types";
import type { Company } from "@/features/companies/types";
import { QRStatus } from "@/generated/prisma/client";
import type { TenantContext } from "@/lib/auth/context";
import { updateQrCodeSchema } from "./schemas";
import { createQrCode, listQrCodes, updateQrCode } from "./service";
import type { QrCodeRepository, QrCodeWithStore } from "./types";

function makeContext(id: string, permissions: readonly Permission[]): TenantContext {
  const company: Company = {
    id,
    clerkOrgId: `org_${id}`,
    name: `Company ${id}`,
    reportEmail: null,
    timezone: "Asia/Kolkata",
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
  };
  return {
    userId: "user-1",
    orgId: `org_${id}`,
    orgRole: "org:admin",
    orgSlug: null,
    companyId: id,
    company,
    permissions,
  };
}

function makeQr(companyId: string): QrCodeWithStore {
  return {
    id: "qr-a",
    companyId,
    storeId: "store-a",
    channelId: "channel-instagram",
    slug: "s_test123456789",
    destinationUrl: "https://example.com/demo/instagram",
    status: QRStatus.ACTIVE,
    createdAt: new Date("2026-01-01T00:00:00Z"),
    updatedAt: new Date("2026-01-01T00:00:00Z"),
    store: {
      id: "store-a",
      name: "Ghansoli",
      city: "Navi Mumbai",
      isActive: true,
      deletedAt: null,
    },
    channel: {
      id: "channel-instagram",
      key: "instagram",
      name: "Instagram",
      icon: "instagram",
    },
  };
}

function fakeRepository(qr: QrCodeWithStore) {
  const calls: Array<{ method: string; companyId: string; payload?: unknown }> = [];
  let current = qr;
  const repository: QrCodeRepository = {
    async list(params) {
      calls.push({ method: "list", companyId: params.companyId, payload: params });
      return params.companyId === qr.companyId ? [current] : [];
    },
    async create(input) {
      current = {
        ...current,
        storeId: input.storeId,
        channelId: input.channelId,
        destinationUrl: input.destinationUrl,
        slug: `s_created_${input.channelId}`,
      };
      return current;
    },
    async findById({ companyId, qrCodeId }) {
      calls.push({ method: "findById", companyId, payload: { qrCodeId } });
      return companyId === current.companyId && qrCodeId === current.id ? current : null;
    },
    async findForRedirect() {
      return null;
    },
    async update({ companyId, qrCodeId, data }) {
      calls.push({ method: "update", companyId, payload: { qrCodeId, data } });
      if (companyId !== current.companyId || qrCodeId !== current.id) return null;
      current = { ...current, ...data };
      return current;
    },
    async recordScan() {
      calls.push({ method: "recordScan", companyId: current.companyId });
    },
  };
  return { repository, calls, current: () => current };
}

const viewer = () => makeContext("company-b", ["links:read", "reports:read"]);
const manager = () => makeContext("company-a", ["links:read", "links:write"]);

const activeChannel = {
  id: "channel-instagram",
  companyId: "company-a",
  key: "instagram",
  name: "Instagram",
  icon: "instagram",
  accent: "#E1306C",
  defaultDestinationUrl: null,
  archivedAt: null,
};

function fakeLookupDeps(channel: ChannelView = activeChannel) {
  return {
    channels: {
      findById: async ({ channelId }: { channelId: string }) =>
        channelId === channel.id ? channel : null,
    },
    stores: {
      findById: async ({ storeId }: { storeId: string }) =>
        storeId === "store-a"
          ? {
              id: "store-a",
              companyId: "company-a",
              name: "Ghansoli",
              city: "Navi Mumbai",
              isActive: true,
              deletedAt: null,
              createdAt: new Date("2026-01-01T00:00:00Z"),
              updatedAt: new Date("2026-01-01T00:00:00Z"),
            }
          : null,
    },
  };
}

describe("QR link service", () => {
  it("scopes listing to the session company and builds immutable short URLs", async () => {
    const { repository, calls } = fakeRepository(makeQr("company-a"));

    const items = await listQrCodes(
      makeContext("company-a", ["links:read"]),
      { limit: 200 },
      { qrCodes: repository },
    );

    expect(calls[0]).toMatchObject({ method: "list", companyId: "company-a" });
    expect(items).toHaveLength(1);
    expect(items[0]?.shortUrl).toBe(`http://localhost:3000/r/${items[0]?.slug}`);
    expect(items[0]?.isDemoDestination).toBe(true);
  });

  it("rejects unsafe destinations before any database write", async () => {
    const { repository, calls } = fakeRepository(makeQr("company-a"));
    const input = { destinationUrl: "javascript:alert(1)" };
    const parsed = updateQrCodeSchema.parse(input);

    await expect(
      updateQrCode(manager(), "qr-a", parsed, { qrCodes: repository }),
    ).rejects.toMatchObject({ code: "INVALID_DESTINATION", status: 422 });
    expect(calls.some((call) => call.method === "update")).toBe(false);
  });

  it("cannot update another tenant's QR", async () => {
    const { repository } = fakeRepository(makeQr("company-a"));

    await expect(
      updateQrCode(viewer(), "qr-a", { status: QRStatus.PAUSED }, { qrCodes: repository }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED", status: 403 });

    const outsiderWithWrite = makeContext("company-b", ["links:read", "links:write"]);
    await expect(
      updateQrCode(outsiderWithWrite, "qr-a", { status: QRStatus.PAUSED }, { qrCodes: repository }),
    ).rejects.toMatchObject({ code: "NOT_FOUND", status: 404 });
  });

  it("updates the destination without changing the slug", async () => {
    const { repository, current } = fakeRepository(makeQr("company-a"));
    const originalSlug = current().slug;

    const result = await updateQrCode(
      manager(),
      "qr-a",
      { destinationUrl: "https://www.example.com/real-store" },
      { qrCodes: repository },
    );

    expect(result.destinationUrl).toBe("https://www.example.com/real-store");
    expect(result.slug).toBe(originalSlug);
    expect(current().slug).toBe(originalSlug);
  });

  it("creates a QR only with an in-tenant store and active channel", async () => {
    const { repository } = fakeRepository(makeQr("company-a"));

    const created = await createQrCode(
      manager(),
      {
        storeId: "store-a",
        channelId: "channel-instagram",
        destinationUrl: "https://www.example.com/real-store",
      },
      { qrCodes: repository, ...fakeLookupDeps() },
    );

    expect(created.destinationUrl).toBe("https://www.example.com/real-store");
    expect(created.channelName).toBe("Instagram");
  });

  it("rejects archived channels and unsafe explicit destinations", async () => {
    const { repository } = fakeRepository(makeQr("company-a"));
    const archived = { ...activeChannel, archivedAt: "2026-01-02T00:00:00.000Z" };

    await expect(
      createQrCode(
        manager(),
        {
          storeId: "store-a",
          channelId: archived.id,
          destinationUrl: "https://www.example.com/real-store",
        },
        { qrCodes: repository, ...fakeLookupDeps(archived) },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST", status: 400 });

    await expect(
      createQrCode(
        manager(),
        {
          storeId: "store-a",
          channelId: activeChannel.id,
          destinationUrl: "javascript:alert(1)",
        },
        { qrCodes: repository, ...fakeLookupDeps() },
      ),
    ).rejects.toMatchObject({ code: "INVALID_DESTINATION", status: 422 });
  });
});
