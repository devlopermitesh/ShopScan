import type { Permission } from "@/features/auth/permissions";
import { prismaChannelRepository } from "@/features/channels/repository";
import type { ChannelRepository } from "@/features/channels/types";
import { prismaStoreRepository } from "@/features/stores/repository";
import type { StoreRepository } from "@/features/stores/types";
import type { ApiErrorCode } from "@/lib/api/response";
import type { TenantContext } from "@/lib/auth/context";
import { InvalidDestinationError, validateDestinationUrl } from "./destination";
import { prismaQrCodeRepository } from "./repository";
import type { CreateQrCodeInput, ListQrCodesQuery, UpdateQrCodeInput } from "./schemas";
import type { QrCodeRepository, QrCodeView } from "./types";
import { toQrCodeView } from "./views";

export class QrServiceError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "QrServiceError";
  }
}

export interface QrServiceDeps {
  qrCodes: QrCodeRepository;
  channels?: Pick<ChannelRepository, "findById">;
  stores?: Pick<StoreRepository, "findById">;
}

export const defaultQrDeps: QrServiceDeps = {
  qrCodes: prismaQrCodeRepository,
  channels: prismaChannelRepository,
  stores: prismaStoreRepository,
};

function assertPermission(context: TenantContext, permission: Permission): void {
  if (!context.permissions.includes(permission)) {
    throw new QrServiceError("UNAUTHORIZED", "Permission denied", 403);
  }
}

export async function listQrCodes(
  context: TenantContext,
  query: ListQrCodesQuery,
  deps: QrServiceDeps = defaultQrDeps,
): Promise<QrCodeView[]> {
  assertPermission(context, "links:read");

  const rows = await deps.qrCodes.list({ ...query, companyId: context.companyId });
  return rows.map(toQrCodeView);
}

export async function listWorkspaceQrCodes(
  context: TenantContext,
  storeId?: string,
  deps: QrServiceDeps = defaultQrDeps,
): Promise<QrCodeView[]> {
  assertPermission(context, "links:read");
  const rows = await deps.qrCodes.list({ companyId: context.companyId, storeId, limit: null });
  return rows.map(toQrCodeView);
}

export async function getQrCodeForDownload(
  context: TenantContext,
  qrCodeId: string,
  deps: QrServiceDeps = defaultQrDeps,
): Promise<QrCodeView> {
  assertPermission(context, "links:read");

  const qr = await deps.qrCodes.findById({ companyId: context.companyId, qrCodeId });
  if (!qr) throw new QrServiceError("NOT_FOUND", "QR code not found", 404);
  return toQrCodeView(qr);
}

export async function createQrCode(
  context: TenantContext,
  input: CreateQrCodeInput,
  deps: QrServiceDeps = defaultQrDeps,
): Promise<QrCodeView> {
  assertPermission(context, "links:write");

  const stores = deps.stores ?? prismaStoreRepository;
  const channels = deps.channels ?? prismaChannelRepository;
  const store = await stores.findById({
    companyId: context.companyId,
    storeId: input.storeId,
  });
  if (!store) throw new QrServiceError("NOT_FOUND", "Store not found", 404);

  const channel = await channels.findById({
    companyId: context.companyId,
    channelId: input.channelId,
  });
  if (!channel) throw new QrServiceError("NOT_FOUND", "Channel not found", 404);
  if (channel.archivedAt) {
    throw new QrServiceError(
      "BAD_REQUEST",
      "Archived channels cannot be used for new QR codes",
      400,
    );
  }

  let destinationUrl = input.destinationUrl;
  if (input.reuseQrId) {
    const source = await deps.qrCodes.findById({
      companyId: context.companyId,
      qrCodeId: input.reuseQrId,
    });
    if (!source) throw new QrServiceError("NOT_FOUND", "Source QR code not found", 404);
    destinationUrl = source.destinationUrl;
  }
  if (!destinationUrl) {
    throw new QrServiceError("BAD_REQUEST", "Destination URL is required", 400);
  }

  try {
    validateDestinationUrl(destinationUrl);
  } catch (error) {
    if (error instanceof InvalidDestinationError) {
      throw new QrServiceError("INVALID_DESTINATION", error.message, 422);
    }
    throw error;
  }

  const qr = await deps.qrCodes.create({
    companyId: context.companyId,
    storeId: input.storeId,
    channelId: input.channelId,
    destinationUrl,
  });
  return toQrCodeView(qr);
}

export async function updateQrCode(
  context: TenantContext,
  qrCodeId: string,
  input: UpdateQrCodeInput,
  deps: QrServiceDeps = defaultQrDeps,
): Promise<QrCodeView> {
  assertPermission(context, "links:write");

  const data: UpdateQrCodeInput = {};
  if (input.destinationUrl !== undefined) {
    try {
      data.destinationUrl = validateDestinationUrl(input.destinationUrl);
    } catch (error) {
      if (error instanceof InvalidDestinationError) {
        throw new QrServiceError("INVALID_DESTINATION", error.message, 422);
      }
      throw error;
    }
  }
  if (input.status !== undefined) data.status = input.status;

  const qr = await deps.qrCodes.update({ companyId: context.companyId, qrCodeId, data });
  if (!qr) throw new QrServiceError("NOT_FOUND", "QR code not found", 404);
  return toQrCodeView(qr);
}
