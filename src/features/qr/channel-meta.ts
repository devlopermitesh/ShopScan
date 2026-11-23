import type { Channel } from "@/generated/prisma/client";

/** Client-safe presentation metadata; no Prisma runtime import. */
export const CHANNEL_META: Record<Channel, { label: string; accent: string; demoPath: string }> = {
  INSTAGRAM: { label: "Instagram", accent: "#E1306C", demoPath: "instagram" },
  FACEBOOK: { label: "Facebook", accent: "#1877F2", demoPath: "facebook" },
  GOOGLE_REVIEW: { label: "Google Review", accent: "#F59E0B", demoPath: "google-review" },
  WEBSITE: { label: "Website", accent: "#0D9488", demoPath: "website" },
};
