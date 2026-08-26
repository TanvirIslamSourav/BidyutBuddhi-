"""Phase 11 — recommendations engine.

Reads `ml/rules/recommendations.yaml`, evaluates each rule against the recent
history of a household, and returns a list of structured `Recommendation`
objects ready for the UI.
"""
from __future__ import annotations

import sys
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import pandas as pd
import yaml

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

from ml.evaluation.metrics import all_metrics  # noqa: E402

RULES_PATH = Path(__file__).resolve().parent / "recommendations.yaml"


@dataclass
class Recommendation:
    id: str
    rule_id: str
    severity: str
    title_bn: str
    title_en: str
    body_bn: str
    body_en: str
    est_savings_kwh: float | None
    generated_at: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "rule_id": self.rule_id,
            "severity": self.severity,
            "title_bn": self.title_bn,
            "title_en": self.title_en,
            "body_bn": self.body_bn,
            "body_en": self.body_en,
            "est_savings_kwh": self.est_savings_kwh,
            "generated_at": self.generated_at,
        }


def _load_rules() -> dict:
    return yaml.safe_load(RULES_PATH.read_text(encoding="utf-8"))


def _summary_features(df: pd.DataFrame) -> dict[str, float]:
    """Compute the simple features that the v1 rule predicates use."""
    df = df.copy()
    df["ts"] = pd.to_datetime(df["ts"])
    df["hour"] = df["ts"].dt.hour
    daily = df.groupby(df["ts"].dt.date)["kwh"].sum()
    avg_kwh = float(daily.mean())
    evening = df[(df["hour"] >= 18) & (df["hour"] < 22)]["kwh"].sum()
    day = df[(df["hour"] >= 8) & (df["hour"] < 18)]["kwh"].sum()
    evening_share = float(evening / max(evening + day, 1e-9))
    return {
        "daily_avg_kwh": avg_kwh,
        "evening_peak_kwh": float(df[(df["hour"] >= 18) & (df["hour"] < 22)]["kwh"].mean()),
        "evening_hours_share": evening_share,
        "daytime_ac_kwh": float(df[(df["hour"] >= 8) & (df["hour"] < 18)]["kwh"].mean()),
        "occupants_home_day": 0.5,  # placeholder; would be derived from separate signal
        "fridge_kwh": float(df[df["hour"].isin(range(0, 24))]["kwh"].mean() * 0.18),
        "lighting_kwh": float(df[df["hour"].isin(range(18, 23))]["kwh"].mean()),
        "tv_kwh": float(df[df["hour"].isin(range(19, 23))]["kwh"].mean() * 0.3),
        "active_hours": 2.0,
        "daily_total_kwh": float(df.groupby(df["ts"].dt.date)["kwh"].sum().iloc[-1]) if len(daily) else avg_kwh,
    }


def _mock_evaluate(when: str, feats: dict[str, float]) -> bool:
    """Evaluate a tiny subset of the rule grammar for v1.

    Supports a small DSL: ``<var> <op> <value> [AND|OR <var> <op> <value>]``
    where op ∈ {>, <, ==}. This is purposely minimal — the real engine would
    use a proper expression parser.
    """
    import re

    tokens = re.findall(r"[\w\.]+|[><]=?|==|AND|OR", when)
    if not tokens:
        return False
    ops = {">", "<", ">=", "<=", "=="}
    pos = 0
    result = None
    joiner = None
    while pos < len(tokens):
        var = tokens[pos]
        op = tokens[pos + 1] if pos + 1 < len(tokens) else None
        val = tokens[pos + 2] if pos + 2 < len(tokens) else None
        if op not in ops:
            return False
        try:
            v = float(val) if "." in str(val) else int(val)
        except (TypeError, ValueError):
            v = 0
        lhs = feats.get(var, 0)
        if op == ">":   expr = lhs > v
        elif op == "<": expr = lhs < v
        elif op == ">=": expr = lhs >= v
        elif op == "<=": expr = lhs <= v
        else:            expr = lhs == v
        if result is None:
            result = expr
        else:
            if joiner == "AND":
                result = result and expr
            elif joiner == "OR":
                result = result or expr
        pos += 3
        if pos < len(tokens) and tokens[pos] in ("AND", "OR"):
            joiner = tokens[pos]
            pos += 1
    return bool(result)


def generate(df: pd.DataFrame, household_id: str, settings: dict | None = None) -> list[Recommendation]:
    feats = _summary_features(df)
    if settings:
        feats["settings.crisis_target_pct"] = settings.get("crisis_target_pct", 10)
        feats["settings.avg_kwh"] = feats["daily_avg_kwh"]
    rules = _load_rules()["rules"]
    out: list[Recommendation] = []
    for rule in rules:
        try:
            fired = _mock_evaluate(rule["when"], feats)
        except Exception:
            fired = False
        if not fired:
            continue
        out.append(
            Recommendation(
                id=f"{household_id}-{rule['id']}",
                rule_id=rule["id"],
                severity=rule["severity"],
                title_bn=rule["title_bn"],
                title_en=rule["title_en"],
                body_bn=rule["body_bn"],
                body_en=rule["body_en"],
                est_savings_kwh=rule.get("est_savings_kwh"),
                generated_at=datetime.now(timezone.utc).isoformat(timespec="seconds"),
            )
        )
    return out


__all__ = ["Recommendation", "generate"]