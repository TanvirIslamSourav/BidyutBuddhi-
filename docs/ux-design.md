# UX Design — বিদ্যুৎবুদ্ধি

## 1. Design Principles

1. **Bangla-first** — Default copy is বাংলা; English is a switch, not a default.
2. **Trustworthy** — Numbers are explained, simulations are labelled.
3. **Minimal** — No glassmorphism, no decorative gradients, no noisy animations.
4. **Data-focused** — Charts and numbers do the talking.
5. **Mobile-first** — Designed at 320 px, scaled up.
6. **Accessible** — WCAG AA: focus rings, ARIA, color-independent status, reduced motion.

## 2. Typography

- **Bangla:** `Noto Sans Bengali` (Google Fonts) — excellent Bangla rendering, free.
- **English / numerals:** `Inter`.
- Numerals: Bengali by default (`bn-BD` locale), Arabic numerals as fallback.

Sizes:
- Display: 32 / 28 / 24
- Body: 16
- Caption: 13

## 3. Color Tokens

Energy state palette (color-independent meaning; text + icon always present):

| Token | Hex | Meaning |
| --- | --- | --- |
| `energy.low` | `#10B981` | Low usage |
| `energy.moderate` | `#F59E0B` | Moderate usage |
| `energy.high` | `#EF4444` | High usage / peak |
| `brand.primary` | `#0EA5E9` | Brand (sky-500) |
| `brand.accent` | `#14B8A6` | Teal accent |
| `surface.bg` | `#0B1220` (dark) / `#F8FAFC` (light) | Background |
| `surface.card` | `#111827` / `#FFFFFF` | Cards |
| `text.primary` | `#F8FAFC` / `#0F172A` | Primary text |
| `text.muted` | `#94A3B8` / `#475569` | Secondary text |

Dark mode is the default; light mode available.

## 4. Information Architecture (Sitemap)

```
/                    Landing
/dashboard           Today's overview + forecast
/consumption         Drillable analytics
/forecast            Next-7-day forecast detail
/crisis              Energy Crisis Mode
/simulator           What-If Simulator
/recommendations     Rule-based advice
/experiments         ML experiment dashboard
/settings            Locale, tariff, theme
/about               Project context, disclaimer
```

## 5. User Flows

### Flow A — First-time user
1. Land on `/`.
2. Read mission + disclaimer (data is modelled, not real grid).
3. Click **Enter Dashboard** → `/dashboard`.
4. Dashboard loads with seeded household 1.
5. Switch language to বাংলা if desired (auto-detected).

### Flow B — Household checking bill
1. `/dashboard` → see today's consumption, forecast, peak.
2. Click forecast card → `/forecast` → 7-day chart.
3. Click crisis banner → `/crisis` → set 15 % target.
4. Read recommended strategies → toggle `/recommendations`.

### Flow C — Small business planning
1. `/simulator` → adjust peak-hour shift slider.
2. Compare predicted cost before/after.
3. Save scenario to `/settings` or copy values.

## 6. Screen Specifications (wireframes — ASCII)

### Dashboard (`/dashboard`)
```
┌───────────────────────────────────────────────────────────┐
│ ☰  বিদ্যুৎবুদ্ধি                  🅱 EN ▾   🌗  ⚙          │
├───────────────────────────────────────────────────────────┤
│ হ্যালো, রাহেলা 👋                                          │
│ আজ ১২ আগস্ট ২০২৬ · ঢাকা                                    │
│                                                            │
│ ┌────────────┐ ┌────────────┐ ┌────────────┐ ┌──────────┐ │
│ │ আজকের      │ │ আগামীকাল   │ │ এই মাস     │ │ পিক সময়  │ │
│ │ 4.8 kWh    │ │ 5.1 kWh    │ │ 92 kWh     │ │ 🟡 সন্ধ্যা │ │
│ │ ৳ 36       │ │ ৳ 38       │ │ ৳ 690      │ │ 19–22   │ │
│ └────────────┘ └────────────┘ └────────────┘ └──────────┘ │
│                                                            │
│ ┌──────────────────────────────────────────────────────┐  │
│ │ আজকের ঘণ্টাভিত্তিক ব্যবহার (Hourly)                    │  │
│ │ [ Area chart, peak window highlighted in red ]        │  │
│ └──────────────────────────────────────────────────────┘  │
│                                                            │
│ ┌──────────────────────────────────────────────────────┐  │
│ │ এই সপ্তাহের প্রবণতা (Weekly)                          │  │
│ │ [ Bar chart, target line ]                            │  │
│ └──────────────────────────────────────────────────────┘  │
│                                                            │
│ সাম্প্রতিক কার্যকলাপ (Recent)  [ list of last 7 days ]    │
└───────────────────────────────────────────────────────────┘
```

### Simulator (`/simulator`)
```
Controls (sliders / toggles) on the left, output cards on the right.

Sliders:
  Temperature Δ      [-5 … +5 °C]
  AC usage           [0 … 150 %]
  Lighting           [0 … 100 %]
  Peak-hour shift    [0 … 6 h]
  Working hours      [0 … +4 h]

Output cards:
  Predicted kWh (today)
  Estimated cost (৳)
  Peak demand (kW)
  Saving vs baseline (%)
  Risk badge
```

### Crisis (`/crisis`)
```
[ Banner: ⚠ Simulation — values are modelled, not measured ]
Target reduction: [slider 5 … 30 %]
Current demand: 12.4 kWh
Required reduction: 1.24 kWh
Suggested strategies (each toggleable):
  ☐ Shift flexible loads to off-peak       -0.45 kWh
  ☐ Reduce cooling 1°C                     -0.32 kWh
  ☐ Reduce lighting                        -0.18 kWh
  ☐ Avoid peak-hour ironing                -0.28 kWh
[ Before / After chart ]
[ Save as scenario ]
```

## 7. Component Inventory

| Component | Purpose |
| --- | --- |
| `AppShell` | Header + nav + content slot |
| `StatCard` | KPI tile (label, value, delta, icon) |
| `ChartCard` | Card wrapper around a Recharts chart |
| `EnergyBadge` | Low / moderate / high with icon + text |
| `BanglaNumber` | Locale-aware number formatter |
| `LanguageSwitcher` | bn/en toggle |
| `CrisisBanner` | Yellow simulation banner |
| `ScenarioSlider` | Labeled slider with value display |
| `RecommendationCard` | Rule card with severity + why-toggle |
| `EmptyState` | Friendly empty placeholder |
| `NavDrawer` | Mobile navigation |
| `ThemeToggle` | Dark / light |

## 8. Responsive Strategy

- Tailwind breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`, `2xl 1440`.
- Mobile nav via drawer < `md`.
- Charts via `ResponsiveContainer`.
- Tables collapse to stacked cards on small screens.
- Min touch target 44 × 44 px.

## 9. Accessibility Strategy

- Semantic HTML (`<header>`, `<main>`, `<nav>`, `<section>`).
- Single `<h1>` per page.
- Visible focus ring (`outline-2 outline-offset-2 outline-sky-500`).
- Charts include `aria-label` summary + hidden data table.
- Status badges: icon + text + color.
- Reduced motion: `motion-safe:` / `motion-reduce:` Tailwind variants.
- Form inputs with `<label htmlFor>`.
- `lang` attribute set on `<html>` based on locale.

## 10. Internationalization

- `messages/bn.json`, `messages/en.json`.
- Custom `useT()` hook + `<T id="...">` component.
- Locale defaults to `bn`; switch in header persists in cookie + DB `settings.locale`.
- Numbers formatted with `Intl.NumberFormat('bn-BD' | 'en-US')`.
