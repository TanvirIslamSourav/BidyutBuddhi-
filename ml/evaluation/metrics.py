"""Evaluation metrics for regression forecasting."""

from __future__ import annotations

import numpy as np


def mae(y_true, y_pred) -> float:
    return float(np.mean(np.abs(np.asarray(y_true) - np.asarray(y_pred))))


def rmse(y_true, y_pred) -> float:
    e = np.asarray(y_true) - np.asarray(y_pred)
    return float(np.sqrt(np.mean(e ** 2)))


def mape(y_true, y_pred, eps: float = 1e-3) -> float:
    yt = np.asarray(y_true)
    yp = np.asarray(y_pred)
    return float(np.mean(np.abs((yt - yp) / np.maximum(yt, eps))) * 100.0)


def all_metrics(y_true, y_pred) -> dict:
    return {"mae": mae(y_true, y_pred), "rmse": rmse(y_true, y_pred), "mape_pct": mape(y_true, y_pred)}
