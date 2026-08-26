// apps/web/src/lib/security/headers.ts
//
// Static security headers applied by middleware. Kept as pure data so they
// are easy to test and easy to extend. Vercel's own security headers
// (X-Frame-Options, HSTS, Referrer-Policy) are configured in
// `infra/vercel.json`; the ones declared here are additive.

export const SECURITY_HEADERS: Record<string, string> = {
  // Defence-in-depth: even if a page accidentally renders user HTML we
  // refuse to execute injected scripts or render injections in iframes.
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; "),
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

/** Apply security headers to an existing NextResponse (mutates + returns). */
export function applySecurityHeaders<T extends { headers: Headers }>(res: T): T {
  for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
    res.headers.set(k, v);
  }
  return res;
}
