# Architecture — বিদ্যুৎবুদ্ধি

## 1. Stack

| Layer | Technology |
| --- | --- |
| Web framework | Next.js 15 (App Router) + TypeScript |
| UI | Tailwind CSS, shadcn/ui patterns (custom-built locally to keep deps lean), Lucide icons, Recharts, Framer Motion |
| Database | Postgres (Supabase-compatible schema). For local dev without Postgres, SQLite via `better-sqlite3` behind a thin adapter. |
| ML | Python 3.12, pandas, numpy, scikit-learn, xgboost, lightgbm |
| Tests | Vitest + React Testing Library; Pytest |
| i18n | Custom lightweight provider (`apps/web/src/lib/i18n`) |
| Containerization | Docker (`infra/docker-compose.yml`) for Postgres + Next.js |

## 2. Folder Layout

```
.
├── apps/
│   └── web/                    # Next.js 15 app
│       ├── src/app/            # App Router pages & API routes
│       ├── src/components/     # Reusable UI components
│       ├── src/lib/            # Domain logic
│       │   ├── services/       # forecast, scenarios, recommendations, analytics
│       │   ├── i18n/           # bn/en messages + provider
│       │   ├── db/             # Postgres client + query helpers
│       │   └── ai/             # AI-ready adapter (no external calls in v1)
│       ├── messages/           # bn.json / en.json
│       └── tests/              # Vitest + RTL tests
├── ml/
│   ├── data/                   # synthetic generator
│   ├── preprocessing/          # clean, fill, clip
│   ├── features/               # build.py + feature columns
│   ├── models/                 # baseline, rf, xgb, lgb, gbm
│   ├── evaluation/             # metrics + cv
│   ├── inference/              # model loader + serve
│   ├── experiments/            # tracker
│   ├── rules/                  # recommendation rules
│   └── tests/                  # pytest
├── db/
│   ├── migrations/             # 0001_init.sql …
│   └── seed/                   # seed.sql / seed.json
├── docs/                       # phase docs, README.md
├── infra/
│   └── docker-compose.yml
├── scripts/                    # python orchestration
├── data/processed/             # generated artefacts (gitignored)
└── ml/artifacts/               # trained models (gitignored)
```

## 3. High-Level System Diagram

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js UI\nTailwind + Recharts]
  end

  subgraph Next.js Server
    PAGES[App Router Pages]
    API[API Routes\n/api/forecast\n/api/scenarios\n/api/recommendations]
    SL[Service Layer\nforecast.ts / scenarios.ts /\nrecommendations.ts / analytics.ts]
  end

  subgraph ML Pipeline
    PY[Python training]
    ART[(ml/artifacts/\nbest_model.pkl + meta.json)]
  end

  subgraph Data
    PG[(Postgres / SQLite)]
    CSV[(data/processed/\nsynthetic_v1.csv)]
  end

  UI <--> PAGES
  PAGES <--> SL
  API <--> SL
  SL <--> PG
  API -. load .-> ART
  PY --> ART
  PY <--> CSV
```

## 4. Data Flow — Forecast Request

```mermaid
sequenceDiagram
  participant U as User
  participant D as /dashboard
  participant S as forecast service
  participant M as model artifact
  participant DB as Postgres

  U->>D: open /dashboard
  D->>S: getForecast(householdId, horizon)
  S->>DB: SELECT last 168 hourly readings
  DB-->>S: rows
  S->>M: predict(features)
  M-->>S: predictions + meta
  S-->>D: ForecastResult
  D-->>U: render cards
```

## 5. Service Layer

Pure-typed modules under `apps/web/src/lib/services`:

| Module | Inputs | Outputs |
| --- | --- | --- |
| `forecast` | householdId, horizon | `{ predictions: [{ts, kwh, low, high}], model_version }` |
| `scenarios` | baseScenario, deltas | `{ predicted_kwh, cost, peak_kw, risk }` |
| `recommendations` | householdContext | `{ recs: [{ rule_id, severity, savings_kwh, title_bn, body_bn }] }` |
| `analytics` | householdId, window | `{ daily[], weekly[], monthly[], hourly[], peak_share }` |
| `peakStatus` | householdContext, now | `{ status: 'low'|'moderate'|'high', label_bn, label_en }` |
| `crisis` | baseDemand, targetPct, household | `{ required_kwh, strategies[], before, after }` |

Each module exports TS interfaces and is covered by Vitest.

## 6. ML Pipeline Boundary

The Next.js app **does not** train models at runtime. It loads a serialized artifact (`ml/artifacts/best_model.pkl`) through a Node-side bridge that reads the JSON sidecar (`best_model.meta.json`) — feature schema, scaler params, training metrics — so the JS layer can build features identically.

For v1, the bridge uses a deterministic JS reimplementation of the LightGBM tree predictions produced by the trained model (we serialize the model as a JSON-friendly tree list). This avoids a Python dependency in the Next.js runtime while still being faithful.

The Python pipeline trains, evaluates, and serializes; the Next.js bridge consumes.

## 7. Database Architecture

Postgres schema with Supabase-friendly conventions (UUID PKs, `auth.users` stub, `created_at`, `updated_at`).

Tables:
- `profiles` — 1:1 with `auth.users` stub
- `households` — top-level entity
- `appliances` — child of household
- `energy_readings` — hourly rows
- `forecasts` — generated predictions + JSONB
- `scenarios` — saved simulations
- `recommendations` — fired rules
- `model_runs` — experiment metadata
- `settings` — locale, tariff, theme per household

Migrations live in `db/migrations/*.sql` and are applied by a small Python runner.

## 8. Adapter Pattern for DB

`apps/web/src/lib/db/client.ts` exports `query(sql, params)` and `one(sql, params)` backed by either:
- `pg` (production / Supabase)
- `better-sqlite3` (local dev fallback)

The service layer uses only typed helpers, never raw SQL — so swapping the driver is a one-line config change.

## 9. AI-Ready Adapter

`apps/web/src/lib/ai/advisor.ts` defines `Advisor` interface:

```ts
export interface Advisor {
  explainRecommendation(ruleId: string, ctx: HouseholdContext): Promise<{ bn: string; en: string }>;
}
```

`LocalAdvisor` (default) returns the rule's static body. A future `RemoteAdvisor` can wrap any external AI API behind the same interface. **No external API is called in v1.**

## 10. Security Boundaries

- Public env: `NEXT_PUBLIC_*` only.
- Server-only env (Supabase service role, DB URL) validated at boot via zod.
- All DB queries parameterized.
- Recommendations and crisis outputs clearly labelled **simulation**.
