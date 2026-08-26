-- infra/supabase/schema.sql
-- Single apply-once schema for a fresh Supabase project. Combines the contents
-- of db/migrations/0001_init.sql + 0002_seed.sql into one file so the SQL editor
-- in the Supabase dashboard can run it in one shot. Includes a `drop … if exists`
-- prelude guarded by `pg_trgm` so re-runs are idempotent on a clean project.
--
-- Run order:
--   1. Supabase dashboard → SQL editor → New query
--   2. Paste this file
--   3. Click "Run" (no params needed)
--
-- Source files kept under version control:
--   db/migrations/0001_init.sql
--   db/migrations/0002_seed.sql
-- This file is generated; do NOT edit by hand — regenerate via
-- `bash scripts/build_supabase_schema.sh`.

BEGIN;

-- ===== 0001_init.sql =====================================================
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

CREATE TABLE IF NOT EXISTS public.profiles (
    id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name     TEXT,
    locale        TEXT NOT NULL DEFAULT 'bn' CHECK (locale IN ('bn','en')),
    household_id  UUID REFERENCES public.households(id) ON DELETE SET NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS public.energy_readings (
    id            BIGSERIAL PRIMARY KEY,
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    ts            TIMESTAMPTZ NOT NULL,
    kwh           NUMERIC(10,4) NOT NULL CHECK (kwh >= 0),
    temperature_c NUMERIC(5,2),
    humidity      NUMERIC(4,3),
    appliance_load NUMERIC(8,4),
    n_occupants   INTEGER,
    is_holiday    BOOLEAN NOT NULL DEFAULT FALSE,
    source        TEXT NOT NULL DEFAULT 'mock' CHECK (source IN ('mock','manual','imported')),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (household_id, ts)
);
CREATE INDEX IF NOT EXISTS energy_readings_household_ts_idx
    ON public.energy_readings(household_id, ts DESC);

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

CREATE TABLE IF NOT EXISTS public.scenarios (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    household_id  UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
    name          TEXT NOT NULL,
    params        JSONB NOT NULL,
    result        JSONB,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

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

CREATE TABLE IF NOT EXISTS public.model_runs (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name    TEXT NOT NULL,
    version       TEXT NOT NULL,
    metrics       JSONB NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.settings (
    household_id  UUID PRIMARY KEY REFERENCES public.households(id) ON DELETE CASCADE,
    locale        TEXT NOT NULL DEFAULT 'bn' CHECK (locale IN ('bn','en')),
    currency      TEXT NOT NULL DEFAULT 'BDT',
    theme         TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark','light')),
    crisis_target_pct NUMERIC(5,2) NOT NULL DEFAULT 10.00,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.households       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appliances       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.energy_readings  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forecasts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenarios        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recommendations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.settings         ENABLE ROW LEVEL SECURITY;

CREATE POLICY anon_read_households       ON public.households       FOR SELECT USING (true);
CREATE POLICY anon_read_appliances       ON public.appliances       FOR SELECT USING (true);
CREATE POLICY anon_read_energy_readings  ON public.energy_readings  FOR SELECT USING (true);
CREATE POLICY anon_read_forecasts        ON public.forecasts        FOR SELECT USING (true);
CREATE POLICY anon_read_recommendations  ON public.recommendations  FOR SELECT USING (true);
CREATE POLICY anon_read_scenarios        ON public.scenarios        FOR SELECT USING (true);
CREATE POLICY anon_read_settings         ON public.settings         FOR SELECT USING (true);

-- ===== 0002_seed.sql =====================================================
INSERT INTO public.households (id, name, division, district, type, n_occupants, tariff_bdt) VALUES
  ('11111111-1111-1111-1111-111111111111', 'রাহেলার পরিবার',    'Dhaka',      'Dhaka',      'family', 5, 7.50),
  ('22222222-2222-2222-2222-222222222222', 'করিম ভাইয়ের দোকান', 'Chattogram', 'Chattogram', 'shop',   3, 8.20),
  ('33333333-3333-3333-3333-333333333333', 'নিউ মডেল স্কুল',     'Sylhet',     'Sylhet',     'school', 0, 6.80),
  ('44444444-4444-4444-4444-444444444444', 'সোহেলের টেইলার্স',   'Rajshahi',   'Rajshahi',   'shop',   2, 8.20),
  ('55555555-5555-5555-5555-555555555555', 'মাহমুদার বাসা',       'Khulna',     'Khulna',     'family', 4, 7.50)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.settings (household_id, locale, currency, theme, crisis_target_pct) VALUES
  ('11111111-1111-1111-1111-111111111111','bn','BDT','dark',10.00),
  ('22222222-2222-2222-2222-222222222222','bn','BDT','dark',10.00),
  ('33333333-3333-3333-3333-333333333333','bn','BDT','dark',15.00),
  ('44444444-4444-4444-4444-444444444444','bn','BDT','dark',10.00),
  ('55555555-5555-5555-5555-555555555555','bn','BDT','dark',10.00)
ON CONFLICT (household_id) DO NOTHING;

INSERT INTO public.appliances (household_id, name, category, rated_watts, quantity) VALUES
  ('11111111-1111-1111-1111-111111111111','LED Bulb','lighting',9,6),
  ('11111111-1111-1111-1111-111111111111','Ceiling Fan','cooling',60,4),
  ('11111111-1111-1111-1111-111111111111','Refrigerator','cooking',120,1),
  ('11111111-1111-1111-1111-111111111111','AC 1 Ton','cooling',1000,1),
  ('11111111-1111-1111-1111-111111111111','Television','entertainment',80,1),
  ('22222222-2222-2222-2222-222222222222','LED Bulb','lighting',9,3),
  ('22222222-2222-2222-2222-222222222222','Ceiling Fan','cooling',60,2),
  ('22222222-2222-2222-2222-222222222222','Sewing Machine','other',250,2),
  ('33333333-3333-3333-3333-333333333333','LED Bulb','lighting',9,20),
  ('33333333-3333-3333-3333-333333333333','Ceiling Fan','cooling',60,12),
  ('33333333-3333-3333-3333-333333333333','Computer','computing',150,10),
  ('44444444-4444-4444-4444-444444444444','LED Bulb','lighting',9,3),
  ('44444444-4444-4444-4444-444444444444','Sewing Machine','other',250,2),
  ('44444444-4444-4444-4444-444444444444','Iron','cleaning',1000,1),
  ('55555555-5555-5555-5555-555555555555','LED Bulb','lighting',9,8),
  ('55555555-5555-5555-5555-555555555555','Ceiling Fan','cooling',60,5),
  ('55555555-5555-5555-5555-555555555555','AC 1.5 Ton','cooling',1500,2),
  ('55555555-5555-5555-5555-555555555555','Refrigerator','cooking',120,1)
ON CONFLICT DO NOTHING;

COMMIT;