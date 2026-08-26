"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Card, Section, StatCard } from "@/components/ui";
import { CRISIS_STRATEGIES, crisisPlan } from "@/lib/services/scenarios";
import { formatBdt, formatKwh, formatPct } from "@/lib/services/format";

const CRISIS_START_BASELINE_KWH = 12;
const CRISIS_START_BASELINE_BDT = 720;

export default function CrisisPage() {
  const { messages, locale } = useLocale();
  const t = messages.crisis;
  const [targetPct, setTargetPct] = useState(10);
  const [selected, setSelected] = useState<string[]>(["shift_peak", "reduce_cooling", "lighting_led"]);

  const baseline = useMemo(
    () => ({ kwh: CRISIS_START_BASELINE_KWH, bdt: CRISIS_START_BASELINE_BDT, tariffBdt: 6.5 }),
    [],
  );
  const plan = crisisPlan(baseline, targetPct, selected);

  return (
    <>
      <Section title={t.title} subtitle={t.subtitle} />

      <div
        role="note"
        className="card flex items-start gap-3 border-brand-300/50 bg-brand-200/10 p-4 text-sm text-brand-700 dark:text-brand-200"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4" aria-hidden />
        {t.simulationBanner}
      </div>

      <Card>
        <Section title={t.targetReduction}>
          <div className="flex items-center gap-4">
            <input
              type="range"
              min={5}
              max={40}
              step={1}
              value={targetPct}
              onChange={(e) => setTargetPct(Number(e.target.value))}
              aria-label={t.targetReduction}
              className="w-full max-w-md accent-brand-400"
            />
            <span className="text-2xl font-semibold tabular-nums">{formatPct(targetPct, locale)}</span>
          </div>
        </Section>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title={t.before} value={formatKwh(plan.baselineKwh, locale)} hint={formatBdt(plan.baselineBdt, locale)} />
        <StatCard title={t.requiredReduction} value={formatKwh(plan.requiredKwh, locale)} />
        <StatCard title={t.after} value={formatKwh(plan.afterKwh, locale)} hint={formatBdt(plan.afterBdt, locale)} tone="low" />
        <StatCard
          title={t.targetReduction}
          value={formatPct(plan.achievedPct, locale)}
          hint={plan.achievedPct >= targetPct ? "✓" : "✗"}
        />
      </div>

      <Card>
        <Section title={t.strategies}>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {CRISIS_STRATEGIES.map((s) => {
              const isOn = selected.includes(s.id);
              return (
                <li key={s.id}>
                  <label
                    className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                      isOn ? "border-brand-400 bg-brand-200/10" : "border-border hover:bg-bg-subtle"
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="mt-1 accent-brand-400"
                      checked={isOn}
                      onChange={(e) => {
                        setSelected((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)));
                      }}
                    />
                    <div>
                      <p className="flex items-center gap-2 text-sm font-medium">
                        {isOn ? <CheckCircle2 className="h-4 w-4 text-energy-low" aria-hidden /> : null}
                        {locale === "bn" ? s.label_bn : s.label_en}
                      </p>
                      <p className="text-xs text-fg-muted">
                        {locale === "bn" ? s.description_bn : s.description_en}
                      </p>
                      <p className="mt-1 text-xs font-medium text-brand-500">
                        {t.potentialPerDay((s.kwhShare * baseline.kwh).toFixed(1))}
                      </p>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </Section>
      </Card>
    </>
  );
}