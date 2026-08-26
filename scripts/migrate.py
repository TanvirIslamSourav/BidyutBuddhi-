"""Apply all SQL migrations.

Targets:
  - Postgres via `DATABASE_URL` (if `psycopg` is installed)
  - SQLite fallback at `data/local.db` (uses a Postgres-compatible subset)

Usage:
    python scripts/migrate.py            # apply all migrations
    python scripts/migrate.py --seed     # also apply seed
"""

from __future__ import annotations

import argparse
import os
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "db" / "migrations"
SEED = ROOT / "db" / "migrations" / "0002_seed.sql"
LOCAL_DB = ROOT / "data" / "local.db"


def sqlite_fallback(sql_text: str) -> str:
    """Strip Postgres-only constructs for SQLite demo."""
    import re
    s = sql_text
    lines = [ln for ln in s.splitlines() if not ln.strip().startswith("--")]
    cleaned = "\n".join(lines)
    # Drop DO $$ ... $$ blocks (auth schema)
    cleaned = re.sub(r"DO \$\$.*?\$\$\s*;", "", cleaned, flags=re.DOTALL)
    # Drop CREATE SCHEMA
    cleaned = re.sub(r"CREATE SCHEMA\s+\w+\s*;", "", cleaned, flags=re.IGNORECASE)
    # Strip public. schema prefix for SQLite
    cleaned = cleaned.replace("public.", "")
    # Drop CREATE TABLE auth.users and references to auth schema
    cleaned = re.sub(r"CREATE TABLE IF NOT EXISTS\s+auth\.users.*?;", "", cleaned, flags=re.DOTALL | re.IGNORECASE)
    cleaned = cleaned.replace("REFERENCES auth.users(id)", "")
    # Replace gen_random_uuid() with a SQLite expression
    cleaned = cleaned.replace("gen_random_uuid()", "lower(hex(randomblob(16)))")
    # Strip CREATE POLICY lines (SQLite has no RLS)
    cleaned = re.sub(r"CREATE POLICY .*?;", "", cleaned, flags=re.DOTALL | re.IGNORECASE)
    cleaned = re.sub(r"ALTER TABLE .*?ENABLE ROW LEVEL SECURITY;", "", cleaned, flags=re.IGNORECASE)
    # Drop JSONB casts
    cleaned = re.sub(r"::\s*JSONB", "", cleaned, flags=re.IGNORECASE)
    return cleaned


def apply_sqlite(path: Path, do_seed: bool) -> None:
    LOCAL_DB.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(LOCAL_DB))
    conn.executescript("PRAGMA foreign_keys = ON;")
    # Use SQLite-specific schema files
    init_sql = MIGRATIONS / "0001_init.sqlite.sql"
    seed_sql = MIGRATIONS / "0002_seed.sqlite.sql"
    conn.executescript(init_sql.read_text(encoding="utf-8"))
    print(f"Applied {init_sql.name} (sqlite)")
    # Apply any numbered extra SQLite migrations (0003, 0004, ...)
    for extra in sorted(MIGRATIONS.glob("*.sqlite.sql")):
        if extra.name in (init_sql.name, seed_sql.name):
            continue
        try:
            conn.executescript(extra.read_text(encoding="utf-8"))
            print(f"Applied {extra.name} (sqlite)")
        except sqlite3.OperationalError as e:
            # Idempotent: column already exists is fine
            if "duplicate column" in str(e).lower():
                print(f"  {extra.name}: already applied (skipping)")
            else:
                raise
    if do_seed and seed_sql.exists():
        conn.executescript(seed_sql.read_text(encoding="utf-8"))
        print(f"Applied {seed_sql.name} (sqlite)")
    conn.commit()
    conn.close()


def apply_postgres(url: str, do_seed: bool) -> bool:
    try:
        import psycopg  # type: ignore
    except ImportError:
        return False
    with psycopg.connect(url) as conn:
        with conn.cursor() as cur:
            for sql_file in sorted(MIGRATIONS.glob("*.sql")):
                if sql_file.name == "0002_seed.sql" and not do_seed:
                    continue
                cur.execute(sql_file.read_text(encoding="utf-8"))
                print(f"Applied {sql_file.name} (postgres)")
        conn.commit()
    return True


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--seed", action="store_true")
    args = p.parse_args()

    url = os.environ.get("DATABASE_URL")
    if url:
        if apply_postgres(url, args.seed):
            return
        print("psycopg not installed; falling back to SQLite.")
    apply_sqlite(LOCAL_DB, args.seed)
    print(f"Local DB ready: {LOCAL_DB}")


if __name__ == "__main__":
    main()
