"""
SENTINEL-AI — DBSCAN Peer Group Clustering (Tier 2)
Clusters users by behavioral features; outliers (label=-1) are risk signals.
"""

import numpy as np
import pandas as pd
from sklearn.cluster import DBSCAN
import joblib
import os
from utils.logger import get_logger

logger = get_logger(__name__)

DEFAULT_MODEL_PATH = os.path.join(os.path.dirname(__file__), "saved", "dbscan_model.pkl")

# Features used for peer clustering
CLUSTER_FEATURES = [
    "avg_daily_events",
    "avg_daily_data_volume",
    "avg_login_hour",
    "avg_unique_resources",
]


def train(
    user_features: pd.DataFrame,
    eps: float = 0.5,
    min_samples: int = 3,
    save_path: str = DEFAULT_MODEL_PATH,
) -> dict:
    """
    Run DBSCAN clustering on user-level aggregate features.
    Returns cluster labels: -1 = outlier (no peer group).
    """
    feature_cols = [c for c in CLUSTER_FEATURES if c in user_features.columns]
    X = user_features[feature_cols].fillna(0).values

    model = DBSCAN(eps=eps, min_samples=min_samples)
    labels = model.fit_predict(X)

    user_features = user_features.copy()
    user_features["cluster_id"] = labels

    n_clusters = len(set(labels)) - (1 if -1 in labels else 0)
    n_outliers = (labels == -1).sum()

    os.makedirs(os.path.dirname(save_path), exist_ok=True)
    joblib.dump(model, save_path)

    logger.info(f"DBSCAN: {n_clusters} clusters found, {n_outliers} outliers")
    return {
        "model": model,
        "labels": labels,
        "user_features": user_features,
    }


def load(model_path: str = DEFAULT_MODEL_PATH) -> DBSCAN:
    """Load a saved DBSCAN model."""
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model file not found: {model_path}")
    model = joblib.load(model_path)
    logger.info(f"DBSCAN model loaded from {model_path}")
    return model


def get_outlier_users(user_features: pd.DataFrame) -> list:
    """Return list of user_ids flagged as outliers (cluster_id = -1)."""
    if "cluster_id" not in user_features.columns:
        return []
    outliers = user_features[user_features["cluster_id"] == -1]["user_id"].tolist()
    logger.info(f"Found {len(outliers)} outlier users")
    return outliers
