# Observability — BidyutBuddhi

What we measure, why, and what to do when an alert fires.

## Metrics

| Metric | Type | Labels | What it tells you |
| --- | --- | --- | --- |
| `bidyutbuddhi_http_requests_total` | counter | `route`, `status` | QPS + error rate by route. Route labels are normalised in middleware (numeric/UUID segments collapsed to `:id`). |
| `bidyutbuddhi_db_households` | gauge | — | Cardinality of seeded households. Drops → DB read failure. |
| `bidyutbuddhi_db_last_reading_unix` | gauge | — | Freshness of the most recent reading for household 1 (Unix seconds). Lag > 6 h → ingest pipeline stalled. |
| `bidyutbuddhi_build_info` | gauge | `sha`, `env` | Always 1; labels carry the build SHA + environment so dashboards can filter per deploy. |

Scrape with `GET /api/metrics` (Prometheus exposition format, `Cache-Control: no-store`).

## Logs

Single-line JSON to stdout via `apps/web/src/lib/monitoring/logger.ts`. Example:

```json
{"ts":"2026-08-10T07:30:01.123Z","level":"info","msg":"health.probe","status":"ok","db":"ok"}
{"ts":"2026-08-10T07:30:05.450Z","level":"warn","msg":"db.open_failed","err":"ENOENT","filePath":"/data/local.db"}
```

Add `SENTRY_DSN` to forward `warn`/`error` records to Sentry (HTTP transport,
no SDK required).

## Suggested alerts (Prometheus rules)

```yaml
groups:
- name: bidyutbuddhi
  rules:
  - alert: BidyutBuddhiDown
    expr: up{job="bidyutbuddhi"} == 0
    for: 2m
    labels: { severity: critical }
    annotations:
      summary: "BidyutBuddhi is not scraping"

  - alert: BidyutBuddhiDbStale
    expr: time() - bidyutbuddhi_db_last_reading_unix > 21600
    for: 10m
    labels: { severity: warning }
    annotations:
      summary: "Readings have not arrived in 6h"

  - alert: BidyutBuddhiHighErrorRate
    expr: |
      sum(rate(bidyutbuddhi_http_requests_total{status=~"5.."}[5m]))
      / sum(rate(bidyutbuddhi_http_requests_total[5m])) > 0.05
    for: 5m
    labels: { severity: warning }
    annotations:
      summary: ">5% of requests returning 5xx over the last 5m"
```

## Health probe contract

`GET /api/health` returns:

```json
{
  "status": "ok" | "degraded",
  "db": "ok" | "empty" | "missing" | "error",
  "model": { "present": true, "path": "...", "sizeBytes": 12345 },
  "build": { "sha": "...", "time": "...", "nodeEnv": "production" }
}
```

- `200` when `db == "ok"` and `model.present == true`.
- `503` otherwise. Body is identical, so load balancers can keep polling without
  parsing.

## Local debug

```bash
curl -s localhost:3000/api/health | jq
curl -s localhost:3000/api/metrics | head -40
```