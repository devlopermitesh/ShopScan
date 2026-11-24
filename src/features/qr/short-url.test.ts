import { afterEach, describe, expect, it } from "vitest";
import { buildShortUrl } from "./short-url";

const originalBaseUrl = process.env.NEXT_PUBLIC_QR_BASE_URL;

afterEach(() => {
  if (originalBaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_QR_BASE_URL;
  } else {
    process.env.NEXT_PUBLIC_QR_BASE_URL = originalBaseUrl;
  }
});

describe("buildShortUrl", () => {
  it("uses the configured HTTPS Vercel base from .env when loaded", () => {
    process.env.NEXT_PUBLIC_QR_BASE_URL = "https://shopscan-beta.vercel.app/r";

    expect(buildShortUrl("s_ABCDEFGHIJKL")).toBe(
      "https://shopscan-beta.vercel.app/r/s_ABCDEFGHIJKL",
    );
  });

  it("strips trailing slashes from an explicit base", () => {
    expect(buildShortUrl("s_ABCDEFGHIJKL", "https://shopscan-beta.vercel.app/r///")).toBe(
      "https://shopscan-beta.vercel.app/r/s_ABCDEFGHIJKL",
    );
  });
});
