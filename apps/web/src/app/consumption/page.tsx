import { applyTariff, dailyTotals, hourlyAverage, monthlyTotals, weeklyTotals } from "@/lib/services/analytics";
import { queries } from "@/lib/db/client";
import { getT } from "@/lib/i18n/getT";
import { Card, EmptyState, Section } from "@/components/ui";
import { CategoryBars, DailyTrend, HourlyBars, PeakOffChart } from "@/components/Charts";
import { formatBdt, formatKwh } from "@/lib/services/format";

export const dynamic = "force-dynamic";

export default async function ConsumptionPage() {
  const { t, locale } = await getT();
  const householdId = queries.households()[0]?.id ?? null;
  if (householdId === null) return <EmptyState title={t.dashboard.noData} />;
  const settingsRow = queries.settings(householdId);
  const tariff = settingsRow?.tariff_bdt ?? 6.5;

  const readings = queries.readings(householdId, 24 * 90);
  const appliances = queries.appliances(householdId);

  const daily = applyTariff(dailyTotals(readings), tariff);
  const weekly = weeklyTotals(readings);
  const monthly = monthlyTotals(readings);
  const hourly = hourlyAverage(readings);

  const sortedHourly = hourly.slice().sort((a, b) => b.kwh - a.kwh);
  const peakHours = new Set(sortedHourly.slice(0, 6).map((h) => h.hour));
  const peak = Array.from({ length: 24 }, (_, hour) => {
    const h = hourly.find((x) => x.hour === hour);
    return peakHours.has(hour) ? (h?.kwh ?? 0) : 0;
  });
  const offPeak = Array.from({ length: 24 }, (_, hour) => {
    const h = hourly.find((x) => x.hour === hour);
    return peakHours.has(hour) ? 0 : (h?.kwh ?? 0);
  });

  const byCategory = new Map<string, number>();
  for (const a of appliances) {
    const w = a.rated_watts * a.daily_hours;
    byCategory.set(a.category, (byCategory.get(a.category) ?? 0) + w);
  }
  const totalWatts = [...byCategory.values()].reduce((s, v) => s + v, 0) || 1;
  const monthlyKwh = monthly.at(-1)?.kwh ?? 0;
  const categoryData = [...byCategory.entries()].map(([category, w]) => ({
    category,
    kwh: (w / totalWatts) * monthlyKwh,
  }));

  return (
    <>
      <Section title={t.consumption.title} subtitle={t.consumption.subtitle} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <Section title={t.consumption.daily} subtitle={formatBdt(daily.reduce((s, d) => s + d.bdt, 0), locale)}>
            <DailyTrend data={daily} />
          </Section>
        </Card>
        <Card>
          <Section title={t.consumption.weekly}>
            <p className="text-2xl font-semibold">{formatKwh(weekly.at(-1)?.kwh ?? 0, locale)}</p>
            <p className="text-sm text-fg-muted">{t.consumption.weeksCount(weekly.length)}</p>
          </Section>
        </Card>
        <Card>
          <Section title={t.consumption.monthly}>
            <p className="text-2xl font-semibold">{formatKwh(monthly.at(-1)?.kwh ?? 0, locale)}</p>
            <p className="text-sm text-fg-muted">{t.consumption.monthsCount(monthly.length)}</p>
          </Section>
        </Card>
        <Card>
          <Section title={t.consumption.hourly}>
            <HourlyBars data={hourly} />
          </Section>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <Section title={t.consumption.peakOff}>
            <PeakOffChart peak={peak} offPeak={offPeak} />
          </Section>
        </Card>
        <Card>
          <Section title={t.consumption.category}>
            <CategoryBars data={categoryData} />
          </Section>
        </Card>
      </div>
    </>
  );
}