import { NextResponse } from "next/server";
import { renderPrometheus, set, inc } from "@/lib/monitoring/registry";
import { logger } from "@/lib/monitoring/logger";
import { queries } from "@/lib/db/client";
import { rateLimitTake, clientKey } from "@/lib/security/risk";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Prometheus scrapes typically fire on a 15s interval. Cap each client at
// 12 / minute to leave room for ad-hoc curls + two scrapers.
const RL_LIMIT = 12;
const RL_WINDOW_MS = 60_000;

export async function GET(req: Request) {
  const key = `metrics:${clientKey(req.headers, "anon")}`;
  if (!rateLimitTake(key, { capacity: RL_LIMIT, windowMs: RL_WINDOW_MS })) {
    logger.warn("metrics.rate_limited");
    return new NextResponse("rate_limited\n", {
      status: 429,
      headers: { "Retry-After": "60", "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  try {
    // Refresh build / data gauges on each scrape.
    set(
      "bidyutbuddhi_build_info",
      "Static build info (always 1).",
      1,
      {
        sha: process.env.GITHUB_SHA ?? "local",
        env: process.env.NODE_ENV ?? "development",
      },
    );
    const households = queries.households().length;
    set("bidyutbuddhi_db_households", "Number of households in DB.", households);
    const latest = queries.lastReading(1);
    set(
      "bidyutbuddhi_db_last_reading_unix",
      "Unix timestamp of the most recent reading for household 1.",
      latest ? Math.floor(new Date(latest.ts).getTime() / 1000) : 0,
    );
    // Pre-touch the request counter so it appears in the scrape even on cold start.
    inc("bidyutbuddhi_http_requests_total", "HTTP requests served.", {
      route: "/api/metrics",
      status: "200",
    });
  } catch (err) {
    logger.warn("metrics.scrape_partial", { err: String(err) });
  }
  const body = renderPrometheus();
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}