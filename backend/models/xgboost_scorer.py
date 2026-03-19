"""
SENTINEL-AI — XGBoost Ensemble Risk Scorer (Tier 2 Final)
Combines all upstream model outputs + rule-based signals into unified risk score.
"""

import numpy as np
import pandas as pd
import xgboost as xgb
import joblib
import os
from utils.logger import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "saved", "xgboost_model.pkl")

# Input features: upstream model outputs + rule signals
ENSEMBLE_FEATURES = [
    "if_score",                   # Isolation Forest anomaly score
    "ocsvm_score",                # One-Class SVM score
    "ae_reconstruction_error",    # Autoencoder reconstruction error
    "dbscan_cluster_flag",        # DBSCAN outlier flag (1 = outlier)
    "impossible_travel_flag",
    "clearance_mismatch_flag",
    "bulk_download_flag",
    "off_hours_flag",
    "new_device_flag",
    "resignation_flag",
    "events_deviation",           # Behavioral deviation from baseline
    "data_volume_deviation",
]


def train(
    X: pd.DataFrame,
    y: pd.Series,
    save_path: str = DEFAULT_MODEL_PATH,
) -> xgb.XGBClassifier:
    """
    Train XGBoost on labeled data (from analyst feedback).
    Uses scale_pos_weight for class imbalance handling.
    """
    feature_cols = [c for c in ENSEMBLE_FEATURES if c in X.columns]
    X_train = X[feature_cols].fillna(0)

    # Calculate class weight
    n_normal = (y == 0).sum()
    n_anomaly = (y == 1).sum()
    scale_pos_weight = n_normal / max(n_anomaly, 1)

    model = xgb.XGBClassifier(
        n_estimators=100,
        max_depth=6,
        learning_rate=0.1,
        scale_pos_weight=scale_pos_weight,
        use_label_encoder=False,
        eval_metric="logloss",
        random_state=42,
    )
    model.fit(X_train, y)

    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    joblib.dump(model, save_path)
    logger.info(f"XGBoost trained on {len(X_train)} samples, saved to {save_path}")

    return model


def load(model_path: str = DEFAULT_MODEL_PATH) -> xgb.XGBClassifier:
    """Load a pre-trained XGBoost model."""
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found: {model_path}")
    model = joblib.load(model_path)
    logger.info(f"XGBoost loaded from {model_path}")
    return model


def score(model: xgb.XGBClassifier, X: pd.DataFrame) -> np.ndarray:
    """
    Produce unified risk scores (0.0–1.0) per user.
    Uses predict_proba for continuous scoring.
    """
    feature_cols = [c for c in ENSEMBLE_FEATURES if c in X.columns]
    X_score = X[feature_cols].fillna(0)
    probabilities = model.predict_proba(X_score)[:, 1]
    logger.info(f"XGBoost scored {len(X_score)} samples")
    return probabilities


def get_feature_importance(model: xgb.XGBClassifier) -> dict:
    """Return feature importance weights for explainability."""
    importance = model.get_booster().get_score(importance_type="gain")
    logger.info(f"Feature importance: {importance}")
    return importance


def rule_based_score(features: dict) -> float:
    """
    Bootstrap scoring before enough labeled data exists.
    Weighted sum of rule-based signals and model outputs.
    """
    weights = {
        "if_score": 0.25,
        "ocsvm_score": 0.10,
        "ae_reconstruction_error": 0.20,
        "clearance_mismatch_flag": 0.15,
        "impossible_travel_flag": 0.10,
        "off_hours_flag": 0.05,
        "bulk_download_flag": 0.05,
        "new_device_flag": 0.05,
        "resignation_flag": 0.05,
    }

    score = 0.0
    for feature, weight in weights.items():
        value = features.get(feature, 0)
        score += weight * float(value)

    return min(max(score, 0.0), 1.0)
