/**
 * Recommendations service.
 *
 * Reads `data/recommendations.json` (already produced by the Python pipeline)
 * and surfaces a typed list per household. The Python engine evaluates the
 * rules from `ml/rules/recommendations.yaml`; this is the read-only UI side.
 */
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(process.cwd(), "..", "..");
const FILE = path.join(REPO_ROOT, "data", "recommendations.json");

export interface RecommendationItem {
  id: string;
  rule_id: string;
  severity: "info" | "warning" | "critical";
  title_bn: string;
  title_en: string;
  body_bn: string;
  body_en: string;
  est_savings_kwh: number | null;
  generated_at: string;
}

export interface RecommendationsMap {
  [householdId: string]: RecommendationItem[];
}

function readFile(): RecommendationsMap {
  if (!fs.existsSync(FILE)) return {};
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf-8")) as RecommendationsMap;
  } catch {
    return {};
  }
}

export function getRecommendationsFor(householdId: number | string): RecommendationItem[] {
  return readFile()[String(householdId)] ?? [];
}

export function getAllRecommendations(): RecommendationsMap {
  return readFile();
}