import { NextRequest, NextResponse, type NextFetchEvent } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import proxy from "./proxy";

const session = vi.hoisted(() => ({
  configured: true,
  userId: null as string | null,
  redirectToSignIn: vi.fn(),
}));

vi.mock("@/lib/config/env", () => ({
  isClerkConfigured: () => session.configured,
}));

vi.mock("@clerk/nextjs/server", async (importOriginal) => {
  const clerk = await importOriginal<typeof import("@clerk/nextjs/server")>();

  return {
    ...clerk,
    clerkMiddleware: (handler: ClerkHandler) => (request: NextRequest) =>
      handler(
        async () => ({ userId: session.userId, redirectToSignIn: session.redirectToSignIn }),
        request,
      ),
  };
});

type TestAuth = () => Promise<{
  userId: string | null;
  redirectToSignIn: typeof session.redirectToSignIn;
}>;

type ClerkHandler = (auth: TestAuth, request: NextRequest) => Promise<Response | undefined>;

const event = {} as NextFetchEvent;

function request(path: string) {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: { "x-request-id": "test-request" },
  });
}

afterEach(() => {
  session.configured = true;
  session.userId = null;
  session.redirectToSignIn.mockReset();
});

describe("dashboard access", () => {
  it.each(["/about", "/application", "/download"])(
    "allows signed-out visits to %s",
    async (path) => {
      const response = await proxy(request(path), event);

      expect(response.status).toBe(200);
      expect(session.redirectToSignIn).not.toHaveBeenCalled();
    },
  );

  it.each(["/app", "/app/stores?range=30d", "/onboarding/company"])(
    "requires sign-in for %s and preserves the destination",
    async (path) => {
      session.redirectToSignIn.mockImplementation(() =>
        NextResponse.redirect(new URL("http://localhost:3000/sign-in")),
      );
      const visit = request(path);

      const response = await proxy(visit, event);

      expect(response.status).toBe(307);
      expect(response.headers.get("x-request-id")).toBe("test-request");
      expect(session.redirectToSignIn).toHaveBeenCalledWith({ returnBackUrl: visit.url });
    },
  );

  it("allows an authenticated user to reach the private route", async () => {
    session.userId = "user_store_manager";

    expect((await proxy(request("/app"), event)).status).toBe(200);
    expect(session.redirectToSignIn).not.toHaveBeenCalled();
  });

  it("keeps the dashboard private in demo mode", async () => {
    session.configured = false;

    const response = await proxy(request("/app"), event);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/sign-in");
  });
});
