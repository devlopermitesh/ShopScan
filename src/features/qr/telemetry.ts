import { DeviceType } from "@/generated/prisma/client";

export interface ScanClassification {
  deviceType: DeviceType;
  os: string | null;
  isBot: boolean;
}

// Conservative: false positives only reduce the human-scan estimate; they
// never block the redirect. No raw user-agent string is persisted.
const BOT_UA =
  /bot|crawler|spider|crawl|slurp|preview|facebookexternalhit|whatsapp|telegram|twitter|linkedin|slack|discord|curl|wget|python-requests|postmanruntime|headless|puppeteer|playwright|monit|uptime|pingdom/i;

function classifyOs(ua: string): string | null {
  if (/iPad|iPhone|iPod/i.test(ua)) return "iOS";
  if (/Android/i.test(ua)) return "Android";
  if (/Windows NT/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return null;
}

function classifyDevice(ua: string): DeviceType {
  if (!ua) return DeviceType.OTHER;
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return DeviceType.TABLET;
  if (/Android/i.test(ua)) {
    return /Mobile/i.test(ua) ? DeviceType.MOBILE : DeviceType.TABLET;
  }
  if (/iPhone|iPod|Windows Phone|Mobile/i.test(ua)) return DeviceType.MOBILE;
  return DeviceType.DESKTOP;
}

export function classifyRequest(headers: Headers): ScanClassification {
  const ua = headers.get("user-agent") ?? "";
  const isBot = BOT_UA.test(ua);

  return {
    deviceType: classifyDevice(ua),
    os: isBot ? null : classifyOs(ua),
    isBot,
  };
}
