"""Phase 9 — model experiments and tuning.

Sweeps small variations of HistGBM and the per-household forecasting setup,
records each result to the experiment tracker.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from ml.evaluation.cv import expanding_folds  # noqa: E402
from ml.evaluation.metrics import all_metrics  # noqa: E402
from ml.experiments.track import record  # noqa: E402
from ml.features.build import build_feature_matrix  # noqa: E402
from ml.models.gbm import train_gbm  # noqa: E402
from ml.models.rf import train_random_forest  # noqa: E402

CSV = ROOT / "data" / "processed" / "synthetic_v1.csv"


def eval_per_household(df: pd.DataFrame, model_factory) -> dict:
    """Train one model per household on its own timeline and aggregate MAE."""
    metrics_all = []
    for hid, sub in df.groupby("household_id"):
        sub = sub.sort_values("ts").reset_index(drop=True)
        if len(sub) < 24 * 30:
            continue
        X, y = build_feature_matrix(sub)
        fold = expanding_folds(len(X), n_splits=3, min_train_frac=0.6)[-1]
        X_train, X_test = X.iloc[fold.train_idx], X.iloc[fold.val_idx]
        y_train, y_test = y.iloc[fold.train_idx], y.iloc[fold.val_idx]
        r = model_factory().fit(X_train, y_train.values).predict(X_test)
        m = all_metrics(y_test.values, r)
        m["household_id"] = int(hid)
        metrics_all.append(m)
    return {
        "mean_mae": float(np.mean([m["mae"] for m in metrics_all])),
        "mean_rmse": float(np.mean([m["rmse"] for m in metrics_all])),
        "per_household": metrics_all,
    }


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--csv", type=str, default=str(CSV))
    args = p.parse_args()

    df = pd.read_csv(args.csv, parse_dates=["ts"])
    print(f"Loaded {len(df):,} rows")

    X, y = build_feature_matrix(df)
    folds = expanding_folds(len(X), n_splits=5, min_train_frac=0.5)
    train_idx, val_idx = folds[-1].train_idx, folds[-1].val_idx
    X_train, X_test = X.iloc[train_idx], X.iloc[val_idx]
    y_train, y_test = y.iloc[train_idx], y.iloc[val_idx]
    print(f"Train: {len(X_train):,} | Val: {len(X_test):,}")

    # HistGBM variants
    for max_iter, depth in [(200, 6), (400, 8), (600, 8), (400, None)]:
        r = train_gbm(X_train, y_train.values, X_test, y_test.values, max_iter=max_iter, max_depth=depth)
        params = {"max_iter": max_iter, "max_depth": depth}
        print(f"gbm {params}: MAE={r.metrics['mae']:.4f} RMSE={r.metrics['rmse']:.4f}")
        record("hist_gbm", f"v1.{max_iter}.d{depth}", r.metrics, params=params)

    # RandomForest variants — single baseline, kept fast
    r = train_random_forest(X_train, y_train.values, X_test, y_test.values, n_estimators=120, max_depth=12)
    print(f"rf {{'n_estimators': 120, 'max_depth': 12}}: MAE={r.metrics['mae']:.4f} RMSE={r.metrics['rmse']:.4f}")
    record("random_forest", "v1.120.d12", r.metrics, params={"n_estimators": 120, "max_depth": 12})

    # Per-household evaluation with the best GBM config
    from sklearn.ensemble import HistGradientBoostingRegressor

    class _GBMFactory:
        def fit(self, X, y):
            self.model = HistGradientBoostingRegressor(max_iter=400, max_depth=8, random_state=42).fit(X, y)
            return self

        def predict(self, X):
            return self.model.predict(X)

    print("\nPer-household (best GBM)...")
    per_h = eval_per_household(df, _GBMFactory)
    print(f"  mean MAE: {per_h['mean_mae']:.4f}  mean RMSE: {per_h['mean_rmse']:.4f}")
    for m in per_h["per_household"]:
        print(f"  household {m['household_id']}: MAE={m['mae']:.4f} RMSE={m['rmse']:.4f}")
    record("hist_gbm_per_household", "v1.cv3", {"mae": per_h["mean_mae"], "rmse": per_h["mean_rmse"], "mape_pct": float("nan")},
           params={"max_iter": 400, "max_depth": 8, "splits": 3})

    print("\nDone. See docs/experiments.csv for the full table.")


if __name__ == "__main__":
    main()