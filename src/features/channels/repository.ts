import { Prisma, type Channel } from "@/generated/prisma/client";
import { getPrisma } from "@/lib/db/client";
import { DEFAULT_CHANNELS } from "./defaults";
import { channelAccent } from "./meta";
import type { ChannelRepository, ChannelView } from "./types";

type DbClient = Prisma.TransactionClient | ReturnType<typeof getPrisma>;

function toView(row: Channel): ChannelView {
  return {
    id: row.id,
    companyId: row.companyId,
    key: row.key,
    name: row.name,
    icon: row.icon,
    accent: channelAccent(row.icon),
    defaultDestinationUrl: row.defaultDestinationUrl,
    archivedAt: row.archivedAt?.toISOString() ?? null,
  };
}

export async function ensureDefaultChannels(companyId: string, client: DbClient = getPrisma()) {
  await client.channel.createMany({
    data: DEFAULT_CHANNELS.map((channel) => ({
      companyId,
      key: channel.key,
      name: channel.name,
      icon: channel.icon,
    })),
    skipDuplicates: true,
  });
}

export const prismaChannelRepository: ChannelRepository = {
  async list({ companyId, includeArchived = false }) {
    const rows = await getPrisma().channel.findMany({
      where: { companyId, ...(includeArchived ? {} : { archivedAt: null }) },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    });
    return rows.map(toView);
  },

  async findById({ companyId, channelId }) {
    const row = await getPrisma().channel.findFirst({ where: { id: channelId, companyId } });
    return row ? toView(row) : null;
  },

  async findByKey({ companyId, key }) {
    const row = await getPrisma().channel.findFirst({ where: { key, companyId } });
    return row ? toView(row) : null;
  },

  async create(input) {
    const row = await getPrisma().channel.create({ data: input });
    return toView(row);
  },

  async update(input) {
    const result = await getPrisma().channel.updateMany({
      where: { id: input.channelId, companyId: input.companyId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        ...(input.defaultDestinationUrl !== undefined
          ? { defaultDestinationUrl: input.defaultDestinationUrl }
          : {}),
        ...(input.archived !== undefined ? { archivedAt: input.archived ? new Date() : null } : {}),
      },
    });
    if (result.count === 0) return null;
    return this.findById({ companyId: input.companyId, channelId: input.channelId });
  },

  ensureDefaults(companyId) {
    return ensureDefaultChannels(companyId);
  },
};
