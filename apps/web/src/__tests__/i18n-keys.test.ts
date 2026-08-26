import { describe, it, expect } from "vitest";
import { bn } from "@/lib/i18n/bn";
import { en } from "@/lib/i18n/en";

/**
 * Recursively walk an object and return a flat list of key paths.
 * Function values are leaf nodes (treated as strings of type "function").
 */
function flatKeys(obj: unknown, prefix = ""): string[] {
  if (obj === null || obj === undefined) return [];
  if (typeof obj === "function") return [prefix || "<root>"];
  if (typeof obj !== "object") return [prefix || "<root>"];
  if (Array.isArray(obj)) {
    // Treat arrays as opaque — we don't enforce shape parity for array contents
    // beyond confirming both catalogues have the same array length at the
    // same path.
    const out: string[] = [];
    obj.forEach((item, i) => {
      out.push(...flatKeys(item, `${prefix}[${i}]`));
    });
    return out;
  }
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${k}` : k;
    out.push(...flatKeys(v, path));
  }
  return out;
}

function setOf(paths: string[]): Set<string> {
  return new Set(paths);
}

describe("i18n key parity", () => {
  it("bn.ts has the same key paths as en.ts (and vice versa)", () => {
    const bnKeys = setOf(flatKeys(bn));
    const enKeys = setOf(flatKeys(en));

    const missingInEn = [...bnKeys].filter((k) => !enKeys.has(k));
    const missingInBn = [...enKeys].filter((k) => !bnKeys.has(k));

    expect(missingInEn, `keys present in bn.ts but missing in en.ts: ${missingInEn.join(", ")}`).toEqual([]);
    expect(missingInBn, `keys present in en.ts but missing in bn.ts: ${missingInBn.join(", ")}`).toEqual([]);
  });

  it("every leaf string in bn.ts is non-empty", () => {
    const empty = collectEmptyLeaves(bn, "bn");
    expect(empty, `empty bn strings: ${empty.join(", ")}`).toEqual([]);
  });

  it("every leaf string in en.ts is non-empty", () => {
    const empty = collectEmptyLeaves(en, "en");
    expect(empty, `empty en strings: ${empty.join(", ")}`).toEqual([]);
  });

  it("expected top-level sections exist", () => {
    const required = ["meta", "nav", "landing", "dashboard", "consumption", "forecast", "crisis", "simulator", "recommendations", "experiments", "settings", "status", "units", "common", "theme", "lang", "aria", "footer", "layout"];
    for (const r of required) {
      expect(bn).toHaveProperty(r);
      expect(en).toHaveProperty(r);
    }
  });

  it("function-valued leaves are functions in both catalogues", () => {
    const fns = ["footer.copyright", "consumption.weeksCount", "consumption.monthsCount", "simulator.potentialPerDay", "crisis.potentialPerDay", "recommendations.household", "dashboard.modelVersionHint"];
    for (const path of fns) {
      const walk = (obj: unknown, parts: string[]): unknown => {
        let cur: unknown = obj;
        for (const p of parts) {
          cur = (cur as Record<string, unknown>)?.[p];
        }
        return cur;
      };
      const parts = path.split(".");
      const bnVal = walk(bn, parts);
      const enVal = walk(en, parts);
      expect(typeof bnVal, `${path} should be a function in bn`).toBe("function");
      expect(typeof enVal, `${path} should be a function in en`).toBe("function");
    }
  });
});

function collectEmptyLeaves(obj: unknown, prefix = ""): string[] {
  if (obj === null || obj === undefined) return [];
  if (typeof obj === "function") return [];
  if (typeof obj === "string") return obj.length === 0 ? [prefix || "<root>"] : [];
  if (typeof obj !== "object") return [];
  if (Array.isArray(obj)) {
    const out: string[] = [];
    obj.forEach((item, i) => out.push(...collectEmptyLeaves(item, `${prefix}[${i}]`)));
    return out;
  }
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    out.push(...collectEmptyLeaves(v, prefix ? `${prefix}.${k}` : k));
  }
  return out;
}