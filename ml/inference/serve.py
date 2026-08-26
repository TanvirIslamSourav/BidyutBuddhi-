"""Inference layer for production forecasting.

Exports two artefacts:

* ``save_model`` — pickles a fitted model + feature list to ``models/`` and
  drops a JSON sidecar with metrics and a version string.
* ``load_model``  — reads back the sidecar and model so the Next.js API route
  can call ``model.predict(...)`` without re-importing sklearn/xgboost.

The JSON sidecar is the contract between Python training and TypeScript
serving — keep it stable.
"""
from __future__ import annotations

import json
import pickle
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib  # type: ignore

ROOT = Path(__file__).resolve().parents[2]
MODELS_DIR = ROOT / "models"


@dataclass
class ModelArtifact:
    name: str
    version: str
    feature_columns: list[str]
    metrics: dict[str, float]
    trained_at: str
    model: Any  # fitted sklearn / xgb / lgb compatible estimator


def save_model(artifact: ModelArtifact, directory: Path = MODELS_DIR) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    version = artifact.version
    name = artifact.name
    model_path = directory / f"{name}__{version}.pkl"
    sidecar_path = directory / f"{name}__{version}.json"

    joblib.dump(artifact.model, model_path)
    try:
        rel_path = str(model_path.relative_to(ROOT))
    except ValueError:
        rel_path = str(model_path)
    sidecar_path.write_text(
        json.dumps(
            {
                "name": name,
                "version": version,
                "feature_columns": artifact.feature_columns,
                "metrics": artifact.metrics,
                "trained_at": artifact.trained_at,
                "model_path": rel_path,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    return model_path


def load_model(name: str, version: str, directory: Path = MODELS_DIR) -> tuple[Any, dict[str, Any]]:
    model_path = directory / f"{name}__{version}.pkl"
    sidecar_path = directory / f"{name}__{version}.json"
    if not model_path.exists() or not sidecar_path.exists():
        raise FileNotFoundError(f"Model {name} v{version} not found in {directory}")
    meta = json.loads(sidecar_path.read_text(encoding="utf-8"))
    model = joblib.load(model_path)
    return model, meta


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


__all__ = ["ModelArtifact", "save_model", "load_model", "now_iso"]