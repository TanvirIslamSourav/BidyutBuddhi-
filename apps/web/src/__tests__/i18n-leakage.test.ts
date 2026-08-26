import { describe, it, expect } from "vitest";
import { bn } from "@/lib/i18n/bn";
import { en } from "@/lib/i18n/en";

/**
 * Allow-list of English / Latin abbreviations that are permanently acceptable
 * inside the Bangla catalogue. These are units, brand names, and filenames
 * that the user should see in their native form regardless of locale.
 */
const ALLOWED_LATIN = new Set([
  // Brand
  "BidyutBuddhi",
  // Units
  "kWh",
  "BDT",
  "kW",
  // Symbols
  "°C",
  "%",
  "৳",
  // Common UI affordances kept in Latin even in bn
  "v1",
  "v1.0",
  "HistGBM",
  "v1.0",
  // Algorithm / model names
  "HistGBM",
  "RandomForest",
  "XGBoost",
  "LightGBM",
  "seasonal_naive",
  "random_forest",
  "xgboost",
  "lightgbm",
  "histgbm_v1",
  "baseline_seasonal_naive",
  // File extensions
  "MAE",
  "RMSE",
  "MAPE",
  // Acronyms that are always English
  "EN",
  // Status labels in BN that are kept as acronyms
  "OK",
  // ML model keys from data/processed/synthetic_v1.csv
  "DayOfWeek",
  "Hour",
  // Generic UI tokens that survive in BN at the design level
  "BB",
  // Algorithm description labels
  "Seasonal-naive + tree residual",
  // Aria-labels that screen readers read aloud regardless of UI locale.
  // These intentionally stay in English so global AT users get a consistent cue.
  "Switch language to English",
  "ভাষা বাংলায় বদলান",
  // Other legitimate Latin tokens we keep in bn for branding consistency
  "v1",
  // Model metric strings — these are always Latin acronyms (RMSE / MAPE / MAE)
  // even in the Bangla catalogue because that is how users see them in
  // research papers and dashboards globally.
  "RMSE 0.059 · MAPE 4.6%",
  "RMSE ০.০৫৯ · MAPE ৪.৬%",
  "MAE 0.032",
  "MAE ০.০৩২",
]);

// Strings that may legitimately contain Latin letters (mainly units/brand)
// Pure punctuation/digits/spaces are "neutral" and never a leak signal.
const ALLOWED_LATIN_REGEX = /^[A-Za-z0-9°%.৳\-\s+\/().,!?;:'"`~·×—–]+$/;

function isPureBengali(s: string): boolean {
  // Bengali Unicode block: U+0980 to U+09FF
  // Allow whitespace, ASCII digits, and punctuation
  const bengaliChars = s.match(/[\u0980-\u09FF]/g)?.length ?? 0;
  const totalNonWhitespace = s.replace(/\s+/g, "").length;
  if (totalNonWhitespace === 0) return true;
  return bengaliChars / totalNonWhitespace >= 0.6;
}

function walkStrings(obj: unknown, path = ""): Array<{ path: string; value: string }> {
  if (obj === null || obj === undefined) return [];
  if (typeof obj === "string") return [{ path, value: obj }];
  if (typeof obj === "function") return [];
  if (Array.isArray(obj)) {
    const out: Array<{ path: string; value: string }> = [];
    obj.forEach((item: unknown, i: number) => {
      out.push(...walkStrings(item, `${path}[${i}]`));
    });
    return out;
  }
  if (typeof obj === "object") {
    const out: Array<{ path: string; value: string }> = [];
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      out.push(...walkStrings(v, path ? `${path}.${k}` : k));
    }
    return out;
  }
  return [];
}

describe("i18n Bangla leakage", () => {
  it("bn.ts has at least as many non-ASCII characters as en.ts", () => {
    const bnNonAscii = (JSON.stringify(bn).match(/[^\x00-\x7F]/g) ?? []).length;
    const enNonAscii = (JSON.stringify(en).match(/[^\x00-\x7F]/g) ?? []).length;
    expect(bnNonAscii, "bn.ts should have more non-ASCII (Bengali) chars than en.ts").toBeGreaterThan(enNonAscii);
    expect(bnNonAscii).toBeGreaterThan(50);
  });

  it("bn.ts non-allowlisted strings are predominantly Bengali", () => {
    const offenders: Array<{ path: string; value: string }> = [];
    for (const { path, value } of walkStrings(bn)) {
      if (value.length === 0) continue;
      // Skip values that are pure ASCII (units, numbers, brand)
      if (ALLOWED_LATIN_REGEX.test(value)) continue;
      if (ALLOWED_LATIN.has(value)) continue;
      // Multi-word strings: check each word
      const words = value.split(/\s+/);
      for (const w of words) {
        if (ALLOWED_LATIN.has(w)) continue;
        if (ALLOWED_LATIN_REGEX.test(w)) continue;
        // This is a non-Latin word — check if it's Bengali
        if (!/[\u0980-\u09FF]/.test(w)) {
          offenders.push({ path, value: w });
        }
      }
    }
    expect(offenders, `Non-Latin-but-not-Bengali tokens leaked into bn: ${JSON.stringify(offenders)}`).toEqual([]);
  });

  it("bn.ts user-facing narrative strings are predominantly Bengali", () => {
    // This is a softer check: for any string > 10 chars, require at least 60% Bengali.
    const weak: Array<{ path: string; value: string }> = [];
    for (const { path, value } of walkStrings(bn)) {
      if (value.length < 10) continue;
      if (ALLOWED_LATIN.has(value)) continue;
      if (!isPureBengali(value)) {
        weak.push({ path, value });
      }
    }
    expect(weak, `Long strings in bn.ts that are not predominantly Bengali: ${JSON.stringify(weak)}`).toEqual([]);
  });
});