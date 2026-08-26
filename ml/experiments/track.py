"""Experiment tracker.

Appends one row per experiment to ``docs/baseline-results.md`` and a CSV at
``docs/experiments.csv`` for at-a-glance comparison.

Usage:
    from ml.experiments.track import record
    record(name="random_forest", version="v1", metrics={...}, params={...})
"""
from __future__ import annotations

import csv
import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CSV_PATH = ROOT / "docs" / "experiments.csv"
MD_PATH = ROOT / "docs" / "baseline-results.md"

CSV_HEADER = ["timestamp", "name", "version", "mae", "rmse", "mape", "params"]


def _ensure_csv() -> None:
    CSV_PATH.parent.mkdir(parents=True, exist_ok=True)
    if not CSV_PATH.exists():
        with CSV_PATH.open("w", encoding="utf-8", newline="") as f:
            csv.writer(f).writerow(CSV_HEADER)


def record(name: str, version: str, metrics: dict[str, float], params: dict | None = None) -> None:
    _ensure_csv()
    ts = datetime.now(timezone.utc).isoformat(timespec="seconds")
    row = [
        ts,
        name,
        version,
        f"{metrics.get('mae', float('nan')):.4f}",
        f"{metrics.get('rmse', float('nan')):.4f}",
        f"{metrics.get('mape_pct', float('nan')):.4f}",
        json.dumps(params or {}, ensure_ascii=False),
    ]
    with CSV_PATH.open("a", encoding="utf-8", newline="") as f:
        csv.writer(f).writerow(row)
    append_to_markdown(name=name, version=version, metrics=metrics, params=params, ts=ts)


def append_to_markdown(name: str, version: str, metrics: dict[str, float], params: dict | None, ts: str) -> None:
    MD_PATH.parent.mkdir(parents=True, exist_ok=True)
    header = "# Baseline & Experiment Results\n\nAuto-appended by `ml.experiments.track`.\n\n"
    if not MD_PATH.exists():
        MD_PATH.write_text(header, encoding="utf-8")

    block = (
        f"## {name} `{version}` — {ts}\n\n"
        f"- MAE: **{metrics.get('mae', float('nan')):.4f}**\n"
        f"- RMSE: {metrics.get('rmse', float('nan')):.4f}\n"
        f"- MAPE: {metrics.get('mape_pct', float('nan')):.4f}%\n"
    )
    if params:
        block += f"- Params: `{json.dumps(params, ensure_ascii=False)}`\n"
    block += "\n---\n\n"

    with MD_PATH.open("a", encoding="utf-8") as f:
        f.write(block)


__all__ = ["record", "append_to_markdown"]