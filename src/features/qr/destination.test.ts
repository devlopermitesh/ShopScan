import { describe, expect, it } from "vitest";
import { InvalidDestinationError, validateDestinationUrl } from "./destination";

describe("destination URL validation", () => {
  it("accepts and normalizes public HTTPS URLs", () => {
    expect(validateDestinationUrl("https://www.example.com/profile?ref=qr")).toBe(
      "https://www.example.com/profile?ref=qr",
    );
  });

  it("accepts local HTTP loopback only when explicitly allowed", () => {
    expect(validateDestinationUrl("http://localhost:3000/review", { allowHttpLocal: true })).toBe(
      "http://localhost:3000/review",
    );
    expect(() =>
      validateDestinationUrl("http://localhost:3000/review", { allowHttpLocal: false }),
    ).toThrow(InvalidDestinationError);
  });

  it.each([
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "file:///etc/passwd",
    "http://public.example.com/path",
  ])("rejects unsafe scheme or public HTTP: %s", (value) => {
    expect(() => validateDestinationUrl(value, { allowHttpLocal: true })).toThrow(
      InvalidDestinationError,
    );
  });

  it("rejects embedded credentials", () => {
    expect(() =>
      validateDestinationUrl("https://user:secret@example.com/path", {
        allowHttpLocal: true,
      }),
    ).toThrow(/credentials/i);
  });

  it.each([
    "https://localhost/path",
    "https://app.local/path",
    "https://service.internal/path",
    "https://127.0.0.1/path",
    "https://192.168.1.10/path",
    "https://169.254.169.254/latest/meta-data",
    "https://[::1]/path",
  ])("rejects local, internal and IP literal hosts: %s", (value) => {
    expect(() => validateDestinationUrl(value, { allowHttpLocal: true })).toThrow(
      InvalidDestinationError,
    );
  });

  it.each([" https://example.com ", "https://example.com/\nheader", "https://exa\\mple.com"])(
    "rejects malformed characters: %j",
    (value) => {
      expect(() => validateDestinationUrl(value, { allowHttpLocal: true })).toThrow(
        InvalidDestinationError,
      );
    },
  );

  it("rejects relative URLs and oversized values", () => {
    expect(() => validateDestinationUrl("//example.com/path")).toThrow(InvalidDestinationError);
    expect(() => validateDestinationUrl(`https://example.com/${"a".repeat(2100)}`)).toThrow(
      /too long/i,
    );
  });
});
