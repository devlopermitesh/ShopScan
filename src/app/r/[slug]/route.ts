import { after, connection } from "next/server";
import { getQrCache } from "@/features/qr/cache";
import { observe } from "@/features/qr/metrics";
import { prismaQrCodeRepository, readCurrentRedirect } from "@/features/qr/repository";
import { redirectStatusResponse } from "@/features/qr/redirect-page";
import { handlePublicRedirect } from "@/features/qr/redirect";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  // Public slug lookup is request-specific: never prerender a redirect.
  await connection();
  const { slug } = await params;

  const start = performance.now();
  try {
    const entries = getQrCache();
    const decision = await handlePublicRedirect(slug, request.headers, {
      cache: entries ? { entries, readCurrent: readCurrentRedirect } : undefined,
      qrCodes: prismaQrCodeRepository,
      scanSink: prismaQrCodeRepository,
      scheduler: (task) => {
        after(task);
      },
    });

    if (decision.kind === "REDIRECT") {
      return new Response(null, {
        status: 302,
        headers: {
          location: decision.destinationUrl,
          "cache-control": "no-store",
          "referrer-policy": "no-referrer",
        },
      });
    }

    return redirectStatusResponse(slug, decision);
  } catch {
    // Lookup failure cannot safely redirect; show a retryable public status page.
    return redirectStatusResponse(slug, { kind: "UNAVAILABLE" });
  } finally {
    observe("qr.redirect.duration", performance.now() - start);
  }
}
