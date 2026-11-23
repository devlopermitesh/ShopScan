import QRCode from "qrcode";
import type { QrDownloadFormat } from "./schemas";

export interface RenderedQrImage {
  body: string | Uint8Array;
  contentType: string;
}

const OPTIONS = {
  errorCorrectionLevel: "M" as const,
  margin: 2,
};

/** Encodes the immutable short URL, never the editable destination. */
export async function renderQrImage(
  shortUrl: string,
  format: QrDownloadFormat,
): Promise<RenderedQrImage> {
  if (format === "svg") {
    return {
      body: await QRCode.toString(shortUrl, {
        ...OPTIONS,
        type: "svg",
        width: 512,
      }),
      contentType: "image/svg+xml",
    };
  }

  const png = await QRCode.toBuffer(shortUrl, {
    ...OPTIONS,
    type: "png",
    width: 1024,
  });
  return { body: new Uint8Array(png), contentType: "image/png" };
}
