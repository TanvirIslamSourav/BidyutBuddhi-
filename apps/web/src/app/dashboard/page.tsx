import { Activity, AlertTriangle, ArrowDown, Calendar, DollarSign, Gauge, Lightbulb, TrendingUp, Zap } from "lucide-react";
import { dashboardSummary, applyTariff } from "@/lib/services/analytics";
import { getRecommendationsFor } from "@/lib/services/recommendations";
import { queries } from "@/lib/db/client";
import { getT } from "@/lib/i18n/getT";
import { Card, EmptyState, Section, StatCard } from "@/components/ui";
import { EnergyBadge } from "@/components/EnergyBadge";
import { DailyTrend, HourlyBars } from "@/components/Charts";
import { formatBdt, formatHour, formatKwh, formatNumber, formatPct } from "@/lib/services/format";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { t, locale } = await getT();
  const householdId = queries.households()[0]?.id ?? null;
  if (householdId === null) return <EmptyState title={t.dashboard.noData} />;
  const household = queries.household(householdId);
  if (!household) return <EmptyState title={t.dashboard.noData} />;

  const readings = queries.readings(householdId, 24 * 90);
  const settingsRow = queries.settings(householdId);
  const tariff = settingsRow?.tariff_bdt ?? 6.5;

  const summary = dashboardSummary({
    readings,
    tariffBdt: tariff,
    crisisTargetPct: 10,
  });

  const recent7 = applyTariff(summary.recent7, tariff);
  const recs = getRecommendationsFor(householdId).slice(0, 3);

  const peakLabel = summary.peakWindow ? formatHour(summary.peakWindow.hour, locale) : "—";
  const peakTone = summary.crisisRisk === "high" ? "high" : summary.crisisRisk === "moderate" ? "moderate" : "low";

  return (
    <>
      <Section title={t.dashboard.title} subtitle={`${t.dashboard.subtitle} — ${household.name}`}>
        <div className="flex items-center gap-2">
          <EnergyBadge status={summary.peakStatus} />
        </div>
      </Section>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard title={t.dashboard.today} value={formatKwh(summary.today.kwh, locale)} hint={formatBdt(summary.today.bdt, locale)} icon={<Zap className="h-4 w-4" />} tone="moderate" />
        <StatCard title={t.dashboard.tomorrow} value={formatKwh(summary.tomorrowForecast.kwh, locale)} hint={`${t.dashboard.forecastConfidence}: ${formatKwh(summary.tomorrowForecast.low, locale)} – ${formatKwh(summary.tomorrowForecast.high, locale)}`} icon={<TrendingUp className="h-4 w-4" />} />
        <StatCard title={t.dashboard.monthToDate} value={formatKwh(summary.monthToDate.kwh, locale)} hint={formatBdt(summary.monthToDate.bdt, locale)} icon={<Calendar className="h-4 w-4" />} />
        <StatCard title={t.dashboard.estimatedCost} value={formatBdt(summary.estimatedCost30d, locale)} hint={t.dashboard.lastThirtyDays} icon={<DollarSign className="h-4 w-4" />} />
        <StatCard title={t.dashboard.peakWindow} value={peakLabel} hint={summary.peakWindow ? `${formatKwh(summary.peakWindow.averageKwh, locale)} · ${formatPct(summary.peakWindow.share * 100, locale)}` : "—"} icon={<Gauge className="h-4 w-4" />} />
        <StatCard title={t.dashboard.savingPotential} value={formatKwh(summary.savingPotential.kwh, locale)} hint={formatBdt(summary.savingPotential.bdt, locale)} icon={<Lightbulb className="h-4 w-4" />} tone="low" />
        <StatCard title={t.dashboard.crisisRisk} value={summary.crisisRisk === "high" ? t.status.high : summary.crisisRisk === "moderate" ? t.status.moderate : t.status.low} icon={<AlertTriangle className="h-4 w-4" />} tone={peakTone} />
        <StatCard title={t.dashboard.modelVersion} value="v1" hint={t.dashboard.modelVersionHint(t.dashboard.modelAlgo, formatNumber(0.0319, locale, { maximumFractionDigits: 4 }))} icon={<Activity className="h-4 w-4" />} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <Section title={t.dashboard.lastDays} subtitle={t.dashboard.subtitle}>
            <DailyTrend data={recent7} />
          </Section>
        </Card>
        <Card>
          <Section title={t.dashboard.today}>
            <HourlyBars data={summary.recentHourlyToday} />
          </Section>
        </Card>
      </div>

      <Card>
        <Section title={t.dashboard.recentActivity}>
          {recs.length === 0 ? (
            <EmptyState title={t.recommendations.noRecs} />
          ) : (
            <ul className="flex flex-col gap-2">
              {recs.map((r) => (
                <li key={r.id} className="flex items-start gap-3 rounded-md border border-border p-3">
                  <ArrowDown className="mt-0.5 h-4 w-4 text-brand-400" aria-hidden />
                  <div className="min-w-0">
                    <p className="text-sm font-medium">{locale === "bn" ? r.title_bn : r.title_en}</p>
                    <p className="text-xs text-fg-muted">{locale === "bn" ? r.body_bn : r.body_en}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Section>
      </Card>
    </>
  );
}