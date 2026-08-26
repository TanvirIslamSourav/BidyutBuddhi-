import { Lightbulb, Zap } from "lucide-react";
import { getT } from "@/lib/i18n/getT";
import { Card, Section, Chip, EmptyState } from "@/components/ui";
import { getAllRecommendations } from "@/lib/services/recommendations";
import { formatKwh } from "@/lib/services/format";

export const dynamic = "force-dynamic";

export default async function RecommendationsPage() {
  const { t, locale } = await getT();
  const map = getAllRecommendations();
  const householdIds = Object.keys(map);
  const items = householdIds.flatMap((hid) => map[hid].map((r) => ({ ...r, household_id: hid })));

  return (
    <>
      <Section title={t.recommendations.title} subtitle={t.recommendations.subtitle} />

      {items.length === 0 ? (
        <EmptyState
          title={t.recommendations.empty}
          description={t.recommendations.emptyDesc}
          icon={<Lightbulb className="h-6 w-6" />}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {items.map((r) => {
            const title = locale === "bn" ? r.title_bn : r.title_en;
            const body = locale === "bn" ? r.body_bn : r.body_en;
            const sevVariant = r.severity === "critical" ? "high" : r.severity === "warning" ? "moderate" : "low";
            const sevLabel =
              r.severity === "critical"
                ? t.recommendations.severity.critical
                : r.severity === "warning"
                ? t.recommendations.severity.warning
                : t.recommendations.severity.info;
            return (
              <Card key={`${r.household_id}-${r.id}`}>
                <div className="flex items-start gap-3">
                  <div className="rounded-md bg-brand-200/20 p-2 text-brand-500">
                    <Zap className="h-4 w-4" aria-hidden />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold">{title}</h3>
                      <Chip tone={sevVariant}>{sevLabel}</Chip>
                    </div>
                    <p className="mt-1 text-xs text-fg-muted">{body}</p>
                    <div className="mt-3 flex items-center gap-4 text-xs">
                      <span className="text-fg-muted">{t.recommendations.household(r.household_id)}</span>
                      {r.est_savings_kwh != null ? (
                        <>
                          <span className="text-fg-muted">•</span>
                          <span className="font-medium text-energy-low">
                            {formatKwh(r.est_savings_kwh, locale)}{t.recommendations.perDay}
                          </span>
                          <span className="text-fg-muted">{t.recommendations.estSavings}</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}