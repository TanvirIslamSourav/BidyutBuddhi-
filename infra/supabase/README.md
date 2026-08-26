# Supabase setup

This directory ships a single, idempotent SQL file you can paste into the
Supabase SQL editor to provision a fresh project.

## One-time setup

1. Create a new Supabase project (any region close to your users).
2. **SQL editor → New query**.
3. Paste the entire contents of `schema.sql`.
4. Click **Run**. The whole script is one transaction, so a failure rolls back
   cleanly.
5. **Project Settings → API** copy:
   - `Project URL` → set as `SUPABASE_URL`.
   - `service_role` secret → set as `SUPABASE_SERVICE_ROLE_KEY` (server only;
     never expose to the browser).
   - `anon` key → set as `NEXT_PUBLIC_SUPABASE_ANON_KEY` if you plan to call
     Supabase from the client (not used in v1 — Next.js reads SQLite directly).

## Migrating an existing project

The SQL file uses `IF NOT EXISTS` / `ON CONFLICT DO NOTHING` everywhere, so
running it on an already-initialised project is a no-op. If you want to reset,
drop the public schema first:

```sql
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;
```

Then re-run `schema.sql`.

## Local Postgres (no Supabase)

The same file works on plain Postgres 14+:

```bash
psql "$DATABASE_URL" -f infra/supabase/schema.sql
```

The `auth.users` stub lets the schema apply without Supabase's auth subsystem;
real Supabase projects skip that create (it already exists).

## What is and isn't in this file

- ✅ Tables, indexes, RLS policies, demo seed (5 households + appliances + settings).
- ❌ No Supabase Storage buckets, no Edge Functions, no Auth providers — add
  those through the dashboard as needed.
- ❌ No `auth.users` policies (Supabase ships its own).