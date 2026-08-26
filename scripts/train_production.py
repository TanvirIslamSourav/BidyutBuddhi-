"""Phase 10 — train the production model and persist it.

Trains one HistGBM per household using the full synthetic history, then
saves the fitted model + sidecar JSON for the Next.js API route to consume.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import joblib
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from ml.features.build import FEATURE_COLUMNS, build_feature_matrix  # noqa: E402
from ml.inference.serve import ModelArtifact, now_iso, save_model  # noqa: E402

CSV = ROOT / "data" / "processed" / "synthetic_v1.csv"
MODELS_DIR = ROOT / "models"


def train_one(df: pd.DataFrame, household_id: int) -> ModelArtifact:
    sub = df[df["household_id"] == household_id].sort_values("ts").reset_index(drop=True)
    X, y = build_feature_matrix(sub)
    model = HistGradientBoostingRegressor(max_iter=400, max_depth=None, random_state=42)
    model.fit(X, y.values)
    # Score on a holdout (last 20%) for the sidecar.
    cut = int(len(X) * 0.8)
    p = model.predict(X.iloc[cut:])
    from ml.evaluation.metrics import all_metrics
    metrics = all_metrics(y.iloc[cut:].values, p)
    return ModelArtifact(
        name=f"household_{household_id}",
        version="v1",
        feature_columns=FEATURE_COLUMNS,
        metrics=metrics,
        trained_at=now_iso(),
        model=model,
    )


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--csv", type=str, default=str(CSV))
    args = p.parse_args()

    df = pd.read_csv(args.csv, parse_dates=["ts"])
    print(f"Loaded {len(df):,} rows from {args.csv}")

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    summary = []
    for hid in sorted(df["household_id"].unique()):
        art = train_one(df, int(hid))
        path = save_model(art, MODELS_DIR)
        summary.append((art.name, art.metrics["mae"], art.metrics["rmse"]))
        print(f"{art.name}: MAE={art.metrics['mae']:.4f} RMSE={art.metrics['rmse']:.4f} -> {path.name}")

    # Aggregate summary
    avg_mae = sum(s[1] for s in summary) / len(summary)
    avg_rmse = sum(s[2] for s in summary) / len(summary)
    print(f"\nAverage holdout MAE: {avg_mae:.4f} | RMSE: {avg_rmse:.4f}")
    print(f"Models written to: {MODELS_DIR}")


if __name__ == "__main__":
    main()