-- 0001_init.sql
-- Supabase-friendly Postgres schema for বিদ্যুৎবুদ্ধি.
-- Designed to also run on plain Postgres 14+. SQLite-compatible column types avoided where possible.

BEGIN;

-- ---------- auth.users stub ----------
-- Supabase ships auth.users; we define a stub so the schema is self-contained
-- on plain Postgres. In Supabase, skip this create.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'auth') THEN
    CREATE SCHEMA auth;
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS auth.users (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email         TEXT UNIQUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- households ----------
CREATE TABLE IF NOT EXISTS public.households (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name          TEXT NOT NULL,
    division      TEXT,
    district      TEXT,
    type          TEXT NOT NULL CHECK (type IN ('family','shop','school','other')),
    n_occupants   INT NOT NULL DEFAULT 0,
    tariff_bdt    NUMERIC(10,2) NOT NULL DEFAULT 7.50,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- profiles ----------
CREATE TABLE IF NOT EXISTS public.profiles (
    id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name     TEXT,
    locale        TEXT NOT NULL DEFAULT 'bn' CHECK (locale IN ('bn','en')),
    household_id  UUID REFERENCES public.households(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- appliances ----------
CREATE TABLE IF NOT EXISTS public.appliances (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    category      TEXT NOT NULL CHECK (category IN ('cooling','lighting','cooking','cleaning','entertainment','computing','other')),
    rated_watts   INT NOT NULL CHECK (rated_watts >= 0),
    quantity      INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS appliances_household_idx ON public.appliances(household_id);

-- ---------- energy_readings ----------
CREATE TABLE IF NOT EXISTS public.energy_readings (
    id            BIGSERIAL PRIMARY KEY,
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    ts            TIMESTAMPTZ NOT NULL,
    kwh           NUMERIC(10,4) NOT NULL CHECK (kwh >= 0),
    temperature_c NUMERIC(5,2),
    humidity      NUMERIC(4,3),    appliance_load NUMERIC(8,4),
    n_occupants   INTEGER,
    is_holiday    BOOLEAN NOT NULL DEFAULT FALSE,    source        TEXT NOT NULL DEFAULT 'mock' CHECK (source IN ('mock','manual','imported')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (household_id, ts)
);
CREATE INDEX IF NOT EXISTS energy_readings_household_ts_idx
    ON public.energy_readings(household_id, ts DESC);

-- ---------- forecasts ----------
CREATE TABLE IF NOT EXISTS public.forecasts (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    generated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    horizon_hours INT  NOT NULL CHECK (horizon_hours > 0),
    predictions   JSONB NOT NULL,
    model_version TEXT NOT NULL,
    metrics       JSONB
);
CREATE INDEX IF NOT EXISTS forecasts_household_idx
    ON public.forecasts(household_id, generated_at DESC);

-- ---------- scenarios ----------
CREATE TABLE IF NOT EXISTS public.scenarios (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    params        JSONB NOT NULL,
    result        JSONB,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- recommendations ----------
CREATE TABLE IF NOT EXISTS public.recommendations (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    rule_id       TEXT NOT NULL,
    severity      TEXT NOT NULL CHECK (severity IN ('info','warning','critical')),
    title_bn      TEXT NOT NULL,
    title_en      TEXT NOT NULL,
    body_bn       TEXT NOT NULL,
    body_en       TEXT NOT NULL,
    est_savings_kwh NUMERIC(10,3),
    generated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS recommendations_household_idx
    ON public.recommendations(household_id, generated_at DESC);

-- ---------- model_runs ----------
CREATE TABLE IF NOT EXISTS public.model_runs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name    TEXT NOT NULL,
    version       TEXT NOT NULL,
    metrics       JSONB NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- settings ----------
CREATE TABLE IF NOT EXISTS public.settings (
    household_id  UUID PRIMARY KEY REFERENCES public.households(id) ON DELETE CASCADE,
    locale        TEXT NOT NULL DEFAULT 'bn' CHECK (locale IN ('bn','en')),
    currency      TEXT NOT NULL DEFAULT 'BDT',
    theme         TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light')),
    crisis_target_pct NUMERIC(5,2) NOT NULL DEFAULT 10.00,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------- RLS templates ----------
-- Enable RLS but allow service role full access. Real policies below are
-- minimal; tighten in production.
ALTER TABLE public.households       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appliances       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.energy_readings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forecasts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenarios        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings         ENABLE ROW LEVEL SECURITY;

-- Public read for anon (demo) — replace with auth.uid()-based policies later.
CREATE POLICY anon_read_households       ON public.households       FOR SELECT USING (true);
CREATE POLICY anon_read_appliances       ON public.appliances       FOR SELECT USING (true);
CREATE POLICY anon_read_energy_readings  ON public.energy_readings  FOR SELECT USING (true);
CREATE POLICY anon_read_forecasts        ON public.forecasts        FOR SELECT USING (true);
CREATE POLICY anon_read_recommendations  ON public.recommendations  FOR SELECT USING (true);
CREATE POLICY anon_read_scenarios        ON public.scenarios        FOR SELECT USING (true);
CREATE POLICY anon_read_settings         ON public.settings         FOR SELECT USING (true);

COMMIT;
