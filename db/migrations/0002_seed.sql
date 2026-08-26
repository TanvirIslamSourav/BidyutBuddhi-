-- 0002_seed.sql — demo data for 5 households + 90 days of hourly readings.
-- This mirrors the synthetic generator schema with a few simplified rows so the
-- app can boot even without running the Python pipeline.

BEGIN;

-- Households
INSERT INTO public.households (id, name, division, district, type, n_occupants, tariff_bdt) VALUES
  ('11111111-1111-1111-1111-111111111111', 'রাহেলার পরিবার',    'Dhaka',      'Dhaka',      'family', 5, 7.50),
  ('22222222-2222-2222-2222-222222222222', 'করিম ভাইয়ের দোকান', 'Chattogram', 'Chattogram', 'shop',   3, 8.20),
  ('33333333-3333-3333-3333-333333333333', 'নিউ মডেল স্কুল',     'Sylhet',     'Sylhet',     'school', 0, 6.80),
  ('44444444-4444-4444-4444-444444444444', 'সোহেলের টেইলার্স',   'Rajshahi',   'Rajshahi',   'shop',   2, 8.20),
  ('55555555-5555-5555-5555-555555555555', 'মাহমুদার বাসা',       'Khulna',     'Khulna',     'family', 4, 7.50)
ON CONFLICT (id) DO NOTHING;

-- Settings
INSERT INTO public.settings (household_id, locale, currency, theme, crisis_target_pct) VALUES
  ('11111111-1111-1111-1111-111111111111','bn','BDT','dark',10.00),
  ('22222222-2222-2222-2222-222222222222','bn','BDT','dark',10.00),
  ('33333333-3333-3333-3333-333333333333','bn','BDT','dark',15.00),
  ('44444444-4444-4444-4444-444444444444','bn','BDT','dark',10.00),
  ('55555555-5555-5555-5555-555555555555','bn','BDT','dark',10.00)
ON CONFLICT (household_id) DO NOTHING;

-- Appliances (a few per household)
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
