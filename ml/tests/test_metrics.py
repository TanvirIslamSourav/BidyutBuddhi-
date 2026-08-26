"""Tests for the evaluation metrics."""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.evaluation.metrics import all_metrics, mae, mape, rmse  # noqa: E402


def test_perfect_prediction() -> None:
    y = np.array([1.0, 2.0, 3.0])
    assert mae(y, y) == 0.0
    assert rmse(y, y) == 0.0
    assert mape(y, y) == 0.0


def test_constant_error() -> None:
    y = np.array([1.0, 2.0, 3.0])
    p = y + 0.5
    assert mae(y, p) == 0.5
    assert rmse(y, p) == 0.5


def test_all_metrics_keys() -> None:
    m = all_metrics(np.array([1.0, 2.0]), np.array([1.1, 1.9]))
    assert set(m.keys()) == {"mae", "rmse", "mape_pct"}