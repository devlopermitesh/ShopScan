export const CHANNEL_ICONS = [
  "instagram",
  "whatsapp",
  "google",
  "globe",
  "star",
  "generic",
] as const;

export type ChannelIcon = (typeof CHANNEL_ICONS)[number];

const ACCENTS: Record<ChannelIcon, string> = {
  instagram: "#E1306C",
  whatsapp: "#25D366",
  google: "#F59E0B",
  globe: "#0D9488",
  star: "#8B5CF6",
  generic: "#64748B",
};

export function channelAccent(icon: string): string {
  return ACCENTS[icon as ChannelIcon] ?? ACCENTS.generic;
}

export function channelToken(key: string): string {
  return key.trim().toLowerCase().replace(/-/g, "_");
}
