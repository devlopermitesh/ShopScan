import type { Permission } from "@/features/auth/permissions";
import type { ApiErrorCode } from "@/lib/api/response";
import type { TenantContext } from "@/lib/auth/context";
import { InvalidDestinationError, validateDestinationUrl } from "./destination";
import { prismaQrCodeRepository } from "./repository";
import type { ListQrCodesQuery, UpdateQrCodeInput } from "./schemas";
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
}

export const defaultQrDeps: QrServiceDeps = {
  qrCodes: prismaQrCodeRepository,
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

/** The slug is never accepted or changed here; only destination/state are editable. */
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
