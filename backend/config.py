"""Configuration module for ResilientEdge AI backend."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def get_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://localhost:5173")
    origins = [o.strip() for o in raw.split(",") if o.strip()]
    return origins or ["*"]


DATABASE_PATH: str = os.getenv("DATABASE_PATH", str(BASE_DIR / "resilient_edge.db"))
SIMULATION_SEED: int = int(os.getenv("SIMULATION_SEED", "42"))

# Soft-objective scoring weights
SCORING_WEIGHTS: dict[str, float] = {
    "medical": float(os.getenv("WEIGHT_MEDICAL", "0.35")),
    "water": float(os.getenv("WEIGHT_WATER", "0.25")),
    "power": float(os.getenv("WEIGHT_POWER", "0.20")),
    "equity": float(os.getenv("WEIGHT_EQUITY", "0.12")),
    "feasibility": float(os.getenv("WEIGHT_FEASIBILITY", "0.08")),
}
