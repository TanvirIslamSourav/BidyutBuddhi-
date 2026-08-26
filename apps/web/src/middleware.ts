import { NextRequest, NextResponse } from "next/server";
import { applySecurityHeaders } from "@/lib/security/headers";

// Edge runtime can use globalThis as a tiny counter store; metrics refresh from
// the dedicated /api/metrics route which runs in the Node runtime.
const START = Symbol.for("bb.req.start");

declare global {
  // eslint-disable-next-line no-var
  var __BB_COUNTERS__: Map<string, number> | undefined;
}

const COUNTERS: Map<string, number> = globalThis.__BB_COUNTERS__ ?? new Map();
globalThis.__BB_COUNTERS__ = COUNTERS;

function normalise(pathname: string): string {
  // Strip query strings + numeric ids so the label cardinality stays bounded.
  const p = pathname.replace(/\/api\/cron\/[^/]+/g, "/api/cron/:name");
  return p.replace(/\/[0-9a-f-]{8,}/gi, "/:id");
}

/** Generate a short, URL-safe request id even when crypto.randomUUID is gone. */
function newRequestId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `req-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
  }
}

/** Reject client-supplied request ids that look like log-injection payloads. */
function safeRequestId(supplied: string | null): string | null {
  if (!supplied) return null;
  // Limit to alphanumerics, dash, underscore. 128 chars is plenty for a uuid.
  if (supplied.length > 128) return null;
  if (!/^[A-Za-z0-9_-]+$/.test(supplied)) return null;
  return supplied;
}

export function middleware(req: NextRequest) {
  const start = Date.now();
  const reqId = safeRequestId(req.headers.get("x-request-id")) ?? newRequestId();
  const route = normalise(req.nextUrl.pathname);
  const res = NextResponse.next({
    request: { headers: new Headers({ ...Object.fromEntries(req.headers), "x-request-id": reqId }) },
  });
  res.headers.set("x-request-id", reqId);
  // Increment counter (response status filled in below via response wrapper is
  // not possible from middleware; /api/metrics exposes both server counters and
  // a static snapshot).
  const key = `${route}|pending`;
  COUNTERS.set(key, (COUNTERS.get(key) ?? 0) + 1);
  res.headers.set("x-response-time-ms", String(Date.now() - start));
  applySecurityHeaders(res);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};