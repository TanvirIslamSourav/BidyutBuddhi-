"""Tests for the CV splits."""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.evaluation.cv import expanding_folds, per_household_folds  # noqa: E402


def test_expanding_folds_count_and_order() -> None:
    n = 1000
    folds = expanding_folds(n, n_splits=5, min_train_frac=0.4)
    assert len(folds) == 5
    # Each successive fold must have a larger train set.
    train_sizes = [len(f.train_idx) for f in folds]
    assert train_sizes == sorted(train_sizes)
    # Test windows must be non-overlapping and chronological.
    test_starts = [f.val_idx[0] for f in folds]
    assert test_starts == sorted(test_starts)
    # Test windows must end with the last index.
    assert folds[-1].val_idx[-1] == n - 1


def test_per_household_folds_group_integrity() -> None:
    n = 600
    df = pd.DataFrame(
        {
            "household_id": ["a"] * 300 + ["b"] * 300,
            "ts": pd.date_range("2026-01-01", periods=n, freq="h"),
            "kwh": np.random.RandomState(0).rand(n),
        }
    )
    subs = per_household_folds(df, n_splits=3)
    assert len(subs) == 2
    for sub in subs:
        assert sub["household_id"].nunique() == 1
        # Sorted by ts
        assert sub["ts"].is_monotonic_increasing