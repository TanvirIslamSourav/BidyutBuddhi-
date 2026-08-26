// apps/web/src/lib/security/risk.ts
//
// Pure helpers used by the request-time guards. No I/O, no Date.now() at
// module scope so the functions stay trivially testable.

import crypto from "node:crypto";

/**
 * Constant-time string comparison that does not short-circuit on first
 * mismatch. Returns false if the lengths differ instead of leaking length
 * via early return. Both inputs are treated as opaque bytes.
 */
export function timingSafeEqualString(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) {
    // Run a dummy compare against a same-length zero buffer so the time
    // taken does not reveal that the lengths differ.
    crypto.timingSafeEqual(ab, ab);
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

/**
 * Token-bucket-ish rate limiter kept in-process. Each call to `take(key)`
 * decrements the bucket for `key`; if the bucket is empty, `take` returns
 * false and the caller should respond with 429.
 *
 * The state lives on `globalThis` so it survives Next.js hot-reload in dev
 * and module re-evaluation in serverless warm starts. In multi-instance
 * deployments this is per-instance only — pair with a real limiter
 * (Upstash/Redis) when horizontal scale matters.
 */
export type RateLimitOptions = {
  /** Max requests permitted within the window. */
  capacity: number;
  /** Window length in milliseconds. */
  windowMs: number;
};

type Bucket = { remaining: number; resetAt: number };

declare global {
  // eslint-disable-next-line no-var
  var __BB_RL_BUCKETS__: Map<string, Bucket> | undefined;
}

const BUCKETS: Map<string, Bucket> =
  globalThis.__BB_RL_BUCKETS__ ?? new Map<string, Bucket>();
globalThis.__BB_RL_BUCKETS__ = BUCKETS;

export function rateLimitTake(key: string, opts: RateLimitOptions, now = Date.now()): boolean {
  const bucket = BUCKETS.get(key);
  if (!bucket || bucket.resetAt <= now) {
    BUCKETS.set(key, { remaining: opts.capacity - 1, resetAt: now + opts.windowMs });
    return true;
  }
  if (bucket.remaining <= 0) return false;
  bucket.remaining -= 1;
  return true;
}

export function rateLimitReset(key?: string): void {
  if (key === undefined) {
    BUCKETS.clear();
    return;
  }
  BUCKETS.delete(key);
}

/** Extract a stable per-client identifier for use as a rate-limit key. */
export function clientKey(headers: Headers, fallback = "unknown"): string {
  const fwd = headers.get("x-forwarded-for");
  if (fwd) {
    const first = fwd.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = headers.get("x-real-ip");
  if (real) return real;
  return fallback;
}
