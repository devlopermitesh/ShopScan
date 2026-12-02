export interface DefaultChannelDefinition {
  key: string;
  name: string;
  icon: string;
}

export const DEFAULT_CHANNELS: readonly DefaultChannelDefinition[] = [
  { key: "instagram", name: "Instagram", icon: "instagram" },
  { key: "whatsapp", name: "WhatsApp", icon: "whatsapp" },
  { key: "google_review", name: "Google Reviews", icon: "google" },
  { key: "website", name: "Website", icon: "globe" },
];

export const LEGACY_CHANNEL_KEYS = ["facebook", "google-review"] as const;
