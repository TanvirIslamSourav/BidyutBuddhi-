"""Random Forest baseline."""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor

from ml.evaluation.metrics import all_metrics


@dataclass
class ForestResult:
    name: str
    metrics: dict[str, float]
    predictions: np.ndarray


def train_random_forest(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    n_estimators: int = 200,
    max_depth: int | None = 16,
    random_state: int = 42,
) -> ForestResult:
    rf = RandomForestRegressor(
        n_estimators=n_estimators,
        max_depth=max_depth,
        n_jobs=-1,
        random_state=random_state,
    )
    rf.fit(X_train, y_train)
    preds = rf.predict(X_test)
    return ForestResult(name="random_forest", metrics=all_metrics(y_test, preds), predictions=preds)


__all__ = ["ForestResult", "train_random_forest"]