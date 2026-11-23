import { randomBytes } from "node:crypto";

/**
 * 72 bits of CSPRNG output. The prefix keeps slugs recognizable in logs and
 * prevents accidental collisions with future reserved paths.
 */
const SLUG_PREFIX = "s_";
const SLUG_BYTES = 9; // 9 bytes -> 12 base64url characters, 72 bits total.
const SLUG_PATTERN = /^s_[A-Za-z0-9_-]{12}$/;

/** Immutable and never derived from tenant, store, channel or name. */
export function generateQrSlug(): string {
  return `${SLUG_PREFIX}${randomBytes(SLUG_BYTES).toString("base64url")}`;
}

export function isQrSlug(value: string): boolean {
  return SLUG_PATTERN.test(value);
}
