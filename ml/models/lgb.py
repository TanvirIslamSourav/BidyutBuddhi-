"""LightGBM forecaster."""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from ml.evaluation.metrics import all_metrics


@dataclass
class LgbResult:
    name: str
    metrics: dict[str, float]
    predictions: np.ndarray


def train_lightgbm(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
    n_estimators: int = 500,
    num_leaves: int = 31,
    learning_rate: float = 0.05,
    random_state: int = 42,
) -> LgbResult:
    try:
        import lightgbm as lgb  # type: ignore
    except ImportError as e:  # pragma: no cover
        raise ImportError("lightgbm is required for train_lightgbm; install via `pip install lightgbm`") from e

    model = lgb.LGBMRegressor(
        n_estimators=n_estimators,
        num_leaves=num_leaves,
        learning_rate=learning_rate,
        subsample=0.8,
        colsample_bytree=0.8,
        random_state=random_state,
        verbose=-1,
    )
    model.fit(X_train, y_train)
    preds = model.predict(X_test)
    return LgbResult(name="lightgbm", metrics=all_metrics(y_test, preds), predictions=preds)


__all__ = ["LgbResult", "train_lightgbm"]