"""Ingest synthetic hourly readings into the local SQLite DB.

Maps synthetic household IDs 1..5 to the seed household UUIDs and inserts the
last N days of hourly rows.

Usage:
    python scripts/ingest_readings.py --days 90
"""

from __future__ import annotations

import argparse
import sqlite3
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from ml.data.generate_synthetic import generate  # noqa: E402

HOUSEHOLD_UUIDS = {
    1: "11111111-1111-1111-1111-111111111111",
    2: "22222222-2222-2222-2222-222222222222",
    3: "33333333-3333-3333-3333-333333333333",
    4: "44444444-4444-4444-4444-444444444444",
    5: "55555555-5555-5555-5555-555555555555",
}


def ingest(days: int, db_path: Path, csv_path: Path) -> None:
    if not csv_path.exists():
        print(f"Generating synthetic data to {csv_path} ...")
        df = generate(n_days=max(days, 365), n_households=5, seed=42)
        csv_path.parent.mkdir(parents=True, exist_ok=True)
        df.to_csv(csv_path, index=False)
    df = pd.read_csv(csv_path, parse_dates=["ts"])
    df = df.sort_values("ts").groupby("household_id").tail(days * 24).reset_index(drop=True)

    conn = sqlite3.connect(str(db_path))
    cur = conn.cursor()
    inserted = 0
    for hid, uuid in HOUSEHOLD_UUIDS.items():
        sub = df[df["household_id"] == hid]
        rows = [
            (
                uuid,
                row.ts.strftime("%Y-%m-%d %H:%M:%S"),
                float(row.kwh),
                float(row.temperature_c),
                float(row.humidity),
                float(row.appliance_load),
                int(row.n_occupants),
                int(row.is_holiday),
                str(row.source),
            )
            for row in sub.itertuples()
        ]
        cur.executemany(
            """INSERT OR REPLACE INTO energy_readings
               (household_id, ts, kwh, temperature_c, humidity, appliance_load, n_occupants, is_holiday, source)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            rows,
        )
        inserted += len(rows)
    conn.commit()
    conn.close()
    print(f"Inserted {inserted:,} readings into {db_path}")


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--days", type=int, default=90)
    p.add_argument("--db", type=str, default=str(ROOT / "data" / "local.db"))
    p.add_argument("--csv", type=str, default=str(ROOT / "data" / "processed" / "synthetic_v1.csv"))
    args = p.parse_args()
    ingest(args.days, Path(args.db), Path(args.csv))


if __name__ == "__main__":
    main()
