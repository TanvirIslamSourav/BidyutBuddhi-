# Security Threat Model — BidyutBuddhi

> Documented in Phase 14. Review on every major change to auth, deployment
> surface, or the data pipeline. Keep the **Mitigation** column linked to the
> code that enforces it.

## 1. Assets

| Asset | Where it lives | Sensitivity |
| --- | --- | --- |
| Household consumption readings | `db.migrations.readings` (Supabase / SQLite) | **Medium** — pseudonymous, but reveals lifestyle patterns |
| Model artefacts | `models/household_*__v1.pkl` | **Low** — public competitive baseline |
| `CRON_SECRET`, `SENTRY_DSN`, `DATABASE_URL`, `VERCEL_CRON_SECRET` | Vercel env vars | **High** — auth & data access |
| Per-user locale preference | `localStorage` (Bangla/English switch) | **None** |

## 2. Trust boundaries

```
 [Public internet]
        |
        v
   Vercel CDN / WAF  (TLS, DDoS)
        |
        v
   Middleware  ---->  /api/health (rate-limited)
        |            /api/metrics (rate-limited)
        |            /api/cron/retrain (Bearer + rate-limited)
        |
        v
   Next.js routes (page.tsx + static assets)
        |
        v
   node:sqlite   <-- read-only  (file:./data/local.db)
        |
        v
   Postgres (Supabase)  <-- production, RLS enabled
```

## 3. Threats & mitigations

| # | Threat | Likelihood | Impact | Mitigation | Evidence |
| --- | --- | --- | --- | --- | --- |
| T1 | Timing attack on `CRON_SECRET` comparison | Low | High | `crypto.timingSafeEqual` via `timingSafeEqualString` | `apps/web/src/lib/security/risk.ts` |
| T2 | Cron endpoint brute-force by authenticated scripter | Medium | Medium | Per-client rate limit (5/min) + structured 429 + log | `apps/web/src/app/api/cron/retrain/route.ts` |
| T3 | Health/metrics scrape DoS | Medium | Low | Rate limits (30/s for health, 12/min for metrics) | `apps/web/src/app/api/{health,metrics}/route.ts` |
| T4 | Log injection via client-supplied `x-request-id` | Medium | Low | Strict alphanumeric + length cap, otherwise server-generated UUID | `apps/web/src/middleware.ts` |
| T5 | XSS / click-jacking via unfinished features | Low | Medium | CSP + `frame-ancestors 'none'` + `X-Content-Type-Options: nosniff` | `apps/web/src/lib/security/headers.ts` + `middleware.ts` |
| T6 | Privilege escalation via unsigned cron callback | Medium | Medium | Bearer-equality check + Vercel signature fallback | `apps/web/src/app/api/cron/retrain/route.ts` |
| T7 | Vulnerable npm dependency shipped to production | Medium | High | `npm audit --omit=dev --audit-level=high` step in CI | `.github/workflows/ci.yml` |
| T8 | Path traversal via crafted URLs | Low | Medium | ESLint + Next.js route conventions; no `fs` reads from user input | `apps/web/src/app/api/health/route.ts` (only `process.cwd()`-relative paths) |
| T9 | Multi-instance rate-limit inconsistency | Medium | Low | Per-instance enforcement; deploy notes recommend Upstash for shared limit | `infra/README.md` |
| T10 | Secret leakage in logs | Low | High | Logger redacts unknown fields; no `process.env` echo paths | `apps/web/src/lib/monitoring/logger.ts` |

## 4. Residual risk

- The rate limiter is **per-instance**. On serverless platforms with many
  cold-starts the effective limit is `capacity × instances`. For tighter
  global limits, swap `apps/web/src/lib/security/risk.ts` for an Upstash
  Redis implementation behind the same `rateLimitTake` signature.
- CSP allows `'unsafe-inline'` styles and scripts because the app uses
  Next.js's inline runtime. Tightening to `'nonce-...'` requires generating
  a nonce per request and threading it through `<Script>` — captured as
  Phase 15 work.

## 5. Incident response

1. **Secret compromise** — rotate in Vercel env vars, redeploy, audit logs
   for `/api/cron/retrain` triggers around the exposure window.
2. **Dependency CVE** — `npm audit` is the source of truth; bump the locked
   version in `apps/web/package-lock.json` and open a hotfix PR.
3. **DoS observability** — sustained 429s appear in `bidyutbuddhi_http_requests_total`
   on the `/api/*` routes; alert on `rate(...) > 0.1` for 10m.

## 6. Verification

Run from the ASCII mirror:

```bash
cd apps/web
npm run typecheck && npm run lint && npm test
```

All Phase 14 tests (`src/__tests__/security.test.ts`) must pass.
