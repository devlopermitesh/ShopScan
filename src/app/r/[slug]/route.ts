import { after, connection } from "next/server";
import { prismaQrCodeRepository } from "@/features/qr/repository";
import { redirectStatusResponse } from "@/features/qr/redirect-page";
import { handlePublicRedirect } from "@/features/qr/redirect";

type RouteContext = { params: Promise<{ slug: string }> };

export async function GET(request: Request, { params }: RouteContext) {
  // Public slug lookup is request-specific: never prerender a redirect.
  await connection();
  const { slug } = await params;

  try {
    const decision = await handlePublicRedirect(slug, request.headers, {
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
  }
}
