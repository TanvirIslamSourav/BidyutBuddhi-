# BidyutBuddhi infra

Everything you need to ship, observe, and roll back BidyutBuddhi without
reading the codebase.

| Path | Purpose |
| --- | --- |
| `vercel.json` | Vercel project config (regions, security headers, cron schedule). |
| `docker/Dockerfile` | Self-hosted build: multi-stage Node 22 alpine image with `node:sqlite`. |
| `docker/docker-compose.yml` | One-command `docker compose up` for local prod smoke-test. |
| `docker/.dockerignore` | Keeps build context small. |
| `supabase/schema.sql` | Idempotent DDL + demo seed for a fresh Supabase project. |
| `supabase/README.md` | How to apply the schema to a fresh project. |
| `scripts/check-bundle-budget.mjs` | Fails CI if shared chunks > 80 (proxy for > 250 kB First Load JS). |

## Deployment matrix

| Target | When to use | Command |
| --- | --- | --- |
| Vercel | Default for v1. Zero-config Next.js + cron + edge headers. | Push to `main` → Vercel auto-deploys. |
| Docker | On-prem / Bangladesh-region VPS / air-gapped demo. | `docker compose -f infra/docker/docker-compose.yml up --build` |
| Supabase | Backing DB if/when you outgrow SQLite. | Paste `infra/supabase/schema.sql` into the SQL editor. |

## CI

`.github/workflows/ci.yml` runs on every push/PR:

1. **python** — `ruff check` + `pytest ml/tests` (Phase 1-9 ML tests).
2. **web** — `tsc --noEmit` + `next lint` + `vitest run` + `next build` + bundle budget.
3. **e2e** — downloads the `.next` artefact, boots `next start`, probes `/api/health`
   for 30 s.

`.github/workflows/release.yml` runs on `v*.*.*` tags: source archive + Docker
image build + smoke probe.

## Observability endpoints

| Endpoint | Purpose | Notes |
| --- | --- | --- |
| `GET /api/health` | Liveness + readiness. 200/503. | Includes DB probe + model artefact presence + build SHA. No secrets in body. |
| `GET /api/metrics` | Prometheus exposition. | Counters (`bidyutbuddhi_http_requests_total`), gauges (`bidyutbuddhi_db_households`, `bidyutbuddhi_db_last_reading_unix`, `bidyutbuddhi_build_info`). |
| `GET /api/cron/retrain` | Vercel Cron entry-point. | Requires `Authorization: Bearer ${CRON_SECRET}`. Records trigger; actual training runs in Python. |
| `GET /` etc. | Web app. | Adds `x-request-id` + `x-response-time-ms` via middleware. |

All logs are structured JSON to stdout (one record per line). Sentry is wired
in via `SENTRY_DSN` (optional). If unset, log records go to stdout only.

## Rollback

- **Vercel:** `vercel rollback` (CLI) or **Deployments → ⋯ → Promote to Production**
  on the previous good build.
- **Docker:** `docker compose down && docker compose up` with the previous image
  tag pinned in `docker-compose.yml`.
- **Database:** the SQLite file in `data/local.db` is gitignored but versioned
  via the synthetic generator. To rebuild: `python ml/data/generate_synthetic.py`
  → `python scripts/ingest_readings.py`.

## Secrets

Required environment variables (see `apps/web/.env.example`):

```
DATABASE_URL=file:../../data/local.db
DEFAULT_HOUSEHOLD_ID=1
AI_PROVIDER=local
# Optional:
CRON_SECRET=...
SENTRY_DSN=...
```

Never commit `.env.local` or any `*.env` file outside `.env.example`.