import { connection } from "next/server";
import { z } from "zod";
import { apiError } from "@/lib/api/response";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";
import { qrErrorResponse } from "@/features/qr/errors";
import { listWorkspaceQrCodes } from "@/features/qr/service";
import { renderQrImage } from "@/features/qr/image";
import { zipAssets } from "@/features/qr/zip";

const querySchema = z.object({ storeId: z.string().min(1).max(100).optional() });

export async function GET(request: Request) {
  await connection();
  const auth = await authorizeWorkspace("links:read");
  if (!auth.ok) return auth.response;
  const query = parseQuery(request, querySchema);
  if (!query.ok) return query.response;

  try {
    const codes = await listWorkspaceQrCodes(auth.context, query.data.storeId);
    if (!codes.length) return apiError("NOT_FOUND", "No QR assets to download", 404);
    if (codes.length > 0xffff)
      return apiError(
        "BAD_REQUEST",
        "Download an individual store’s QR pack for this many assets.",
        400,
      );

    const files = [];
    for (const code of codes) {
      const asset = await renderQrImage(code.shortUrl, "svg");
      files.push({
        name: `storescan-${code.channel.toLowerCase()}-${code.slug}.svg`,
        body: asset.body,
      });
    }

    return new Response(zipAssets(files), {
      headers: {
        "content-type": "application/zip",
        "content-disposition": 'attachment; filename="storescan-qr-assets.zip"',
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return qrErrorResponse(error);
  }
}
