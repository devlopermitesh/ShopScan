import { describe, expect, it } from "vitest";
import {
  analyticsQuerySchema,
  channelTokenSchema,
  compareQuerySchema,
  exportQuerySchema,
  leaderboardQuerySchema,
  singleChannelTokenSchema,
} from "./schemas";

describe("analytics query schemas", () => {
  it("applies documented defaults", () => {
    expect(analyticsQuerySchema.parse({})).toEqual({ range: "30d", channel: "all" });
  });

  it("normalizes channel tokens and keeps the channel path strict", () => {
    expect(channelTokenSchema.parse("GOOGLE-REVIEW")).toBe("google_review");
    expect(() => singleChannelTokenSchema.parse("all")).toThrow();
    expect(singleChannelTokenSchema.parse(" Website ")).toBe("website");
  });

  it("requires ordered custom dates with a bounded span", () => {
    expect(
      analyticsQuerySchema.parse({
        range: "custom",
        from: "2026-11-01",
        to: "2026-11-08",
      }),
    ).toMatchObject({ range: "custom", from: "2026-11-01", to: "2026-11-08" });
    expect(() => analyticsQuerySchema.parse({ range: "custom", from: "2026-11-08" })).toThrow();
    expect(() =>
      analyticsQuerySchema.parse({ range: "custom", from: "2026-11-08", to: "2026-11-08" }),
    ).toThrow();
    expect(() =>
      analyticsQuerySchema.parse({ range: "custom", from: "2025-01-01", to: "2026-02-01" }),
    ).toThrow();
  });

  it("validates leaderboard, export and compare inputs", () => {
    expect(leaderboardQuerySchema.parse({ sort: "fastest", limit: "10" })).toMatchObject({
      sort: "fastest",
      limit: 10,
    });
    expect(() => leaderboardQuerySchema.parse({ limit: 51 })).toThrow();
    expect(exportQuerySchema.parse({ channel: "instagram" })).toMatchObject({
      channel: "instagram",
      sort: "most",
    });
    expect(() => compareQuerySchema.parse({ left: "store-a", right: "store-a" })).toThrow();
  });
});
