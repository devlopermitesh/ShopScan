import { connection } from "next/server";
import { qrErrorResponse } from "@/features/qr/errors";
import { renderQrImage } from "@/features/qr/image";
import { qrDownloadQuerySchema } from "@/features/qr/schemas";
import { getQrCodeForDownload } from "@/features/qr/service";
import { parseQuery } from "@/lib/api/validation";
import { authorizeWorkspace } from "@/lib/auth/context";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  await connection();

  const auth = await authorizeWorkspace("links:read");
  if (!auth.ok) return auth.response;

  const query = parseQuery(request, qrDownloadQuerySchema);
  if (!query.ok) return query.response;

  const { id } = await params;
  try {
    const qr = await getQrCodeForDownload(auth.context, id);
    const image = await renderQrImage(qr.shortUrl, query.data.format);
    const filename = `storescan-${qr.channel.toLowerCase()}-${qr.slug}.${query.data.format}`;
    const body =
      typeof image.body === "string" ? image.body : new Blob([new Uint8Array(image.body)]);

    return new Response(body, {
      headers: {
        "content-type": image.contentType,
        "content-disposition": `${query.data.preview ? "inline" : "attachment"}; filename="${filename}"`,
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch (error) {
    return qrErrorResponse(error);
  }
}
