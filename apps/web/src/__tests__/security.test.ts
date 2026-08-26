import { describe, it, expect, beforeEach } from "vitest";
import {
  timingSafeEqualString,
  rateLimitTake,
  rateLimitReset,
  clientKey,
} from "@/lib/security/risk";
import { SECURITY_HEADERS, applySecurityHeaders } from "@/lib/security/headers";

describe("timingSafeEqualString", () => {
  it("returns true for identical strings", () => {
    expect(timingSafeEqualString("abc", "abc")).toBe(true);
  });

  it("returns false for different strings of the same length", () => {
    expect(timingSafeEqualString("abc", "abd")).toBe(false);
  });

  it("returns false for strings of different lengths without leaking length", () => {
    expect(timingSafeEqualString("abc", "abcd")).toBe(false);
    expect(timingSafeEqualString("", "x")).toBe(false);
    expect(timingSafeEqualString("a very long string", "short")).toBe(false);
  });

  it("handles empty inputs", () => {
    expect(timingSafeEqualString("", "")).toBe(true);
  });
});

describe("rateLimitTake", () => {
  beforeEach(() => rateLimitReset());

  it("admits up to capacity then blocks", () => {
    const opts = { capacity: 3, windowMs: 1_000 };
    const t = 1_000_000;
    expect(rateLimitTake("k", opts, t)).toBe(true);
    expect(rateLimitTake("k", opts, t + 1)).toBe(true);
    expect(rateLimitTake("k", opts, t + 2)).toBe(true);
    expect(rateLimitTake("k", opts, t + 3)).toBe(false);
  });

  it("refills once the window has elapsed", () => {
    const opts = { capacity: 1, windowMs: 100 };
    const t = 2_000_000;
    expect(rateLimitTake("k", opts, t)).toBe(true);
    expect(rateLimitTake("k", opts, t + 50)).toBe(false);
    expect(rateLimitTake("k", opts, t + 101)).toBe(true);
  });

  it("isolates keys", () => {
    const opts = { capacity: 1, windowMs: 1_000 };
    const t = 1_000_000;
    expect(rateLimitTake("a", opts, t)).toBe(true);
    expect(rateLimitTake("a", opts, t)).toBe(false);
    expect(rateLimitTake("b", opts, t)).toBe(true);
  });

  it("reset clears buckets", () => {
    const opts = { capacity: 1, windowMs: 1_000 };
    const t = 1_000_000;
    rateLimitTake("k", opts, t);
    rateLimitReset();
    expect(rateLimitTake("k", opts, t)).toBe(true);
  });
});

describe("clientKey", () => {
  it("prefers x-forwarded-for first hop", () => {
    const h = new Headers({ "x-forwarded-for": "1.2.3.4, 5.6.7.8" });
    expect(clientKey(h)).toBe("1.2.3.4");
  });

  it("falls back to x-real-ip", () => {
    const h = new Headers({ "x-real-ip": "9.9.9.9" });
    expect(clientKey(h)).toBe("9.9.9.9");
  });

  it("uses fallback when neither header is present", () => {
    expect(clientKey(new Headers(), "test-fallback")).toBe("test-fallback");
  });
});

describe("applySecurityHeaders", () => {
  it("sets all expected security headers", () => {
    const fake = { headers: new Headers() } as unknown as { headers: Headers };
    applySecurityHeaders(fake);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      expect(fake.headers.get(k)).toBe(v);
    }
  });

  it("the CSP blocks third-party frames", () => {
    expect(SECURITY_HEADERS["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });

  it("Permissions-Policy disables powerful APIs", () => {
    expect(SECURITY_HEADERS["Permissions-Policy"]).toContain("camera=()");
    expect(SECURITY_HEADERS["Permissions-Policy"]).toContain("microphone=()");
    expect(SECURITY_HEADERS["Permissions-Policy"]).toContain("geolocation=()");
  });
});
