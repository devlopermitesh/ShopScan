import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { newRequestId } from "@/lib/api/response";
import { isClerkConfigured } from "@/lib/config/env";

// Clerk is optional in DEMO mode (no real keys). The public /r/:slug redirect
// and signed webhooks are deliberately excluded by the matcher below.
export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const requestId = request.headers.get("x-request-id") ?? newRequestId();

  if (!isClerkConfigured()) {
    const response = NextResponse.next();
    response.headers.set("x-request-id", requestId);
    return response;
  }

  const response = await clerkMiddleware(request, event);
  if (!response) {
    return NextResponse.next({ headers: { "x-request-id": requestId } });
  }
  response.headers.set("x-request-id", requestId);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next|r/|api/webhooks|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api(?!\\/webhooks)|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
