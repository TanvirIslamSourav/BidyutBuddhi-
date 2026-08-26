"use client";

import { useMemo, useState } from "react";
import { Sliders } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Card, Section, StatCard } from "@/components/ui";
import { DEFAULT_SCENARIO, runScenario, type ScenarioDelta } from "@/lib/services/scenarios";
import { formatBdt, formatKwh, formatPct } from "@/lib/services/format";

const BASELINE = { kwh: 12, bdt: 720, tariffBdt: 6.5 };

interface Control {
  key: keyof ScenarioDelta;
  label: string;
  min: number;
  max: number;
  step: number;
  unit: string;
}

export default function SimulatorPage() {
  const { messages, locale } = useLocale();
  const t = messages.simulator;
  const [delta, setDelta] = useState<ScenarioDelta>(DEFAULT_SCENARIO);

  const result = useMemo(() => runScenario(BASELINE, delta), [delta]);

  const controls: Control[] = [
    { key: "temperatureDeltaC", label: t.temperature, min: -5, max: 5, step: 0.5, unit: "°C" },
    { key: "acUsagePct", label: t.acUsage, min: 0, max: 200, step: 5, unit: "%" },
    { key: "lightingPct", label: t.lighting, min: 0, max: 200, step: 5, unit: "%" },
    { key: "peakShiftPct", label: t.peakShift, min: 0, max: 100, step: 5, unit: "%" },
    { key: "workingHoursDelta", label: t.workingHours, min: -8, max: 8, step: 0.5, unit: "h" },
  ];

  function setValue<K extends keyof ScenarioDelta>(key: K, value: number) {
    setDelta((d) => ({ ...d, [key]: value as ScenarioDelta[K] }));
  }

  return (
    <>
      <Section title={t.title} subtitle={t.subtitle} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <Section title={t.variables}>
            <div className="flex flex-col gap-4">
              {controls.map((c) => {
                const value = delta[c.key] as number;
                return (
                  <label key={String(c.key)} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">{c.label}</span>
                      <span className="tabular-nums text-fg-muted">
                        {value.toFixed(c.step < 1 ? 1 : 0)} {c.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={c.min}
                      max={c.max}
                      step={c.step}
                      value={value}
                      onChange={(e) => setValue(c.key, Number(e.target.value))}
                      aria-label={c.label}
                      className="w-full accent-brand-400"
                    />
                  </label>
                );
              })}
            </div>
          </Section>
        </Card>
        <div className="lg:col-span-2 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            <StatCard title={t.predicted} value={formatKwh(result.kwh, locale)} icon={<Sliders className="h-4 w-4" />} />
            <StatCard title={t.cost} value={formatBdt(result.bdt, locale)} />
            <StatCard
              title={t.peak}
              value={formatKwh(result.peakKwh, locale)}
              tone={result.risk === "high" ? "high" : result.risk === "moderate" ? "moderate" : "low"}
            />
            <StatCard title={t.saving} value={formatKwh(result.savingKwh, locale)} hint={formatPct(result.savingPct, locale)} tone="low" />
            <StatCard
              title={t.risk}
              value={result.risk === "high" ? messages.status.high : result.risk === "moderate" ? messages.status.moderate : messages.status.low}
              tone={result.risk === "high" ? "high" : result.risk === "moderate" ? "moderate" : "low"}
            />
          </div>
          <Card>
            <Section title={t.comparison}>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-fg-muted">{t.baseline}</p>
                  <p className="text-2xl font-semibold tabular-nums">{formatKwh(BASELINE.kwh, locale)}</p>
                  <p className="text-xs text-fg-muted">{formatBdt(BASELINE.bdt, locale)}</p>
                </div>
                <div>
                  <p className="text-fg-muted">{t.scenario}</p>
                  <p className="text-2xl font-semibold tabular-nums">{formatKwh(result.kwh, locale)}</p>
                  <p className="text-xs text-fg-muted">{formatBdt(result.bdt, locale)}</p>
                </div>
              </div>
            </Section>
          </Card>
        </div>
      </div>
    </>
  );
}