import { describe, expect, it } from "vitest";
import { generateQrSlug, isQrSlug } from "./slug";

describe("immutable QR slugs", () => {
  it("has the expected opaque format", () => {
    const slug = generateQrSlug();
    expect(slug).toMatch(/^s_[A-Za-z0-9_-]{12}$/);
    expect(isQrSlug(slug)).toBe(true);
  });

  it("does not encode tenant, store, channel or name", () => {
    const slug = generateQrSlug();
    expect(slug.toLowerCase()).not.toContain("instagram");
    expect(slug.toLowerCase()).not.toContain("ghansoli");
  });

  it("is practically collision-free for the pilot scale", () => {
    const slugs = new Set(Array.from({ length: 1000 }, () => generateQrSlug()));
    expect(slugs.size).toBe(1000);
  });

  it("rejects human-readable or malformed slugs", () => {
    expect(isQrSlug("ghansoli-ig")).toBe(false);
    expect(isQrSlug("s_short")).toBe(false);
    expect(isQrSlug("s_A")).toBe(false);
  });
});
