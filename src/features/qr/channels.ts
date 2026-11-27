import { Channel, type QRStatus } from "@/generated/prisma/client";
import { CHANNEL_META } from "./channel-meta";

export interface ChannelDefinition {
  channel: Channel;
  label: string;
  demoPath: string;
  accent: string;
}

/** Fixed order used by default creation and the Links UI. */
export const DEFAULT_CHANNELS = [
  Channel.INSTAGRAM,
  Channel.FACEBOOK,
  Channel.GOOGLE_REVIEW,
  Channel.WEBSITE,
] as const;

export const CHANNEL_DEFINITIONS: readonly ChannelDefinition[] = DEFAULT_CHANNELS.map(
  (channel) => ({
    channel,
    ...CHANNEL_META[channel],
  }),
);

const BY_CHANNEL = new Map(CHANNEL_DEFINITIONS.map((item) => [item.channel, item]));

export function channelDefinition(channel: Channel): ChannelDefinition {
  const definition = BY_CHANNEL.get(channel);
  if (!definition) throw new Error(`Unsupported channel: ${channel}`);
  return definition;
}

export function channelLabel(channel: Channel): string {
  return channelDefinition(channel).label;
}

export function channelAccent(channel: Channel): string {
  return channelDefinition(channel).accent;
}

/** `example.com/demo/*` is reserved documentation space, not a real integration. */
export function buildDemoDestinationUrl(channel: Channel): string {
  return `https://example.com/demo/${channelDefinition(channel).demoPath}`;
}

export const DEFAULT_QR_STATUS: QRStatus = "ACTIVE";
