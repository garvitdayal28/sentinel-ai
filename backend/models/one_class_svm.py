"""
SENTINEL-AI — One-Class SVM Model (Tier 1 Supplementary)
Runs in parallel with Isolation Forest for ensemble confidence.
"""

import numpy as np
import pandas as pd
from sklearn.svm import OneClassSVM
import joblib
import os
from utils.logger import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "saved", "one_class_svm.pkl")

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
    nu: float = 0.05,
    kernel: str = "rbf",
    gamma: str = "scale",
    save_path: str = DEFAULT_MODEL_PATH,
) -> OneClassSVM:
    """Train One-Class SVM on normal baseline event features."""
    feature_cols = [c for c in FEATURE_COLS if c in X.columns]
    X_train = X[feature_cols].fillna(0)

    model = OneClassSVM(kernel=kernel, nu=nu, gamma=gamma)
    model.fit(X_train)

    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    joblib.dump(model, save_path)
    logger.info(f"One-Class SVM trained on {len(X_train)} samples, saved to {save_path}")

    return model


def load(model_path: str = DEFAULT_MODEL_PATH) -> OneClassSVM:
    """Load a pre-trained One-Class SVM model."""
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found: {model_path}")
    model = joblib.load(model_path)
    logger.info(f"One-Class SVM loaded from {model_path}")
    return model


def score(model: OneClassSVM, X: pd.DataFrame) -> np.ndarray:
    """Score events: negative = more anomalous."""
    feature_cols = [c for c in FEATURE_COLS if c in X.columns]
    X_score = X[feature_cols].fillna(0)
    scores = model.decision_function(X_score)
    logger.info(f"Scored {len(X_score)} events with One-Class SVM")
    return scores


def predict(model: OneClassSVM, X: pd.DataFrame) -> np.ndarray:
    """Predict: +1 = normal, -1 = anomalous."""
    feature_cols = [c for c in FEATURE_COLS if c in X.columns]
    X_pred = X[feature_cols].fillna(0)
    return model.predict(X_pred)
