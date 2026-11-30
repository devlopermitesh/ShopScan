export interface ChannelView {
  id: string;
  companyId: string;
  key: string;
  name: string;
  icon: string;
  accent: string;
  defaultDestinationUrl: string | null;
  archivedAt: string | null;
}

export interface ChannelRepository {
  list(params: { companyId: string; includeArchived?: boolean }): Promise<ChannelView[]>;
  findById(params: { companyId: string; channelId: string }): Promise<ChannelView | null>;
  findByKey(params: { companyId: string; key: string }): Promise<ChannelView | null>;
  create(input: {
    companyId: string;
    key: string;
    name: string;
    icon: string;
    defaultDestinationUrl: string | null;
  }): Promise<ChannelView>;
  update(input: {
    companyId: string;
    channelId: string;
    name?: string;
    icon?: string;
    defaultDestinationUrl?: string | null;
    archived?: boolean;
  }): Promise<ChannelView | null>;
  ensureDefaults(companyId: string): Promise<void>;
}
