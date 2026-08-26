# বিদ্যুৎবুদ্ধি (BidyutBuddhi) — Product Discovery

> **Tagline (বাংলা):** কম বিদ্যুৎ খরচ করুন, স্মার্টভাবে পরিকল্পনা করুন।
> **Tagline (English):** Understand energy. Predict demand. Save electricity.

---

## 1. Problem Statement

Bangladesh faces structural electricity-supply challenges — recurring load-shedding, summer peak deficits, fuel-cost volatility, and rapid demand growth from household cooling, small businesses, and digital services. Most consumers receive only a monthly bill with little visibility into:

- **When** they use electricity (peak vs off-peak hours).
- **Which** appliances or activities drive the bill.
- **What** next month is likely to cost them.
- **What** they could realistically change to lower consumption and cost.

The platform addresses this **information and decision-support gap**, not the national-grid engineering problem. We do not claim authority over BPDB/PGCB operational data — we model observed household-level consumption and help users act on it.

> Sources for problem framing: public references include World Bank ESMAP reports, IEA Bangladesh country profile, BPDB annual reports. All quantitative claims about national grid figures are marked `[assumption]` where not directly verified from a cited source.

---

## 2. Product Vision

বিদ্যুৎবুদ্ধি is a **Bangladesh-focused energy intelligence and forecasting platform** that helps households, small businesses, and educational institutions:

1. **Understand** their electricity consumption patterns.
2. **Measure** daily, weekly, and monthly usage.
3. **Forecast** near-term demand and likely cost.
4. **Detect** peak-usage periods and anomalies.
5. **Simulate** what-if scenarios and energy-crisis reduction strategies.
6. **Optimize** behavior using explainable, rule-based recommendations.
7. **Save** electricity and money with confidence.

---

## 3. Target Users

| Segment | Description |
| --- | --- |
| **Urban / semi-urban households** | Middle-class families paying BDT 2,000–15,000/month. Want bill predictability. |
| **Small businesses** | Shops, tailors, tea-stalls, salons, clinics with single-phase meters. Want cost control. |
| **Educational institutions** | Schools, madrasas, coaching centres with predictable daytime load. Want scheduling insight. |
| **Energy-conscious citizens** | Anyone curious about appliance-level consumption in their home. |

Out-of-scope users (v1): industrial three-phase consumers, BPDB operators, utility regulators.

---

## 4. User Personas

### Persona 1 — রাহেলা (Rahela), Household Manager
- **Age:** 35 · **Location:** Mirpur, Dhaka
- **Household:** 5 members, 3-bed flat, 1 AC, 2 fridges, 4 fans, LED lighting
- **Monthly bill:** BDT 4,500–7,000 (summer peak BDT 9,000+)
- **Pain points:**
  - Bill shock at month-end.
  - No visibility into which appliance is responsible.
  - Suspects AC but cannot confirm.
- **Goals:** Predict next bill, reduce summer bill by 15%, identify the worst appliance.
- **Tech comfort:** Uses smartphones, Facebook, bKash. Prefers Bangla.

### Persona 2 — সোহেল (Sohel), Small Business Owner
- **Age:** 28 · **Location:** Chittagong
- **Business:** Tailoring shop with 2 industrial sewing machines, 1 iron, lighting
- **Monthly bill:** BDT 6,000–10,000
- **Pain points:**
  - Load-shedding damages work schedule.
  - Wants to know if upgrading to inverter AC is worth it.
  - Cannot estimate revenue impact of power cuts.
- **Goals:** Simulate appliance upgrade ROI, identify peak-hour waste, shift flexible loads.
- **Tech comfort:** Comfortable with apps in Bangla/English.

### Persona 3 — মাহমুদা (Mahmuda), School Administrator
- **Age:** 45 · **Location:** Sylhet
- **Institution:** Primary school, 8 classrooms, fans + lighting + 1 computer lab
- **Monthly bill:** BDT 8,000–12,000
- **Pain points:**
  - Cannot justify energy-saving investments to management.
  - Wants a single dashboard for monthly reports.
- **Goals:** Identify wastage, plan solar feasibility, prepare cost-saving proposals.
- **Tech comfort:** Moderate; needs clear Bangla summaries.

---

## 5. Pain Points (summary)

- **Bill shock** — monthly cost is unpredictable.
- **Peak blindness** — users cannot tell when they consume most.
- **Appliance opacity** — no easy way to attribute consumption to devices.
- **Crisis unpreparedness** — when load-shedding intensifies, users have no plan.
- **Language barrier** — most energy tools are English-only and assume technical literacy.
- **Lack of trust** — flashy savings claims without explainability feel like marketing.

---

## 6. Product Goals

| # | Goal | Measurable Outcome |
| --- | --- | --- |
| G1 | Help users forecast next-day / next-week consumption | MAE on household-level daily kWh ≤ 0.5 kWh on test split |
| G2 | Highlight peak-usage windows | Peak badge appears on dashboard with rule-based thresholds |
| G3 | Enable energy-crisis simulation | Crisis mode yields before/after kWh + cost |
| G4 | Enable what-if simulation | Scenario sliders update predicted consumption in < 500 ms |
| G5 | Explainable recommendations | Every recommendation shows the rule that fired |
| G6 | Bangla-first, English-secondary UI | All P0 strings translated; language persists |
| G7 | Accessible, mobile-first | WCAG AA pass on axe-core; works at 320 px width |
| G8 | Trustworthy | Simulation copy clearly labelled; no national-grid claims |

---

## 7. Non-Goals (v1)

- Real-time integration with BREB / DPDC / DESCO / BPDB systems.
- Smart-meter IoT hardware integration.
- National-level demand forecasting.
- Payment or utility billing.
- Mobile native apps (web only).
- External AI/LLM APIs in the critical path.
- Multi-tenant SaaS for utilities.

---

## 8. Assumptions

- `A1` Hourly consumption readings are sufficient granularity for the user-facing forecast (v1). `[assumption]`
- `A2` Synthetic, plausibly BD-shaped data is acceptable for a working demo until a real-world dataset is integrated. `[assumption — locked with supervisor]`
- `A3` Average residential tariff for cost estimation ≈ BDT 7.5 / kWh blended. `[assumption — should be replaced with user-entered tariff in production]`
- `A4` Target users have intermittent internet; offline-tolerant UI patterns (caching, debounced recalculation) are adequate. `[assumption]`
- `A5` Bangla UI must support Bengali script rendering on all major browsers shipped since 2022. `[assumption]`

---

## 9. Constraints

- **No external AI API** in v1 (OpenAI, Gemini, Claude, Groq are forbidden by project rule).
- **No MongoDB / Firebase.** Supabase-ready Postgres schema; SQLite is acceptable for local dev when Postgres is not available.
- Must run with `npm install` + `npm run dev` and `python -m ml.experiments.track` on a Windows dev box without Docker.
- Bangla text must render correctly in default browsers without extra fonts bundled.

---

## 10. Success Metrics

| Metric | Target |
| --- | --- |
| Forecast MAE per household | ≤ 0.5 kWh daily |
| Crisis mode produces consistent before/after deltas | delta matches sum of strategy contributions ± 1% |
| Recommendation explanations present | 100% of recommendations show "why" |
| Bangla coverage of P0 strings | 100% |
| `next build` passes | PASS |
| `pytest` passes | PASS |
| `vitest` passes | PASS |
| Axe-core critical violations | 0 |
| Mobile width 320 px renders without horizontal scroll | PASS |

---

## 11. Decision Log

| Decision | Status |
| --- | --- |
| Synthetic BD dataset for v1 | **Approved** |
| Local Postgres now, Supabase-ready schema | **Approved** |
| Full 23-phase iteration with verification gates | **Approved** |
| No external AI APIs in v1 | **Approved** |
| Custom lightweight i18n (no next-intl) to keep deps small | **Proposed** |
