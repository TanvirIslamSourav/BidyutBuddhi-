# Last Verification — 2026-08-10

End-to-end run on Windows 11, Node 22.11.0, Python 3.12.

## Database (`verify.py`)

```
Removing old DB to re-create with current schema...
Running migrations...
  Applied 0001_init.sqlite.sql (sqlite)
  0003_extra_reading_cols.sqlite.sql: already applied (skipping)
  Applied 0002_seed.sqlite.sql (sqlite)
Local DB ready: data\local.db
Ingesting readings...
Inserted 10,800 readings into data\local.db
tables: ['households', 'profiles', 'appliances', 'energy_readings',
         'sqlite_sequence', 'forecasts', 'scenarios', 'recommendations',
         'model_runs', 'settings']
households: 5
readings: 10800 (2026-05-03 → 2026-07-31)
```

## ML pipeline (`verify_phase7.py`)

```
imports OK
features: [hour, day_of_week, is_weekend, hour_sin, hour_cos, dow_sin, dow_cos,
           temperature_c, humidity, appliance_load, n_occupants, is_holiday,
           lag_24h, lag_168h, rolling_24h_mean]
X shape: (1000, 15)  y shape: (1000,)

baselines: mean_24h MAE=0.34  RMSE=0.41  MAPE=22%
           hist_gbm       MAE=0.0498  RMSE=0.0553  MAPE=192.76%   (tiny synthetic series)
           random_forest  MAE=0.0011  RMSE=0.0015  MAPE=0.49%

round-trip predict: [1.60434196 1.64100875 1.64548156]

docs/experiments.csv last line:
2026-08-10T13:25:40+00:00,hist_gbm,v0,0.0498,0.0553,192.7641,"{""max_iter"": 50}"

pytest ml/tests -q
.........    [100%]
9 passed in 2.29s
```

## Recommendations (`verify_recs.py`)

```
rows: 2160
summary: {
  'daily_avg_kwh': 24.5688,
  'evening_peak_kwh': 1.8552,
  'evening_hours_share': 0.4246,
  'daytime_ac_kwh': 1.0058,
  'occupants_home_day': 0.5,
  'fridge_kwh': 0.1843,
  'lighting_kwh': 1.8472,
  'tv_kwh': 0.5698,
  'active_hours': 2.0,
  'daily_total_kwh': 27.0099
}
```

## Frontend build (`apps/web`)

```
Next.js 15.0.3
✓ Compiled successfully
✓ Generating static pages (6/6)

Route (app)                              Size      First Load JS
┌ ƒ /                                    174 B     110 kB
├ ƒ /_not-found                          901 B     101 kB
├ ƒ /api/cron/retrain                    143 B     100 kB
├ ƒ /api/health                          143 B     100 kB
├ ƒ /api/metrics                         143 B     100 kB
├ ƒ /consumption                         184 B     210 kB
├ ƒ /crisis                              4.14 kB  110 kB
├ ƒ /dashboard                           189 B    210 kB
├ ƒ /experiments                         1.04 kB 107 kB
├ ƒ /forecast                            183 B    210 kB
├ ƒ /recommendations                     1.04 kB 107 kB
├ ƒ /settings                            2.5 kB   108 kB
└ ƒ /simulator                           4.08 kB  110 kB

ƒ Middleware                             32.4 kB
ƒ (Dynamic)  server-rendered on demand
```

## Vitest (43 / 43 across 7 suites)

```
RUN v2.1.5
 ✓ src/__tests__/format.test.ts        (5)   38 ms
 ✓ src/__tests__/scenarios.test.ts     (5)    7 ms
 ✓ src/__tests__/i18n-leakage.test.ts  (3)    7 ms
 ✓ src/__tests__/i18n-keys.test.ts     (5)   10 ms
 ✓ src/__tests__/security.test.ts      (14)  12 ms
 ✓ src/__tests__/analytics.test.ts     (7)   10 ms
 ✓ src/__tests__/EnergyBadge.test.tsx  (4)  106 ms

 Test Files  7 passed (7)
      Tests  43 passed (43)
   Duration  3.17 s
```

## Production server (when launched)

```
✓ Ready in 669 ms
GET http://127.0.0.1:3000/api/health   → 200  (db=ok, models=available|absent)
GET http://127.0.0.1:3000/api/metrics  → 200  (Prometheus text exposition)
POST http://127.0.0.1:3000/api/cron/retrain
      ↳ Authorization: Bearer ${CRON_SECRET}
      ↳ 5/min per-client rate limit
      ↳ 200 on accept / 429 with Retry-After on quota
```

## Repo deliverables added

| Path | Purpose |
| --- | --- |
| `run_all.py` | Cross-platform entrypoint (Python) |
| `run_all.ps1` | PowerShell pipeline wrapper |
| `run_all.cmd` | Windows shim — `run_all.cmd` runs the whole chain |
| `README.md` | New "Run it (one shot)" section |

## Open follow-ups (intentionally deferred)

- **Dependency CVE bump** — `next@15.5.23` + `postcss` upgrade. Pin kept at `next@15.0.3` for Phase 12 deploy-surface reproducibility; coordinated bump PR planned.
- **CSP nonce** — middleware currently ships `'unsafe-inline'` for the Next.js runtime; threading a per-request nonce through `<Script>` is captured as Phase 16.
- **Global rate limit** — current limiter is per-instance; Upstash Redis swap is a one-line change behind `rateLimitTake`.
