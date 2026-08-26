import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/monitoring/logger";
import { rateLimitTake, clientKey } from "@/lib/security/risk";

// `node:sqlite` ships with Node 22; the types are still evolving.
type DbLike = { prepare(sql: string): { step(): boolean; getAsObject(): Record<string, unknown>; reset(): void } };

async function openDb(): Promise<DbLike | null> {
  const env = getEnv();
  const url = env.DATABASE_URL ?? "";
  if (!url.startsWith("file:")) return null;
  const filePath = path.resolve(process.cwd(), url.replace(/^file:/, ""));
  if (!fs.existsSync(filePath)) return null;
  try {
    const { DatabaseSync } = await import("node:sqlite");
    return new (DatabaseSync as unknown as new (p: string, opts?: { readOnly?: boolean }) => DbLike)(filePath, {
      readOnly: true,
    });
  } catch (err) {
    logger.warn("db.open_failed", { err: String(err), filePath });
    return null;
  }
}

function dbStatus(db: DbLike | null, fileExists: boolean): "ok" | "missing" | "empty" | "error" {
  if (!db) return fileExists ? "error" : "missing";
  try {
    const stmt = db.prepare("SELECT COUNT(*) AS n FROM households");
    const row = stmt.getAsObject() as { n: number };
    stmt.reset();
    return Number(row.n) > 0 ? "ok" : "empty";
  } catch (err) {
    logger.warn("db.probe_failed", { err: String(err) });
    return "error";
  }
}

function modelStatus(): { present: boolean; path: string; sizeBytes: number | null } {
  const dir = path.resolve(process.cwd(), "..", "..", "models");
  const candidates = ["household_1__v1.pkl", "household_1__v1.json"];
  for (const name of candidates) {
    const p = path.join(dir, name);
    if (fs.existsSync(p)) {
      try {
        return { present: true, path: p, sizeBytes: fs.statSync(p).size };
      } catch {
        return { present: true, path: p, sizeBytes: null };
      }
    }
  }
  return { present: false, path: path.join(dir, candidates[0]), sizeBytes: null };
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Probe endpoint — generous limit. CI hits /api/health every second on
// boot, so a per-second cap of 30 leaves plenty of headroom but blocks
// scrape-dos attempts.
const RL_LIMIT = 30;
const RL_WINDOW_MS = 1_000;

export async function GET(req: Request) {
  const key = `health:${clientKey(req.headers, "anon")}`;
  if (!rateLimitTake(key, { capacity: RL_LIMIT, windowMs: RL_WINDOW_MS })) {
    logger.warn("health.rate_limited");
    return NextResponse.json(
      { error: "rate_limited", retryAfterMs: RL_WINDOW_MS },
      { status: 429, headers: { "Retry-After": "1" } },
    );
  }
  const env = getEnv();
  const dbUrl = env.DATABASE_URL ?? "";
  const dbFilePath = dbUrl.startsWith("file:")
    ? path.resolve(process.cwd(), dbUrl.replace(/^file:/, ""))
    : null;
  const fileExists = dbFilePath ? fs.existsSync(dbFilePath) : false;
  const db = await openDb();
  const dbState = dbStatus(db, fileExists);
  const model = modelStatus();
  const ok = dbState === "ok" && model.present;
  const status = ok ? "ok" : "degraded";
  const body = {
    status,
    db: dbState,
    model: { present: model.present, path: model.path, sizeBytes: model.sizeBytes },
    build: {
      sha: process.env.GITHUB_SHA ?? "local",
      time: process.env.BUILD_TIME ?? new Date().toISOString(),
      nodeEnv: env.NODE_ENV,
    },
  };
  logger.info("health.probe", body);
  return NextResponse.json(body, {
    status: ok ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}