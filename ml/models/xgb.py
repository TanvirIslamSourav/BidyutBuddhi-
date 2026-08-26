"""XGBoost forecaster.

The import is wrapped in try/except so the rest of the ML pipeline still runs
even if xgboost is not installed in a particular environment.
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from ml.evaluation.metrics import all_metrics


@dataclass
class XgbResult:
    name: str
    metrics: dict[str, float]
    predictions: np.ndarray


def train_xgboost(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    n_estimators: int = 400,
    max_depth: int = 6,
    learning_rate: float = 0.05,
    random_state: int = 42,
) -> XgbResult:
    try:
        import xgboost as xgb  # type: ignore
    except ImportError as e:  # pragma: no cover - import guard
        raise ImportError("xgboost is required for train_xgboost; install via `pip install xgboost`") from e

    model = xgb.XGBRegressor(
        n_estimators=n_estimators,
        max_depth=max_depth,
        learning_rate=learning_rate,
        subsample=0.8,
        colsample_bytree=0.8,
        tree_method="hist",
        random_state=random_state,
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    return XgbResult(name="xgboost", metrics=all_metrics(y_test, preds), predictions=preds)


__all__ = ["XgbResult", "train_xgboost"]