"""Gradient Boosting (sklearn HistGradientBoosting) forecaster.

This is a strong middle-ground model: similar quality to LightGBM/XGBoost for
small tabular regression tasks but no extra dependency required.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor

from ml.evaluation.metrics import all_metrics


@dataclass
class GbmResult:
    name: str
    metrics: dict[str, float]
    predictions: np.ndarray


def train_gbm(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    max_iter: int = 400,
    learning_rate: float = 0.05,
    max_depth: int | None = 8,
    random_state: int = 42,
) -> GbmResult:
    model = HistGradientBoostingRegressor(
        max_iter=max_iter,
        learning_rate=learning_rate,
        max_depth=max_depth,
        random_state=random_state,
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    return GbmResult(name="hist_gbm", metrics=all_metrics(y_test, preds), predictions=preds)


__all__ = ["GbmResult", "train_gbm"]