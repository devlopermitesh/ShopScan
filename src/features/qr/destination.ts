import { isIP } from "node:net";

const MAX_DESTINATION_LENGTH = 2048;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/u;

export class InvalidDestinationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidDestinationError";
  }
}

export interface ValidateDestinationOptions {
  /** Local HTTP is useful for development only. Production always requires HTTPS. */
  allowHttpLocal?: boolean;
}

function normalizeHostname(hostname: string): string {
  let value = hostname.toLowerCase();
  if (value.startsWith("[") && value.endsWith("]")) {
    value = value.slice(1, -1);
  }
  return value.replace(/\.$/, "");
}

function isLocalLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

/**
 * Policy: absolute HTTPS URLs for public destinations. Local HTTP loopback is
 * accepted only when explicitly allowed (development/tests). Userinfo, IP
 * literals, localhost-reserved names and control characters are always
 * rejected. No DNS lookup is performed here; this is an open-redirect guard,
 * not a DNS-rebinding guarantee. We never fetch the destination server-side.
 */
export function validateDestinationUrl(
  input: string,
  options: ValidateDestinationOptions = {},
): string {
  if (typeof input !== "string" || input.trim().length === 0) {
    throw new InvalidDestinationError("Destination URL is required");
  }
  if (input.length > MAX_DESTINATION_LENGTH) {
    throw new InvalidDestinationError("Destination URL is too long");
  }
  if (input !== input.trim() || CONTROL_CHARS.test(input) || input.includes("\\")) {
    throw new InvalidDestinationError("Destination URL contains invalid characters");
  }

  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new InvalidDestinationError("Destination URL must be absolute");
  }

  if (parsed.username || parsed.password) {
    throw new InvalidDestinationError("Destination URL must not contain credentials");
  }

  const allowHttpLocal = options.allowHttpLocal ?? process.env.NODE_ENV !== "production";
  const hostname = normalizeHostname(parsed.hostname);
  const protocol = parsed.protocol.toLowerCase();

  if (protocol === "http:" && allowHttpLocal && isLocalLoopbackHost(hostname)) {
    return parsed.toString();
  }

  if (protocol !== "https:") {
    throw new InvalidDestinationError("Destination URL must use HTTPS");
  }

  if (isIP(hostname) > 0) {
    throw new InvalidDestinationError("IP literal destinations are not allowed");
  }

  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal")
  ) {
    throw new InvalidDestinationError("Local or internal hostnames are not allowed");
  }

  return parsed.toString();
}

/** Used only to label clearly-placeholder DEMO destinations in the UI. */
export function isDemoDestinationUrl(input: string): boolean {
  try {
    const parsed = new URL(input);
    return parsed.hostname === "example.com" && parsed.pathname.startsWith("/demo/");
  } catch {
    return false;
  }
}
