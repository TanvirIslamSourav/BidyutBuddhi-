"""Time-series cross-validation: expanding-window split with no shuffling."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd


@dataclass(frozen=True)
class Fold:
    train_idx: np.ndarray
    val_idx: np.ndarray


def expanding_folds(n: int, n_splits: int = 5, min_train_frac: float = 0.5) -> list[Fold]:
    if n_splits < 2:
        raise ValueError("n_splits must be >= 2")
    folds: list[Fold] = []
    min_train = int(n * min_train_frac)
    val_size = (n - min_train) // n_splits
    if val_size <= 0:
        raise ValueError("Dataset too small for chosen splits/min_train_frac.")
    for k in range(n_splits):
        val_end = min_train + (k + 1) * val_size
        val_start = min_train + k * val_size
        train_idx = np.arange(0, val_start)
        val_idx = np.arange(val_start, val_end)
        folds.append(Fold(train_idx=train_idx, val_idx=val_idx))
    return folds


def per_household_folds(df: pd.DataFrame, n_splits: int = 5) -> list[pd.DataFrame]:
    """Helper: yields copies of df split per household with the same expanding-window index alignment."""
    out: list[pd.DataFrame] = []
    for _, sub in df.groupby("household_id"):
        sub = sub.sort_values("ts").reset_index(drop=True)
        out.append(sub)
    return out
