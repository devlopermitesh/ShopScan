import { Prisma } from "@/generated/prisma/client";
import type { ApiErrorCode } from "@/lib/api/response";
import type { TenantContext } from "@/lib/auth/context";
import type { CompanyWithSubscription } from "@/features/companies/types";
import { getWorkspaceEntitlements } from "@/features/entitlements/service";
import { InvalidDestinationError, validateDestinationUrl } from "@/features/qr/destination";
import { prismaChannelRepository } from "./repository";
import type { CreateChannelInput, UpdateChannelInput } from "./schemas";
import type { ChannelRepository, ChannelView } from "./types";

export class ChannelServiceError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ChannelServiceError";
  }
}

type WorkspaceContext = TenantContext & { company: CompanyWithSubscription };

export interface ChannelServiceDeps {
  channels: ChannelRepository;
}

export const defaultChannelDeps: ChannelServiceDeps = {
  channels: prismaChannelRepository,
};

function assertCustomization(context: WorkspaceContext) {
  if (!getWorkspaceEntitlements(context).canCustomizeChannels) {
    throw new ChannelServiceError("UNAUTHORIZED", "Channel customization is unavailable", 403);
  }
}

function validateUrl(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return validateDestinationUrl(value);
  } catch (error) {
    if (error instanceof InvalidDestinationError) {
      throw new ChannelServiceError("INVALID_DESTINATION", error.message, 422);
    }
    throw error;
  }
}

export async function listChannels(
  context: TenantContext,
  includeArchived = false,
  deps: ChannelServiceDeps = defaultChannelDeps,
): Promise<ChannelView[]> {
  if (!context.permissions.includes("links:read")) {
    throw new ChannelServiceError("UNAUTHORIZED", "Permission denied", 403);
  }
  return deps.channels.list({ companyId: context.companyId, includeArchived });
}

export async function createChannel(
  context: WorkspaceContext,
  input: CreateChannelInput,
  deps: ChannelServiceDeps = defaultChannelDeps,
): Promise<ChannelView> {
  assertCustomization(context);
  try {
    return await deps.channels.create({
      companyId: context.companyId,
      key: input.key,
      name: input.name,
      icon: input.icon,
      defaultDestinationUrl: validateUrl(input.defaultDestinationUrl),
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new ChannelServiceError("CONFLICT", "Channel key already exists", 409);
    }
    throw error;
  }
}

export async function updateChannel(
  context: WorkspaceContext,
  channelId: string,
  input: UpdateChannelInput,
  deps: ChannelServiceDeps = defaultChannelDeps,
): Promise<ChannelView> {
  assertCustomization(context);
  const channel = await deps.channels.update({
    companyId: context.companyId,
    channelId,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.icon !== undefined ? { icon: input.icon } : {}),
    ...(input.defaultDestinationUrl !== undefined
      ? { defaultDestinationUrl: validateUrl(input.defaultDestinationUrl ?? undefined) }
      : {}),
    ...(input.archived !== undefined ? { archived: input.archived } : {}),
  });
  if (!channel) throw new ChannelServiceError("NOT_FOUND", "Channel not found", 404);
  return channel;
}
