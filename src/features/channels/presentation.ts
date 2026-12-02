import { channelAccent } from "./meta";

const LEGACY_ICONS: Record<string, string> = {
  instagram: "instagram",
  whatsapp: "whatsapp",
  google_review: "google",
  google: "google",
  website: "globe",
  facebook: "generic",
};

export interface ChannelPresentation {
  label: string;
  accent: string;
  icon: string;
}

function prettify(key: string): string {
  return key
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function channelPresentation(key: string, name?: string): ChannelPresentation {
  const icon = LEGACY_ICONS[key] ?? "generic";
  return {
    label: name?.trim() || prettify(key) || "Channel",
    accent: channelAccent(icon),
    icon,
  };
}
