import { dashboardSummary } from "@/lib/services/analytics";
import { queries } from "@/lib/db/client";
import { getT } from "@/lib/i18n/getT";
import { Card, EmptyState, Section, StatCard } from "@/components/ui";
import { ForecastChart } from "@/components/Charts";
import { formatBdt, formatKwh, formatNumber, formatShortDate } from "@/lib/services/format";

export const dynamic = "force-dynamic";

export default async function ForecastPage() {
  const { t, locale } = await getT();
  const householdId = queries.households()[0]?.id ?? null;
  if (householdId === null) return <EmptyState title={t.dashboard.noData} />;
  const settingsRow = queries.settings(householdId);
  const tariff = settingsRow?.tariff_bdt ?? 6.5;
  const readings = queries.readings(householdId, 24 * 90);
  const summary = dashboardSummary({ readings, tariffBdt: tariff, crisisTargetPct: 10 });

  const recent = summary.recent7.slice(-7);
  const series = recent.map((d, i) => {
    const isLast = i === recent.length - 1;
    return {
      label: formatShortDate(d.date, locale),
      value: isLast ? summary.tomorrowForecast.kwh : d.kwh,
      value2: isLast ? summary.tomorrowForecast.high : undefined,
    };
  });

  return (
    <>
      <Section title={t.forecast.title} subtitle={t.forecast.subtitle} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          title={t.forecast.nextDay}
          value={formatKwh(summary.tomorrowForecast.kwh, locale)}
          hint={formatBdt(summary.tomorrowForecast.kwh * tariff, locale)}
        />
        <StatCard
          title={t.forecast.band}
          value={`${formatNumber(summary.tomorrowForecast.low, locale)} – ${formatNumber(summary.tomorrowForecast.high, locale)}`}
          hint={t.forecast.bandHint}
        />
        <StatCard title={t.forecast.metrics} value={t.forecast.metricLabel} hint={t.forecast.metricValue} />
        <StatCard title={t.forecast.horizon} value={t.forecast.horizonDays} hint={t.forecast.algorithmHint} />
      </div>
      <Card>
        <Section title={t.forecast.nextWeek}>
          <ForecastChart data={series} />
        </Section>
      </Card>
    </>
  );
}