"""
Generate a synthetic Bangladesh-style household electricity consumption dataset.

The data is NOT real national-grid data. It is plausibly shaped synthetic data
for development, testing, and demo purposes only.

Each row is an hourly reading for one household.

Schema (after preprocessing):
    ts               : hourly timestamp (UTC+6 fixed)
    household_id     : int 1..N_HOUSEHOLDS
    kwh              : float, energy consumed in that hour
    temperature_c    : float, ambient temperature
    humidity         : float 0..1
    appliance_load   : float, weighted appliance usage index 0..1
    n_occupants      : int
    is_holiday       : 0/1
    source           : 'mock'

Usage:
    python -m ml.data.generate_synthetic
"""

from __future__ import annotations

import argparse
import json
import os
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd


# ------------------------------ profiles ------------------------------

# A Bangladesh-typical appliance mix; values are typical rated watts.
# These are used to build the appliance_load index, NOT to compute kWh directly.
APPLIANCE_MIX = {
    "led_bulb":       {"watt": 9,    "per_household": 6, "duty_cycle": 0.45},
    "fan":            {"watt": 60,   "per_household": 4, "duty_cycle": 0.60},
    "fridge":         {"watt": 120,  "per_household": 1, "duty_cycle": 0.55},
    "ac":             {"watt": 1000, "per_household": 1, "duty_cycle": 0.30},
    "tv":             {"watt": 80,   "per_household": 1, "duty_cycle": 0.25},
    "iron":           {"watt": 1000, "per_household": 1, "duty_cycle": 0.05},
    "washing_machine":{"watt": 500,  "per_household": 1, "duty_cycle": 0.05},
    "water_pump":     {"watt": 750,  "per_household": 1, "duty_cycle": 0.10},
    "router":         {"watt": 10,   "per_household": 1, "duty_cycle": 1.00},
}

# Base load (always-on background) ~ 50 W equivalent.
BASE_LOAD_W = 50


@dataclass(frozen=True)
class HouseholdProfile:
    id: int
    name: str
    division: str
    household_type: str  # 'family' | 'shop' | 'school'
    n_occupants: int
    ac_count: int
    base_multiplier: float  # scales mean kWh
    peakiness: float        # amplifies evening peak
    seasonal_amp: float     # amplifies summer effect


HOUSEHOLDS: list[HouseholdProfile] = [
    HouseholdProfile(1, "রাহেলার পরিবার",      "Dhaka",      "family", 5, 1, 1.00, 1.10, 1.00),
    HouseholdProfile(2, "করিম ভাইয়ের দোকান",   "Chattogram", "shop",   3, 0, 0.70, 1.30, 0.60),
    HouseholdProfile(3, "নিউ মডেল স্কুল",       "Sylhet",     "school", 0, 0, 0.90, 0.80, 0.70),
    HouseholdProfile(4, "সোহেলের টেইলার্স",     "Rajshahi",   "shop",   2, 0, 0.55, 1.40, 0.55),
    HouseholdProfile(5, "মাহমুদার বাসা",         "Khulna",     "family", 4, 2, 1.25, 1.00, 1.20),
]


# ------------------------------ core ------------------------------

def hourly_profile(hour: int, weekday: int, profile: HouseholdProfile) -> float:
    """Return a multiplier in [0,1] indicating relative activity at given hour."""
    h = float(hour)
    base = 0.35 + 0.20 * np.sin((h - 6) / 24.0 * 2 * np.pi)  # soft daily arc
    # morning peak (cooking, school prep)
    morning = 0.40 * np.exp(-((h - 7.5) ** 2) / 3.0)
    # evening peak (AC, lighting, TV) - amplifiable
    evening = profile.peakiness * 0.55 * np.exp(-((h - 21.0) ** 2) / 4.5)
    # weekend shift
    if weekday >= 5:
        morning *= 0.7
        evening *= 1.15
    # school daytime bump
    if profile.household_type == "school" and weekday < 5 and 8 <= hour <= 15:
        base += 0.25
    return float(np.clip(base + morning + evening, 0.05, 1.5))


def temperature_for(ts: pd.Timestamp) -> float:
    """BD-style daily temperature curve with mild seasonal swing."""
    doy = ts.dayofyear
    hour = ts.hour
    seasonal = 6.0 * np.sin((doy - 105) / 365.0 * 2 * np.pi)  # peak ~mid-April
    diurnal = 4.0 * np.sin((hour - 14) / 24.0 * 2 * np.pi)     # hottest mid-afternoon
    base = 26.0 + seasonal + diurnal
    return float(base + np.random.normal(0, 0.8))


def humidity_for(ts: pd.Timestamp, temp: float) -> float:
    base = 0.75 - 0.01 * (temp - 26)
    return float(np.clip(base + np.random.normal(0, 0.04), 0.30, 0.98))


def appliance_index(ts: pd.Timestamp, profile: HouseholdProfile, temp: float) -> float:
    """Weighted appliance usage index driven by hour, weekday, and temperature."""
    hour = ts.hour
    weekday = ts.weekday()
    activity = hourly_profile(hour, weekday, profile)
    # AC demand rises sharply above 30 C
    cooling = max(0.0, (temp - 28.0) / 8.0)
    if profile.ac_count == 0:
        cooling *= 0.1  # fans only
    fan_factor = 0.4 + 0.8 * cooling
    appliance_load = (
        0.20 * activity
        + 0.45 * cooling * profile.ac_count
        + 0.20 * fan_factor
        + 0.15 * (1.0 if 18 <= hour <= 23 else 0.4)
    )
    return float(np.clip(appliance_load, 0.05, 1.6))


def synth_household(profile: HouseholdProfile, n_days: int, start: pd.Timestamp, rng: np.random.Generator) -> pd.DataFrame:
    rows = []
    n = n_days * 24
    # baseline daily kWh range per household type
    base_daily = {
        "family": 8.0,
        "shop": 6.0,
        "school": 7.0,
    }[profile.household_type] * profile.base_multiplier

    for i in range(n):
        ts = start + pd.Timedelta(hours=i)
        temp = temperature_for(ts)
        hum = humidity_for(ts, temp)
        app = appliance_index(ts, profile, temp)
        activity = hourly_profile(ts.hour, ts.weekday(), profile)

        # Combine: base load + activity + AC + seasonal
        seasonal_factor = 1.0 + profile.seasonal_amp * 0.20 * np.sin((ts.dayofyear - 105) / 365.0 * 2 * np.pi)
        per_hour_kwh = (
            (BASE_LOAD_W / 1000.0)
            + (base_daily / 24.0) * activity * 1.6
            + (profile.ac_count * 0.9) * max(0.0, (temp - 26.0) / 10.0) * (0.7 if 12 <= ts.hour <= 23 else 0.2)
        ) * seasonal_factor

        # 2% noise + occasional spike
        noise = float(rng.normal(1.0, 0.04))
        spike = 1.0
        if rng.random() < 0.005:
            spike = float(1.0 + rng.uniform(0.4, 1.2))
        kwh = max(0.02, per_hour_kwh * noise * spike)

        rows.append({
            "ts": ts,
            "household_id": profile.id,
            "kwh": round(kwh, 4),
            "temperature_c": round(temp, 2),
            "humidity": round(hum, 3),
            "appliance_load": round(app, 3),
            "n_occupants": profile.n_occupants,
            "is_holiday": int(ts.weekday() >= 5),
            "source": "mock",
        })
    return pd.DataFrame(rows)


def generate(n_days: int = 365, n_households: int = len(HOUSEHOLDS), seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    start = pd.Timestamp("2025-08-01 00:00:00")
    frames = [synth_household(h, n_days=n_days, start=start, rng=rng) for h in HOUSEHOLDS[:n_households]]
    df = pd.concat(frames, ignore_index=True)
    df = df.sort_values(["household_id", "ts"]).reset_index(drop=True)
    return df


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate synthetic BD-style household energy data.")
    parser.add_argument("--days", type=int, default=365)
    parser.add_argument("--households", type=int, default=len(HOUSEHOLDS))
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=str, default=str(Path(__file__).resolve().parents[2] / "data" / "processed" / "synthetic_v1.csv"))
    parser.add_argument("--meta", type=str, default=str(Path(__file__).resolve().parents[2] / "data" / "processed" / "synthetic_v1.meta.json"))
    args = parser.parse_args()

    df = generate(n_days=args.days, n_households=args.households, seed=args.seed)
    out_path = Path(args.out)
    meta_path = Path(args.meta)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    meta_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(out_path, index=False)

    meta = {
        "rows": int(len(df)),
        "households": int(df["household_id"].nunique()),
        "start": str(df["ts"].min()),
        "end": str(df["ts"].max()),
        "kwh_mean": float(df["kwh"].mean()),
        "kwh_std": float(df["kwh"].std()),
        "missing_kwh": int(df["kwh"].isna().sum()),
        "seed": args.seed,
        "note": "Synthetic BD-style demo data. Not real grid data.",
    }
    meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Wrote {len(df):,} rows to {out_path}")
    print(f"Meta: {meta}")


if __name__ == "__main__":
    main()
