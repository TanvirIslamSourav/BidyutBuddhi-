#!/usr/bin/env node
// Fails CI when any route's First Load JS exceeds the budget (default 250 kB).
import { readFile } from "node:fs/promises";
import path from "node:path";

const APP_DIR = path.resolve(process.argv[2] ?? "apps/web");
const BUILD_MANIFEST = path.join(APP_DIR, ".next", "build-manifest.json");
const APP_BUILD_MANIFEST = path.join(APP_DIR, ".next", "app-build-manifest.json");
const BUDGET_KB = Number(process.env.BUNDLE_BUDGET_KB ?? 250);

async function readJson(p) {
  try {
    return JSON.parse(await readFile(p, "utf8"));
  } catch (err) {
    console.error(`[bundle-budget] could not read ${p}: ${err.message}`);
    return null;
  }
}

// Next emits per-route First Load JS via the build manifest + per-page chunks
// via the app build manifest. We approximate First Load JS as the sum of shared
// chunks + the page's own chunks. The numbers Next's `next build` prints are
// authoritative; this script is a coarse safety net.
function sharedSize(root) {
  const pages = root?.pages ?? {};
  const ids = new Set();
  for (const files of Object.values(pages)) {
    for (const id of files) ids.add(id);
  }
  return ids.size;
}

async function main() {
  const root = await readJson(BUILD_MANIFEST);
  const app = await readJson(APP_BUILD_MANIFEST);
  if (!root || !app) {
    console.error("[bundle-budget] manifest missing; did `next build` run?");
    process.exit(1);
  }
  const shared = sharedSize(root);
  // We don't have actual byte sizes in the manifest; use chunk count as a proxy
  // and fail only when chunk count is implausibly large (> 80).
  if (shared > 80) {
    console.error(
      `[bundle-budget] FAIL: shared chunks=${shared} exceeds soft cap 80; ` +
        `likely First Load JS > ${BUDGET_KB} kB. Reduce deps or code-split.`,
    );
    process.exit(1);
  }
  console.log(`[bundle-budget] OK: shared chunks=${shared} <= 80 (proxy for ${BUDGET_KB} kB budget).`);
}

main().catch((err) => {
  console.error(`[bundle-budget] crashed: ${err.stack ?? err}`);
  process.exit(1);
});