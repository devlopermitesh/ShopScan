import { parsePublicEnv } from "@/lib/config/env";

/** The QR short URL is stable even when the destination changes. */
export function buildShortUrl(slug: string, baseUrl?: string): string {
  const base = (baseUrl ?? parsePublicEnv(process.env).qrBaseUrl).replace(/\/+$/, "");
  return `${base}/${slug}`;
}
