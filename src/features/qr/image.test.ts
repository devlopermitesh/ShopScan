import { describe, expect, it } from "vitest";
import { renderQrImage } from "./image";

const SHORT_URL = "http://localhost:3000/r/s_ABCDEFGHIJKL";

describe("QR image rendering", () => {
  it("renders SVG for the immutable short URL", async () => {
    const image = await renderQrImage(SHORT_URL, "svg");

    expect(image.contentType).toBe("image/svg+xml");
    expect(typeof image.body).toBe("string");
    expect(image.body).toContain("<svg");
  });

  it("renders a PNG buffer", async () => {
    const image = await renderQrImage(SHORT_URL, "png");

    expect(image.contentType).toBe("image/png");
    expect(image.body).toBeInstanceOf(Uint8Array);
    expect((image.body as Uint8Array).length).toBeGreaterThan(0);
  });
});
