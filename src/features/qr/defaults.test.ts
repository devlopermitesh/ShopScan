import { describe, expect, it } from "vitest";
import { Channel } from "@/generated/prisma/client";
import { CHANNEL_DEFINITIONS } from "./channels";
import { createDefaultQrRows } from "./defaults";
import { validateDestinationUrl } from "./destination";

describe("default QR rows", () => {
  it("creates exactly one row per channel in the documented order", () => {
    const rows = createDefaultQrRows({ companyId: "company-a", storeId: "store-a" });

    expect(rows.map((row) => row.channel)).toEqual([
      Channel.INSTAGRAM,
      Channel.FACEBOOK,
      Channel.GOOGLE_REVIEW,
      Channel.WEBSITE,
    ]);
    expect(CHANNEL_DEFINITIONS).toHaveLength(4);
  });

  it("uses unique opaque slugs and clearly labelled demo destinations", () => {
    const rows = createDefaultQrRows({ companyId: "company-a", storeId: "store-a" });

    expect(new Set(rows.map((row) => row.slug)).size).toBe(4);
    for (const row of rows) {
      expect(row.destinationUrl).toMatch(/^https:\/\/example\.com\/demo\//);
      expect(validateDestinationUrl(row.destinationUrl, { allowHttpLocal: false })).toBe(
        row.destinationUrl,
      );
    }
  });
});
