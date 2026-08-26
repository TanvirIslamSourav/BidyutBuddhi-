"""Smoke tests for the seasonal naive baseline."""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.models.baseline import SeasonalNaive  # noqa: E402


def test_seasonal_naive_periodic_signal() -> None:
    """A perfectly periodic signal should be predicted exactly after one season."""
    period = 24
    train = np.tile(np.arange(period, dtype=float), 10)
    test = np.tile(np.arange(period, dtype=float), 3)
    model = SeasonalNaive(season=period).fit(train)
    preds = model.predict(test)
    # We can only match test[period:] perfectly (test[0:period] uses initial
    # history window only, so it's the seed).
    assert np.allclose(preds[period:], test[period:])