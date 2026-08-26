"""Feature engineering for hourly forecasting. Strictly leakage-free."""

from __future__ import annotations

import pandas as pd


def add_lag_roll_features(df: pd.DataFrame, target: str = "kwh") -> pd.DataFrame:
    df = df.copy()
    df = df.sort_values(["household_id", "ts"]).reset_index(drop=True)
    g = df.groupby("household_id")[target]

    df[f"{target}_lag_1h"] = g.shift(1)
    df[f"{target}_lag_24h"] = g.shift(24)
    df[f"{target}_lag_168h"] = g.shift(168)

    df[f"{target}_roll_6h"] = g.shift(1).rolling(6).mean()
    df[f"{target}_roll_24h"] = g.shift(1).rolling(24).mean()

    df[f"{target}_roll_24h_std"] = g.shift(1).rolling(24).std()

    return df


def add_calendar_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    ts = pd.to_datetime(df["ts"])
    df["hour"] = ts.dt.hour
    df["day"] = ts.dt.day
    df["weekday"] = ts.dt.weekday
    df["month"] = ts.dt.month
    df["dayofyear"] = ts.dt.dayofyear
    df["is_weekend"] = (df["weekday"] >= 5).astype(int)
    return df


FEATURE_COLUMNS = [
    "hour",
    "day",
    "weekday",
    "month",
    "dayofyear",
    "is_weekend",
    "is_holiday",
    "n_occupants",
    "temperature_c",
    "humidity",
    "appliance_load",
    "kwh_lag_1h",
    "kwh_lag_24h",
    "kwh_lag_168h",
    "kwh_roll_6h",
    "kwh_roll_24h",
    "kwh_roll_24h_std",
]


def build_feature_matrix(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """Build the leakage-free feature matrix and target vector.

    Adds calendar features (if absent) and lag/rolling features, then drops
    rows with NaN from the lag windows.
    """
    df = add_calendar_features(df)
    df = add_lag_roll_features(df, target="kwh")
    df = df.dropna(subset=FEATURE_COLUMNS + ["kwh"]).reset_index(drop=True)
    X = df[FEATURE_COLUMNS].copy()
    y = df["kwh"].copy()
    return X, y


__all__ = [
    "FEATURE_COLUMNS",
    "add_calendar_features",
    "add_lag_roll_features",
    "build_feature_matrix",
]
