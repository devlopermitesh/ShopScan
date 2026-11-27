import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";
import { newRequestId } from "@/lib/api/response";
import { isClerkConfigured } from "@/lib/config/env";

const isAccountRoute = createRouteMatcher(["/app", "/app/(.*)", "/onboarding/company"]);

const authenticate = clerkMiddleware(
  async (auth, request) => {
    if (isAccountRoute(request)) {
      const { userId, redirectToSignIn } = await auth();
      if (!userId) return redirectToSignIn({ returnBackUrl: request.url });
    }
  },
  { signInUrl: process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL || "/sign-in" },
);

// The public /r/:slug redirect and signed webhooks are excluded by the matcher.
export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  const requestId = request.headers.get("x-request-id") ?? newRequestId();

  const response = isClerkConfigured()
    ? ((await authenticate(request, event)) ?? NextResponse.next())
    : isAccountRoute(request)
      ? NextResponse.redirect(new URL("/sign-in", request.url))
      : NextResponse.next();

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
