"""Baseline forecasting models.

Two baselines provide the floor (and a useful sanity check):

1. ``SeasonalNaive`` — predict y(t) = y(t - 168h). One-week-ago is a strong
   anchor for residential hourly load because weekday patterns dominate.
2. ``LinearRegression`` — ordinary least squares on the leakage-free feature
   matrix defined in ``ml.features.build.FEATURE_COLUMNS``.

Both implement the same ``fit / predict`` interface so they can be swapped
into the experiment runner.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Any

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression

from ml.evaluation.metrics import all_metrics


SEASONAL_PERIOD_HOURS = 168  # one week


@dataclass
class BaselineResult:
    name: str
    metrics: dict[str, float]
    predictions: np.ndarray


class SeasonalNaive:
    """Predict y(t) = y(t - 168h)."""

    name = "seasonal_naive"

    def __init__(self, season: int = SEASONAL_PERIOD_HOURS) -> None:
        self.season = season
        self._history: np.ndarray | None = None

    def fit(self, y_train: np.ndarray) -> "SeasonalNaive":
        self._history = np.asarray(y_train, dtype=float).copy()
        return self

    def predict(self, y_test: np.ndarray) -> np.ndarray:
        if self._history is None or len(self._history) < self.season:
            # Not enough history: fall back to last value (constant forecast)
            base = float(self._history[-1]) if self._history is not None and len(self._history) else 0.0
            return np.full(len(y_test), base, dtype=float)
        # Walk forward: predictions append into the rolling window.
        window = self._history.copy()
        preds: list[float] = []
        for _ in range(len(y_test)):
            preds.append(window[-self.season])
            window = np.append(window, window[-self.season])
        return np.asarray(preds, dtype=float)


class LinearBaseline:
    """OLS regression on the engineered feature matrix."""

    name = "linear_regression"

    def __init__(self) -> None:
        self.model: LinearRegression | None = None

    def fit(self, X_train: pd.DataFrame, y_train: np.ndarray) -> "LinearBaseline":
        self.model = LinearRegression()
        self.model.fit(X_train, y_train)
        return self

    def predict(self, X_test: pd.DataFrame) -> np.ndarray:
        if self.model is None:
            raise RuntimeError("LinearBaseline not fitted")
        return self.model.predict(X_test)


def run_baselines(
    X_train: pd.DataFrame,
    y_train: np.ndarray,
    X_test: pd.DataFrame,
    y_test: np.ndarray,
) -> list[BaselineResult]:
    """Fit both baselines on (X_train, y_train) and evaluate on (X_test, y_test)."""
    results: list[BaselineResult] = []

    naive = SeasonalNaive().fit(y_train)
    p = naive.predict(y_test)
    results.append(
        BaselineResult(name=naive.name, metrics=all_metrics(y_test, p), predictions=p)
    )

    lr = LinearBaseline().fit(X_train, y_train)
    p = lr.predict(X_test)
    results.append(
        BaselineResult(name=lr.name, metrics=all_metrics(y_test, p), predictions=p)
    )
    return results


__all__ = [
    "BaselineResult",
    "LinearBaseline",
    "SeasonalNaive",
    "SEASONAL_PERIOD_HOURS",
    "run_baselines",
]