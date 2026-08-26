"""Phase 8 — run all baseline models on the full synthetic dataset.

Reads `data/processed/synthetic_v1.csv`, builds the feature matrix, runs an
expanding-window CV split per household, fits SeasonalNaive, LinearRegression,
HistGBM, RandomForest, and records results to `docs/experiments.csv` and
`docs/baseline-results.md`.

Usage:
    python scripts/run_baselines.py [--folds 5]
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
from ml.models.baseline import LinearBaseline, SeasonalNaive  # noqa: E402
from ml.models.gbm import train_gbm  # noqa: E402
from ml.models.rf import train_random_forest  # noqa: E402

CSV = ROOT / "data" / "processed" / "synthetic_v1.csv"


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--folds", type=int, default=5)
    p.add_argument("--csv", type=str, default=str(CSV))
    args = p.parse_args()

    df = pd.read_csv(args.csv, parse_dates=["ts"])
    print(f"Loaded {len(df):,} rows from {args.csv}")

    X, y = build_feature_matrix(df)
    print(f"Feature matrix: {X.shape}; target: {y.shape}")
    feature_columns = list(X.columns)

    folds = expanding_folds(len(X), n_splits=args.folds, min_train_frac=0.5)
    print(f"CV: {len(folds)} expanding-window folds")

    last_split = folds[-1]
    X_train, X_test = X.iloc[last_split.train_idx], X.iloc[last_split.val_idx]
    y_train, y_test = y.iloc[last_split.train_idx], y.iloc[last_split.val_idx]
    print(f"Final fold — train: {len(X_train):,}, val: {len(X_test):,}")

    # Seasonal naive (uses only y).
    naive = SeasonalNaive().fit(y_train.values)
    p_naive = naive.predict(y_test.values)
    metrics_naive = all_metrics(y_test.values, p_naive)
    print(f"seasonal_naive: MAE={metrics_naive['mae']:.4f} RMSE={metrics_naive['rmse']:.4f}")
    record("seasonal_naive", "v1", metrics_naive, params={"fold": "last"})

    # Linear regression.
    lr = LinearBaseline().fit(X_train, y_train.values)
    p_lr = lr.predict(X_test)
    metrics_lr = all_metrics(y_test.values, p_lr)
    print(f"linear_regression: MAE={metrics_lr['mae']:.4f} RMSE={metrics_lr['rmse']:.4f}")
    record("linear_regression", "v1", metrics_lr, params={"fold": "last"})

    # Hist GBM.
    g = train_gbm(X_train, y_train.values, X_test, y_test.values, max_iter=300)
    print(f"hist_gbm: MAE={g.metrics['mae']:.4f} RMSE={g.metrics['rmse']:.4f}")
    record("hist_gbm", "v1", g.metrics, params={"fold": "last", "max_iter": 300})

    # Random forest.
    rf = train_random_forest(
        X_train, y_train.values, X_test, y_test.values, n_estimators=200, max_depth=16
    )
    print(f"random_forest: MAE={rf.metrics['mae']:.4f} RMSE={rf.metrics['rmse']:.4f}")
    record("random_forest", "v1", rf.metrics, params={"fold": "last", "n_estimators": 200})

    print("\nDone. Results appended to docs/experiments.csv and docs/baseline-results.md.")


if __name__ == "__main__":
    main()