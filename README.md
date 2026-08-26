# BidyutBuddhi — বিদ্যুৎবুদ্ধি

**Electricity Intelligence for Bangladesh households.**

BidyutBuddhi is a bilingual (English / বাংলা) energy-intelligence platform that
helps Dhaka (and beyond) households understand their electricity bill, forecast
monthly kWh, simulate crisis-time savings strategies, and act on personalised
recommendations.

---

## ✨ Features

- **Dashboard** — last-30-day kWh, BDT, peak vs off-peak split, top appliance.
- **Consumption** — hourly heatmap, daily totals, anomaly flagging.
- **Crisis Simulator** — "what-if" savings when the grid is under stress
  (peak shift, AC setpoint, LED swap, smart plugs).
- **Forecast** — next-7-day kWh prediction with confidence band.
- **Recommendations** — rule-engine output (`ml/rules/recommendations.yaml`)
  rendered in Bangla with BDT savings.
- **Simulator** — move sliders (occupants, AC hours, tariff tier) and re-run.
- **Settings** — locale (en/bn), theme (light/dark), tariff tier, household.

All numeric output is **locale-aware**: `bn-BD` uses Bengali digits (০–৯) and
the `৳` symbol. Toggle in the header.

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       Next.js 15 (App Router)                   │
│  apps/web/src/app  ──  pages: dashboard, consumption, crisis,    │
│                         forecast, simulator, recommendations,   │
│                         experiments, settings                   │
│  apps/web/src/lib  ──  db (node:sqlite), i18n, services         │
│                         (analytics, scenarios, recommendations),│
│                         security (CSP, rate-limit, risk),       │
│                         monitoring (logger, prometheus registry)│
│  apps/web/src/middleware.ts  ──  CSP, X-Frame-Options, etc.     │
└─────────────────────────────────────────────────────────────────┘
                │                              ▲
                ▼                              │
┌──────────────────────────┐    ┌──────────────────────────────┐
│  data/local.db (SQLite)  │    │  data/recommendations.json  │
│  households, appliances, │    │  produced by Python rules   │
│  energy_readings         │    │  engine                     │
└──────────────────────────┘    └──────────────────────────────┘
                ▲                              ▲
                │                              │
┌─────────────────────────────────────────────────────────────────┐
│                     Python ML pipeline (ml/, scripts/)          │
│  preprocessing → features → baselines/XGB/LGBM → rules engine   │
│  outputs: trained models (models/), recommendations.json        │
└─────────────────────────────────────────────────────────────────┘
```

- **DB** uses Node 22 built-in `node:sqlite` — **zero native deps**.
- **i18n** is hand-rolled (no `next-intl`) for a tiny bundle and full control
  over Bengali digit shaping.
- **Observability**: `/api/metrics` exposes a Prometheus text-format endpoint
  (`bidyutbuddhi_*` series); logs are structured JSON, optionally forwarded to
  Sentry via `SENTRY_DSN`.
- **Security**: CSP + hardening headers in `middleware.ts`; per-IP rate
  limiting on `/api/cron/*` and `/api/metrics`; auth via `CRON_SECRET`.

---

## 🚀 Quick start

### Prerequisites

- **Node.js 22+** (for `node:sqlite`)
- **Python 3.11+** (for the ML pipeline)
- npm 10+ (bundled with Node 22)

### 1. Install JS deps

```bash
cd apps/web
npm install
```

### 2. Bootstrap the local SQLite DB

```bash
# from repo root
python scripts/migrate.py
python scripts/ingest_readings.py --csv data/processed/synthetic_v1.csv
```

(Or `python scripts/_run.py` to run the whole pipeline.)

### 3. Generate recommendations JSON

```bash
python scripts/run_recommendations.py
# writes data/recommendations.json
```

### 4. Run the dev server

```bash
cd apps/web
npm run dev
```

Open <http://localhost:3000>. The default household is set in the URL or via
the household selector.

### 5. Test / lint / build

```bash
cd apps/web
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run build       # next build → .next/standalone
npm run lint        # next lint
```

---

## 🐳 Docker / Vercel

- **Vercel**: push to GitHub, import the repo, set root to `apps/web`, set
  `DB_PATH` if you swap to Turso/Postgres. Cron: `vercel.json` schedules
  `/api/cron/retrain` weekly — set `CRON_SECRET`.
- **Docker**: see `infra/docker/`. The image runs the Next.js standalone
  build (`apps/web/.next/standalone`).

---

## 📁 Repo layout

```
apps/web/             Next.js 15 app (this is what you deploy)
  src/app/            App-Router pages + API routes
  src/components/     Reusable UI (AppShell, Charts, EnergyBadge…)
  src/lib/            Domain logic (db, services, i18n, security…)
  src/__tests__/      Vitest specs

ml/                   Python ML pipeline (features, models, rules)
scripts/              Python orchestration (migrate, ingest, train…)
data/                 Generated artefacts (local.db, recommendations.json)
docs/                 AI-DLC progress, architecture, threat-model…
infra/                Docker, Vercel config, bundle-budget check
```

---

## 🔒 Security

See `docs/security/threat-model.md` for the full STRIDE-style analysis.
Headers applied by middleware: `Content-Security-Policy`,
`Strict-Transport-Security`, `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
`Permissions-Policy` (no camera/mic/geo).

---

## 📜 License

MIT — see `LICENSE` (add if missing in your fork).