# Requirements Specification — বিদ্যুৎবুদ্ধি

## 1. Functional Requirements

### FR-1 Dashboard (P0)
- FR-1.1 Display today's consumption (kWh and BDT).
- FR-1.2 Display tomorrow's forecast with confidence band.
- FR-1.3 Display month-to-date consumption and projected month-end cost.
- FR-1.4 Display peak-usage window badge.
- FR-1.5 Display estimated saving potential (next 30 days).
- FR-1.6 Display recent activity (last 7 days trend).

### FR-2 Consumption Tracking (P0)
- FR-2.1 Log hourly consumption readings per household.
- FR-2.2 Aggregate daily / weekly / monthly totals.
- FR-2.3 Categorize consumption by appliance / category from appliance mix.

### FR-3 Consumption Forecast (P0)
- FR-3.1 Predict next-day total kWh per household.
- FR-3.2 Predict next-7-day daily kWh per household.
- FR-3.3 Provide model version + metric metadata with each forecast.

### FR-4 Peak Usage Detection (P0)
- FR-4.1 Compute current-hour status: 🟢 low / 🟡 moderate / 🔴 high.
- FR-4.2 Status uses icon + text + color (a11y).
- FR-4.3 Threshold derived from rolling 30-day hourly median.

### FR-5 Energy Crisis Mode (P0)
- FR-5.1 User selects target reduction % (5–30 %).
- FR-5.2 System computes required kWh reduction from current simulated demand.
- FR-5.3 System suggests reduction strategies and shows before/after comparison.
- FR-5.4 Banner clearly labels output as **simulation**.

### FR-6 What-If Simulator (P0)
- FR-6.1 Sliders: temperature delta, AC usage, lighting, peak-hour shift, working hours.
- FR-6.2 Recalculates predicted consumption + cost + peak + risk in real time.
- FR-6.3 Pure-function engine so recalculation is testable.

### FR-7 Recommendations (P0)
- FR-7.1 Generate explainable rule-based recommendations per household.
- FR-7.2 Each recommendation includes `rule_id`, severity, estimated savings.
- FR-7.3 Recommendations include bilingual title + body.

### FR-8 Analytics (P0)
- FR-8.1 Daily / weekly / monthly / hourly drillable views.
- FR-8.2 Peak vs off-peak segmentation.
- FR-8.3 Category contribution.

### FR-9 Responsive UI (P0)
- FR-9.1 Layouts adapt at 320 / 768 / 1024 / 1440 px.
- FR-9.2 Charts resize via ResponsiveContainer.

### FR-10 Bangla-First UI (P0)
- FR-10.1 All P0 strings translated to বাংলা.
- FR-10.2 Language switcher; preference persisted in cookie + DB.

### FR-11 Experiment Dashboard (P1)
- FR-11.1 Display recent ML runs with metrics.
- FR-11.2 Compare models side-by-side.

### FR-12 Settings (P1)
- FR-12.1 Currency, tariff override, locale, theme.

---

## 2. Non-Functional Requirements

| ID | Requirement |
| --- | --- |
| NFR-1 | LCP < 2.5 s on throttled 3G for dashboard |
| NFR-2 | All API routes return within 500 ms p95 |
| NFR-3 | WCAG AA: keyboard nav, ARIA, focus rings, contrast ≥ 4.5:1 |
| NFR-4 | All secrets in env vars; `.env` never committed |
| NFR-5 | DB queries parameterized (no SQL injection) |
| NFR-6 | Bangla renders correctly in default Chromium / Firefox / Safari 16+ |
| NFR-7 | Reduced motion respected via `prefers-reduced-motion` |
| NFR-8 | All recommendations carry a `why` field |
| NFR-9 | Simulation output never labelled as real grid measurement |
| NFR-10 | ML pipeline deterministic given seed |

---

## 3. User Stories (P0)

### US-1 View today's consumption
> As রাহেলা, I want to see today's consumption in kWh and ৳ so I know what I'm spending.
- AC: Card shows today's kWh and cost, updated when new reading arrives.

### US-2 See tomorrow's forecast
> As রাহেলা, I want to know tomorrow's expected consumption before I plan my day.
- AC: Forecast card shows predicted kWh ± confidence band; source model version visible.

### US-3 Identify peak hours
> As সোহেল, I want to know which hours of my day consume the most.
- AC: Peak badge shows current hour status + a chart of last 24 h with peak highlighted.

### US-4 Activate crisis mode
> As মাহমুদা, I want to simulate reducing school energy use by 15 % to see if it's feasible.
- AC: Crisis page computes required kWh reduction and lists contributing strategies with deltas.

### US-5 Try a what-if scenario
> As সোহেল, I want to see what happens if I shift my ironing from 6 pm to 10 pm.
- AC: Simulator sliders recompute predicted consumption and cost; chart updates.

### US-6 Get explainable recommendations
> As রাহেলা, I want to know *why* the app is suggesting I reduce AC at night.
- AC: Each recommendation shows rule id + brief explanation in Bangla.

### US-7 Use the app in Bangla
> As রাহেলা, I want the entire UI in Bangla.
- AC: Default locale is `bn-BD`; switcher works; choice persists.

### US-8 Use on mobile
> As রাহেলা, I want to check my dashboard on my phone.
- AC: Layout works at 320 px; charts remain readable.

---

## 4. Acceptance Criteria (sample)

- AC-DASH-1: Dashboard SSR renders ≤ 1 s locally with seeded data.
- AC-FORECAST-1: Forecast MAE per household ≤ 0.5 kWh on hold-out (last 30 days).
- AC-CRISIS-1: Crisis reduction strategies sum matches total delta within 1 % tolerance.
- AC-I18N-1: All P0 routes have ≥ 95 % Bangla string coverage.
- AC-A11Y-1: axe-core reports 0 serious or critical violations on dashboard, simulator, recommendations.
- AC-RESP-1: All pages render without horizontal scroll at 320 px width.

---

## 5. Product Backlog (ordered)

| # | Item | Priority | Estimate |
| --- | --- | --- | --- |
| 1 | Synthetic data generator | P0 | S |
| 2 | Forecast pipeline (baseline + LGBM) | P0 | M |
| 3 | Dashboard skeleton + stat cards | P0 | M |
| 4 | Bangla translations | P0 | S |
| 5 | Peak-detection rule engine | P0 | S |
| 6 | Crisis mode | P0 | M |
| 7 | What-if simulator | P0 | M |
| 8 | Recommendations rules engine | P0 | S |
| 9 | Settings + persistence | P1 | S |
| 10 | Experiments dashboard | P1 | S |
| 11 | Dark mode polish | P1 | S |
| 12 | Advanced ML (CatBoost, ensembles) | P2 | M |
| 13 | Smart-meter integration | P2 | L |
| 14 | External AI advisor (pluggable) | P2 | M |
| 15 | National-grid data integration | P2 | L |
