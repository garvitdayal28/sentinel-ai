"""
SENTINEL-AI — SHAP Explainer
Computes SHAP values for XGBoost predictions and formats them for the frontend.
"""

import numpy as np
import pandas as pd
from utils.logger import get_logger

logger = get_logger(__name__)


def compute_shap_values(model, X: pd.DataFrame) -> list:
    """
    Compute SHAP values for each prediction using the XGBoost model.
    Returns list of (feature_name, shap_value) pairs sorted by absolute contribution.
    """
    try:
        import shap
        explainer = shap.TreeExplainer(model)
        shap_values = explainer.shap_values(X)

        results = []
        for i in range(len(X)):
            feature_contributions = []
            for j, col in enumerate(X.columns):
                value = float(shap_values[i, j]) if isinstance(shap_values, np.ndarray) else float(shap_values[i][j])
                feature_contributions.append({
                    "feature": col,
                    "shap_value": round(value, 4),
                })
            # Sort by absolute contribution (descending)
            feature_contributions.sort(key=lambda x: abs(x["shap_value"]), reverse=True)
            results.append(feature_contributions)

        logger.info(f"Computed SHAP values for {len(X)} samples")
        return results

    except ImportError:
        logger.warning("SHAP library not installed; returning empty explanations")
        return [[] for _ in range(len(X))]
    except Exception as e:
        logger.error(f"SHAP computation failed: {e}")
        return [[] for _ in range(len(X))]


def format_explanation(shap_pairs: list, top_n: int = 5) -> list:
    """
    Format SHAP values for frontend display.
    Returns top N contributing features with human-readable labels.
    """
    FEATURE_LABELS = {
        "if_score": "Isolation Forest Anomaly Score",
        "ocsvm_score": "SVM Anomaly Score",
        "ae_reconstruction_error": "Behavioral Drift (Autoencoder)",
        "dbscan_cluster_flag": "Peer Group Outlier",
        "impossible_travel_flag": "Impossible Travel Detected",
        "clearance_mismatch_flag": "Clearance Level Mismatch",
        "bulk_download_flag": "Bulk File Download",
        "off_hours_flag": "Off-Hours Access",
        "new_device_flag": "New Device Detected",
        "resignation_flag": "Resignation Notice Active",
        "events_deviation": "Activity Volume Spike",
        "data_volume_deviation": "Data Volume Spike",
    }

    formatted = []
    for pair in shap_pairs[:top_n]:
        label = FEATURE_LABELS.get(pair["feature"], pair["feature"])
        formatted.append({
            "feature": pair["feature"],
            "label": label,
            "contribution": pair["shap_value"],
        })

    return formatted
