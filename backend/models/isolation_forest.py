"""
SENTINEL-AI — Isolation Forest Model (Tier 1)
Train, save, load, and score events using Isolation Forest.
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
import joblib
import os
from utils.logger import get_logger

logger = get_logger(__name__)

# Default model path
DEFAULT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "saved", "isolation_forest.pkl")
DEFAULT_SCALER_PATH = os.path.join(os.path.dirname(__file__), "saved", "standard_scaler.pkl")

# Feature columns used for Isolation Forest
FEATURE_COLS = [
    "hour_of_day",
    "day_of_week",
    "is_off_hours",
    "is_new_device",
    "is_new_ip",
    "data_volume_bytes",
    "time_since_last_event_min",
    "resource_type_encoded",
    "auth_method_encoded",
]


def train(
    X: pd.DataFrame,
    contamination: float = 0.05,
    n_estimators: int = 200,
    save_path: str = DEFAULT_MODEL_PATH,
) -> IsolationForest:
    """Train Isolation Forest on normal baseline event features."""
    feature_cols = [c for c in FEATURE_COLS if c in X.columns]
    X_train = X[feature_cols].fillna(0)

    model = IsolationForest(
        n_estimators=n_estimators,
        contamination=contamination,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train)

    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    joblib.dump(model, save_path)
    logger.info(f"Isolation Forest trained on {len(X_train)} samples, saved to {save_path}")

    return model


def load(model_path: str = DEFAULT_MODEL_PATH) -> IsolationForest:
    """Load a pre-trained Isolation Forest model."""
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found: {model_path}")
    model = joblib.load(model_path)
    logger.info(f"Isolation Forest loaded from {model_path}")
    return model


def score(model: IsolationForest, X: pd.DataFrame) -> np.ndarray:
    """
    Score events using the trained Isolation Forest.
    Returns anomaly scores: negative = more anomalous.
    """
    feature_cols = [c for c in FEATURE_COLS if c in X.columns]
    X_score = X[feature_cols].fillna(0)
    scores = model.decision_function(X_score)
    logger.info(f"Scored {len(X_score)} events with Isolation Forest")
    return scores


def predict(model: IsolationForest, X: pd.DataFrame) -> np.ndarray:
    """
    Predict anomaly labels: 1 = normal, -1 = anomalous.
    """
    feature_cols = [c for c in FEATURE_COLS if c in X.columns]
    X_pred = X[feature_cols].fillna(0)
    predictions = model.predict(X_pred)
    return predictions
