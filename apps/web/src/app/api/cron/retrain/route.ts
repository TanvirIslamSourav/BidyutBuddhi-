import { NextResponse } from "next/server";
import { logger } from "@/lib/monitoring/logger";
import { rateLimitTake, clientKey, timingSafeEqualString } from "@/lib/security/risk";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Per cron trigger we cap how many times a single caller can hit the
// endpoint inside a 60s window. The Vercel scheduler fires once a week;
// anything beyond a handful of attempts is abuse.
const RL_LIMIT = 5;
const RL_WINDOW_MS = 60_000;

function authorised(req: Request): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return false;
  const got = req.headers.get("authorization") ?? "";
  if (timingSafeEqualString(got, `Bearer ${expected}`)) return true;
  // Vercel Cron sends x-vercel-signature; if a separate VERCEL_CRON_SECRET
  // is provisioned we additionally accept it.
  const vercelSig = req.headers.get("x-vercel-signature");
  const vercelExpected = process.env.VERCEL_CRON_SECRET;
  if (vercelSig && vercelExpected && timingSafeEqualString(vercelSig, vercelExpected)) {
    return true;
  }
  return false;
}

async function handle(req: Request) {
  const key = `cron:retrain:${clientKey(req.headers, "anon")}`;
  if (!rateLimitTake(key, { capacity: RL_LIMIT, windowMs: RL_WINDOW_MS })) {
    logger.warn("cron.retrain.rate_limited");
    return NextResponse.json(
      { error: "rate_limited", retryAfterMs: RL_WINDOW_MS },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }
  if (!authorised(req)) {
    logger.warn("cron.retrain.unauthorised");
    return NextResponse.json({ error: "unauthorised" }, { status: 401 });
  }
  logger.info("cron.retrain.start");
  // The actual retrain happens in the Python pipeline (scripts/train_production.py);
  // the Next.js process is not a good place to spawn long-running training jobs.
  // We just record the trigger + hand back the contract for the orchestrator.
  return NextResponse.json({
    ok: true,
    trigger: "retrain",
    delegateTo: "python -m scripts.train_production",
    startedAt: new Date().toISOString(),
  });
}

export async function POST(req: Request) {
  return handle(req);
}

export async function GET(req: Request) {
  // Vercel Cron sends GET; reuse the auth + response shape.
  return handle(req);
}