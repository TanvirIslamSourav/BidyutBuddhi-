"""Run the recommendations engine and write results to `data/recommendations.json`.

Usage:
    python scripts/run_recommendations.py
"""
from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

import pandas as pd  # noqa: E402

from ml.rules.engine import generate  # noqa: E402

DB = ROOT / "data" / "local.db"
OUT = ROOT / "data" / "recommendations.json"


def main() -> None:
    conn = sqlite3.connect(str(DB))
    df = pd.read_sql_query("SELECT * FROM energy_readings", conn, parse_dates=["ts"])
    settings = pd.read_sql_query("SELECT * FROM settings", conn)
    households = pd.read_sql_query("SELECT * FROM households", conn)
    conn.close()

    print(f"Loaded {len(df):,} readings, {len(households)} households")

    all_recs: dict[str, list[dict]] = {}
    for _, h in households.iterrows():
        sub = df[df["household_id"] == h["id"]].sort_values("ts")
        if len(sub) < 24:
            print(f"  {h['id']}: skipping (insufficient data)")
            continue
        s = settings[settings["household_id"] == h["id"]].iloc[0].to_dict() if len(settings) else None
        recs = generate(sub, h["id"], settings=s)
        all_recs[h["id"]] = [r.to_dict() for r in recs]
        print(f"  {h['id']}: {len(recs)} recommendations")

    OUT.write_text(json.dumps(all_recs, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nWrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()