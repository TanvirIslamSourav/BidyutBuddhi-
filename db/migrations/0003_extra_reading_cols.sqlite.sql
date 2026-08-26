-- 0003_extra_reading_cols.sqlite.sql
-- Add auxiliary columns to energy_readings that were referenced by ingest
-- but not present in 0001_init.sqlite.sql. Safe to re-run thanks to guards.

ALTER TABLE energy_readings ADD COLUMN appliance_load REAL;
ALTER TABLE energy_readings ADD COLUMN n_occupants INTEGER;
ALTER TABLE energy_readings ADD COLUMN is_holiday  INTEGER NOT NULL DEFAULT 0;