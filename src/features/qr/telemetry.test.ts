import { describe, expect, it } from "vitest";
import { DeviceType } from "@/generated/prisma/client";
import { classifyRequest } from "./telemetry";

describe("scan classification", () => {
  it("classifies a phone without storing the raw user agent", () => {
    const headers = new Headers({
      "user-agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148",
    });

    expect(classifyRequest(headers)).toEqual({
      deviceType: DeviceType.MOBILE,
      os: "iOS",
      isBot: false,
    });
  });

  it("classifies tablets separately from phones", () => {
    const headers = new Headers({
      "user-agent": "Mozilla/5.0 (Linux; Android 14; SM-X700) AppleWebKit/537.36 Safari/537.36",
    });

    expect(classifyRequest(headers).deviceType).toBe(DeviceType.TABLET);
  });

  it("flags obvious bots and previews as bots", () => {
    const headers = new Headers({
      "user-agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    });

    const result = classifyRequest(headers);
    expect(result.isBot).toBe(true);
    expect(result.os).toBeNull();
  });

  it("falls back to OTHER when no user agent is present", () => {
    expect(classifyRequest(new Headers()).deviceType).toBe(DeviceType.OTHER);
  });
});
