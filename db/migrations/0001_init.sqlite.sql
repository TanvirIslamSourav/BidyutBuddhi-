-- 0001_init.sqlite.sql
-- SQLite-compatible schema for local development (no Postgres available).
-- Schema mirrors 0001_init.sql for Postgres / Supabase.

CREATE TABLE IF NOT EXISTS households (
    id            TEXT PRIMARY KEY,
    name          TEXT NOT NULL,
    division      TEXT,
    district      TEXT,
    type          TEXT NOT NULL CHECK (type IN ('family','shop','school','other')),
    n_occupants   INTEGER NOT NULL DEFAULT 0,
    tariff_bdt    REAL NOT NULL DEFAULT 7.50,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
    id            TEXT PRIMARY KEY,
    full_name     TEXT,
    locale        TEXT NOT NULL DEFAULT 'bn' CHECK (locale IN ('bn','en')),
    household_id  TEXT REFERENCES households(id) ON DELETE SET NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS appliances (
    id            TEXT PRIMARY KEY,
    household_id  TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    category      TEXT NOT NULL CHECK (category IN ('cooling','lighting','cooking','cleaning','entertainment','computing','other')),
    rated_watts   INTEGER NOT NULL CHECK (rated_watts >= 0),
    quantity      INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS appliances_household_idx ON appliances(household_id);

CREATE TABLE IF NOT EXISTS energy_readings (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    household_id   TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    ts             TEXT NOT NULL,
    kwh            REAL NOT NULL CHECK (kwh >= 0),
    temperature_c  REAL,
    humidity       REAL,
    appliance_load REAL,
    n_occupants    INTEGER,
    is_holiday     INTEGER NOT NULL DEFAULT 0 CHECK (is_holiday IN (0,1)),
    source         TEXT NOT NULL DEFAULT 'mock' CHECK (source IN ('mock','manual','imported')),
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (household_id, ts)
);
CREATE INDEX IF NOT EXISTS energy_readings_household_ts_idx
    ON energy_readings(household_id, ts DESC);

CREATE TABLE IF NOT EXISTS forecasts (
    id            TEXT PRIMARY KEY,
    household_id  TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    generated_at  TEXT NOT NULL DEFAULT (datetime('now')),
    horizon_hours INTEGER NOT NULL CHECK (horizon_hours > 0),
    predictions   TEXT NOT NULL,  -- JSON
    model_version TEXT NOT NULL,
    metrics       TEXT            -- JSON
);
CREATE INDEX IF NOT EXISTS forecasts_household_idx
    ON forecasts(household_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS scenarios (
    id            TEXT PRIMARY KEY,
    household_id  TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    params        TEXT NOT NULL,  -- JSON
    result        TEXT,           -- JSON
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS recommendations (
    id            TEXT PRIMARY KEY,
    household_id  TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
    rule_id       TEXT NOT NULL,
    severity      TEXT NOT NULL CHECK (severity IN ('info','warning','critical')),
    title_bn      TEXT NOT NULL,
    title_en      TEXT NOT NULL,
    body_bn       TEXT NOT NULL,
    body_en       TEXT NOT NULL,
    est_savings_kwh REAL,
    generated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS recommendations_household_idx
    ON recommendations(household_id, generated_at DESC);

CREATE TABLE IF NOT EXISTS model_runs (
    id            TEXT PRIMARY KEY,
    model_name    TEXT NOT NULL,
    version       TEXT NOT NULL,
    metrics       TEXT NOT NULL,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS settings (
    household_id      TEXT PRIMARY KEY REFERENCES households(id) ON DELETE CASCADE,
    locale            TEXT NOT NULL DEFAULT 'bn' CHECK (locale IN ('bn','en')),
    currency          TEXT NOT NULL DEFAULT 'BDT',
    theme             TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light')),
    crisis_target_pct REAL NOT NULL DEFAULT 10.00,
    updated_at        TEXT NOT NULL DEFAULT (datetime('now'))
);
