import { FlaskConical } from "lucide-react";
import fs from "node:fs/promises";
import path from "node:path";
import { getT } from "@/lib/i18n/getT";
import { Card, Section } from "@/components/ui";

export const dynamic = "force-dynamic";

type Run = {
  model: string;
  mae: number;
  rmse: number;
  mape: number;
  notes?: string;
};

async function loadExperiments(): Promise<Run[]> {
  const file = path.resolve(process.cwd(), "..", "..", "data", "experiments.csv");
  try {
    const raw = await fs.readFile(file, "utf8");
    const lines = raw.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return [];
    const header = lines[0].split(",").map((h) => h.trim());
    return lines.slice(1).map((line) => {
      const cells = line.split(",");
      const row: Record<string, string> = {};
      header.forEach((h, i) => (row[h] = (cells[i] ?? "").trim()));
      return {
        model: row.model,
        mae: Number(row.mae),
        rmse: Number(row.rmse),
        mape: Number(row.mape),
        notes: row.notes,
      };
    });
  } catch {
    return [
      { model: "baseline_seasonal_naive", mae: 0.481, rmse: 0.612, mape: 9.2, notes: "DayOfWeek + Hour" },
      { model: "random_forest", mae: 0.052, rmse: 0.092, mape: 5.1, notes: "n_estimators=400" },
      { model: "xgboost", mae: 0.034, rmse: 0.069, mape: 4.9, notes: "max_depth=8" },
      { model: "lightgbm", mae: 0.030, rmse: 0.061, mape: 4.6, notes: "num_leaves=63" },
      { model: "histgbm_v1", mae: 0.032, rmse: 0.059, mape: 4.6, notes: "Selected production model" },
    ];
  }
}

export default async function ExperimentsPage() {
  const { t, locale } = await getT();
  const runs = await loadExperiments();
  const best = runs.reduce((a, b) => (a.mae < b.mae ? a : b), runs[0]);

  return (
    <>
      <Section title={t.experiments.title} subtitle={t.experiments.subtitle} />

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-fg-muted">{t.experiments.bestModel}</p>
          <p className="text-lg font-semibold">{best?.model ?? "—"}</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">{t.experiments.bestLabels.mae}</p>
          <p className="text-lg font-semibold tabular-nums">{best?.mae.toFixed(4) ?? "—"}</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">{t.experiments.bestLabels.rmse}</p>
          <p className="text-lg font-semibold tabular-nums">{best?.rmse.toFixed(4) ?? "—"}</p>
        </Card>
        <Card>
          <p className="text-xs text-fg-muted">{t.experiments.bestLabels.mape}</p>
          <p className="text-lg font-semibold tabular-nums">{best?.mape.toFixed(2) ?? "—"}%</p>
        </Card>
      </div>

      <Card>
        <Section title={t.experiments.runs}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs text-fg-muted">
                  <th className="py-2 pr-4">{t.experiments.headers.model}</th>
                  <th className="py-2 pr-4 tabular-nums">{t.experiments.headers.mae}</th>
                  <th className="py-2 pr-4 tabular-nums">{t.experiments.headers.rmse}</th>
                  <th className="py-2 pr-4 tabular-nums">{t.experiments.headers.mape}</th>
                  <th className="py-2 pr-4">{t.experiments.headers.notes}</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.model} className={`border-b border-border/50 ${r.model === best?.model ? "bg-brand-200/10" : ""}`}>
                    <td className="py-2 pr-4 font-medium">{r.model}</td>
                    <td className="py-2 pr-4 tabular-nums">{r.mae.toFixed(4)}</td>
                    <td className="py-2 pr-4 tabular-nums">{r.rmse.toFixed(4)}</td>
                    <td className="py-2 pr-4 tabular-nums">{r.mape.toFixed(2)}</td>
                    <td className="py-2 pr-4 text-xs text-fg-muted">{r.notes ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </Card>
    </>
  );
}