import { Prisma } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/client";
import { istBusinessDate } from "./business-date";
import { getQrCache } from "./cache";
import { generateQrSlug } from "./slug";
import type { QrCodeRepository, QrCodeWithStore, RedirectIdentity, RedirectRecord } from "./types";

const STORE_SELECT = {
  id: true,
  name: true,
  city: true,
  isActive: true,
  deletedAt: true,
} as const;

const CHANNEL_SELECT = { id: true, key: true, name: true, icon: true } as const;

// One primary-database snapshot binds the untrusted cache identity to this slug
// and reads every mutable redirect field. A late SET or failed DEL is harmless.
export async function readCurrentRedirect(
  identity: RedirectIdentity,
): Promise<RedirectRecord | null> {
  const rows = await getPrisma().$queryRaw<
    Array<{
      status: RedirectRecord["status"];
      destinationUrl: string;
      isActive: boolean;
      deletedAt: Date | null;
    }>
  >`
    SELECT q.status, q."destinationUrl", s."isActive", s."deletedAt"
    FROM "QRCode" q JOIN "Store" s ON s.id = q."storeId" AND s."companyId" = q."companyId"
    WHERE q.id = ${identity.id} AND q.slug = ${identity.slug}
      AND q."companyId" = ${identity.companyId} AND q."storeId" = ${identity.storeId}
      AND q."channelId" = ${identity.channelId}
  `;
  if (!rows[0]) return null;
  const { status, destinationUrl, isActive, deletedAt } = rows[0];
  return { ...identity, status, destinationUrl, store: { isActive, deletedAt } };
}

function findById({ companyId, qrCodeId }: { companyId: string; qrCodeId: string }) {
  return getPrisma().qRCode.findFirst({
    where: { id: qrCodeId, companyId, store: { deletedAt: null } },
    include: { store: { select: STORE_SELECT }, channel: { select: CHANNEL_SELECT } },
  });
}

export const prismaQrCodeRepository: QrCodeRepository = {
  async list(params): Promise<QrCodeWithStore[]> {
    return getPrisma().qRCode.findMany({
      where: {
        companyId: params.companyId,
        ...(params.storeId ? { storeId: params.storeId } : {}),
        ...(params.channelId ? { channelId: params.channelId } : {}),
        store: {
          deletedAt: null,
          ...(params.search
            ? { name: { contains: params.search, mode: "insensitive" as const } }
            : {}),
        },
      },
      include: { store: { select: STORE_SELECT }, channel: { select: CHANNEL_SELECT } },
      orderBy: [{ createdAt: "asc" as const }, { id: "asc" as const }],
      take: params.limit === null ? undefined : (params.limit ?? 200),
    });
  },

  findById({ companyId, qrCodeId }): Promise<QrCodeWithStore | null> {
    return findById({ companyId, qrCodeId });
  },

  findForRedirect(slug: string): Promise<RedirectRecord | null> {
    return getPrisma().qRCode.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        companyId: true,
        storeId: true,
        channelId: true,
        status: true,
        destinationUrl: true,
        store: { select: { isActive: true, deletedAt: true } },
      },
    });
  },

  create(input): Promise<QrCodeWithStore> {
    return getPrisma().qRCode.upsert({
      where: { storeId_channelId: { storeId: input.storeId, channelId: input.channelId } },
      create: {
        companyId: input.companyId,
        storeId: input.storeId,
        channelId: input.channelId,
        slug: generateQrSlug(),
        destinationUrl: input.destinationUrl,
      },
      update: {},
      include: { store: { select: STORE_SELECT }, channel: { select: CHANNEL_SELECT } },
    });
  },

  async update({ companyId, qrCodeId, data }): Promise<QrCodeWithStore | null> {
    const result = await getPrisma().qRCode.updateManyAndReturn({
      select: { slug: true },
      where: { id: qrCodeId, companyId, store: { deletedAt: null } },
      data: {
        ...(data.destinationUrl !== undefined ? { destinationUrl: data.destinationUrl } : {}),
        ...(data.status !== undefined ? { status: data.status } : {}),
      },
    });

    if (!result[0]) return null;
    await getQrCache()?.invalidate([result[0].slug]);
    return findById({ companyId, qrCodeId });
  },

  async recordScan(event) {
    const date = istBusinessDate(event.scannedAt);

    try {
      await getPrisma().$transaction(async (tx) => {
        await tx.scan.create({
          data: {
            companyId: event.companyId,
            storeId: event.storeId,
            qrCodeId: event.qrCodeId,
            channelId: event.channelId,
            scannedAt: event.scannedAt,
            deviceType: event.deviceType,
            os: event.os,
            isBot: event.isBot,
            ingestionKey: event.ingestionKey,
          },
        });

        await tx.scanDaily.upsert({
          where: {
            qrCodeId_date_deviceType_isBot: {
              qrCodeId: event.qrCodeId,
              date,
              deviceType: event.deviceType,
              isBot: event.isBot,
            },
          },
          create: {
            companyId: event.companyId,
            qrCodeId: event.qrCodeId,
            date,
            deviceType: event.deviceType,
            isBot: event.isBot,
            rawHits: 1,
            humanScans: event.isBot ? 0 : 1,
          },
          update: {
            rawHits: { increment: 1 },
            ...(event.isBot ? {} : { humanScans: { increment: 1 } }),
          },
        });
      });
    } catch (error) {
      // Retry dedupe key collided. This is not a second independent visit.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        return;
      }
      throw error;
    }
  },
};
