import { describe, expect, it } from "vitest";
import { cleanEnvValue, isClerkConfigured, parsePublicEnv, parseServerEnv } from "./env";

describe("cleanEnvValue", () => {
  it("treats blanks and blueprint placeholders as unset", () => {
    expect(cleanEnvValue(undefined)).toBeUndefined();
    expect(cleanEnvValue("  ")).toBeUndefined();
    expect(cleanEnvValue("REPLACE")).toBeUndefined();
    expect(cleanEnvValue("pk_test_REPLACE")).toBeUndefined();
    expect(cleanEnvValue("sk_test_REPLACE")).toBeUndefined();
    expect(cleanEnvValue("whsec_REPLACE_ME")).toBeUndefined();
    expect(cleanEnvValue("whsec_abc_REPLACE_ME")).toBeUndefined();
  });

  it("keeps real-looking values", () => {
    expect(cleanEnvValue(" sk_test_abc123 ")).toBe("sk_test_abc123");
  });
});

describe("parseServerEnv", () => {
  it("drops placeholders and rejects malformed URLs", () => {
    const env = parseServerEnv({
      DATABASE_URL: "postgresql://user:pass@localhost:5432/storescan?sslmode=require",
      DIRECT_URL: "REPLACE",
      CLERK_SECRET_KEY: "sk_test_REPLACE",
    });

    expect(env.DATABASE_URL).toContain("postgresql://");
    expect(env.DIRECT_URL).toBeUndefined();
    expect(env.CLERK_SECRET_KEY).toBeUndefined();
    expect(() => parseServerEnv({ UPSTASH_REDIS_REST_URL: "not-a-url" })).toThrow();
  });
});

describe("parsePublicEnv", () => {
  it("uses local defaults when nothing is configured", () => {
    expect(parsePublicEnv({})).toEqual({
      appUrl: "http://localhost:3000",
      qrBaseUrl: "http://localhost:3000/r",
      clerkPublishableKey: undefined,
    });
  });
});

describe("isClerkConfigured", () => {
  it("requires both the publishable and secret keys", () => {
    expect(isClerkConfigured({ NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_abc" })).toBe(false);
    expect(isClerkConfigured({ CLERK_SECRET_KEY: "sk_test_abc" })).toBe(false);
    expect(
      isClerkConfigured({
        NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_abc",
        CLERK_SECRET_KEY: "sk_test_abc",
      }),
    ).toBe(true);
  });
});
