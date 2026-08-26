"""Smoke tests for the feature builder.

Run with: ``python -m pytest ml/tests``
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.features.build import FEATURE_COLUMNS, build_feature_matrix  # noqa: E402


def _toy_df() -> pd.DataFrame:
    """A small deterministic frame with the columns the builder expects."""
    n = 200
    ts = pd.date_range("2026-01-01", periods=n, freq="h")
    return pd.DataFrame(
        {
            "ts": ts,
            "household_id": ["h1"] * n,
            "kwh": np.sin(np.arange(n) / 6) + 1.0,
            "temperature_c": 25 + 5 * np.sin(np.arange(n) / 24),
            "humidity": 60 + 10 * np.cos(np.arange(n) / 24),
            "appliance_load": 0.5 + 0.2 * np.sin(np.arange(n) / 3),
            "n_occupants": 4,
            "is_holiday": 0,
            "source": "mock",
        }
    )


def test_build_feature_matrix_shape_and_columns() -> None:
    df = _toy_df()
    X, y = build_feature_matrix(df)
    assert isinstance(X, pd.DataFrame)
    assert list(X.columns) == FEATURE_COLUMNS
    # Lag-168 means the first 168 rows are dropped.
    assert len(X) == len(df) - 168


def test_feature_columns_contains_calendar_and_lag() -> None:
    assert "hour" in FEATURE_COLUMNS
    assert "weekday" in FEATURE_COLUMNS
    assert "kwh_lag_1h" in FEATURE_COLUMNS
    assert "kwh_lag_24h" in FEATURE_COLUMNS
    assert "kwh_lag_168h" in FEATURE_COLUMNS
    assert "kwh_roll_6h" in FEATURE_COLUMNS
    assert "kwh_roll_24h" in FEATURE_COLUMNS


def test_no_future_leakage() -> None:
    """lag_1h at row t must equal kwh at row t-1."""
    df = _toy_df()
    X, y = build_feature_matrix(df)
    # After dropna the first row corresponds to original index 168.
    # Its lag_1h is therefore kwh at original index 167.
    expected_first_lag = df["kwh"].iloc[167]
    assert np.isclose(X["kwh_lag_1h"].iloc[0], expected_first_lag)
    # lag_24h at row 0 == kwh at index 168 - 24 = 144
    assert np.isclose(X["kwh_lag_24h"].iloc[0], df["kwh"].iloc[144])