"""Preprocessing utilities for the synthetic dataset."""

from __future__ import annotations

import pandas as pd


def load_synthetic(path: str) -> pd.DataFrame:
    df = pd.read_csv(path, parse_dates=["ts"])
    df = df.sort_values(["household_id", "ts"]).reset_index(drop=True)
    return df


def fill_missing(df: pd.DataFrame) -> pd.DataFrame:
    """Linear interpolation within each household's time series."""
    df = df.copy()
    df["kwh"] = (
        df.groupby("household_id")["kwh"]
        .apply(lambda s: s.interpolate(method="linear", limit_direction="both"))
        .reset_index(level=0, drop=True)
    )
    return df


def clip_outliers(df: pd.DataFrame, lower_q: float = 0.001, upper_q: float = 0.999) -> pd.DataFrame:
    df = df.copy()
    lo = df["kwh"].quantile(lower_q)
    hi = df["kwh"].quantile(upper_q)
    df["kwh"] = df["kwh"].clip(lower=lo, upper=hi)
    return df


def add_calendar_features(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    ts = df["ts"]
    df["hour"] = ts.dt.hour
    df["day"] = ts.dt.day
    df["weekday"] = ts.dt.weekday
    df["month"] = ts.dt.month
    df["dayofyear"] = ts.dt.dayofyear
    df["is_weekend"] = (df["weekday"] >= 5).astype(int)
    return df
