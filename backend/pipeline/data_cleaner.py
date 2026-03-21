"""
INDRA â€” Data Cleaner
All 7 cleaning steps: dedup, missing value handling, timestamp validation,
categorical encoding, feature scaling, class imbalance, outlier capping.
"""

import pandas as pd
import numpy as np
from sklearn.preprocessing import StandardScaler, MinMaxScaler
import joblib
import os
import logging

from utils.constants import (
    EVENT_TYPE_ENCODING,
    RESOURCE_TYPE_ENCODING,
    AUTH_METHOD_ENCODING,
)
from utils.logger import get_logger

logger = get_logger(__name__)


# â”€â”€â”€ Step 1: Duplicate Removal â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def remove_duplicates(df: pd.DataFrame, subset: list = None) -> pd.DataFrame:
    """Remove duplicate events based on key columns."""
    if subset is None:
        subset = ["user_id", "timestamp", "resource_id", "event_type"]
    # Only use columns that exist in the dataframe
    subset = [col for col in subset if col in df.columns]
    before = len(df)
    df = df.drop_duplicates(subset=subset, keep="first")
    logger.info(f"Step 1 â€” Removed {before - len(df)} duplicate rows")
    return df


# â”€â”€â”€ Step 2: Missing Value Handling â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def handle_missing_values(df: pd.DataFrame) -> pd.DataFrame:
    """Apply field-specific imputation strategies."""
    if "geolocation" in df.columns:
        df["geolocation"] = df.groupby("user_id")["geolocation"].fillna(method="ffill")
        df["geolocation"] = df["geolocation"].fillna("Delhi")  # Default org city

    if "data_volume_bytes" in df.columns:
        df["data_volume_bytes"] = df["data_volume_bytes"].fillna(
            df.groupby("user_id")["data_volume_bytes"].transform("median")
        )

    if "device_id" in df.columns:
        df["device_id"] = df["device_id"].fillna("UNKNOWN_DEVICE")

    if "auth_method" in df.columns:
        df["auth_method"] = df["auth_method"].fillna("password")

    if "badge_result" in df.columns:
        df["badge_result"] = df["badge_result"].fillna("NO_RECORD")

    if "biometric_result" in df.columns:
        df["biometric_result"] = df["biometric_result"].fillna("NO_RECORD")

    logger.info("Step 2 â€” Missing values handled")
    return df


# â”€â”€â”€ Step 3: Timestamp Validation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def validate_timestamps(df: pd.DataFrame) -> pd.DataFrame:
    """Parse, validate, and normalize timestamps to UTC."""
    if "timestamp" not in df.columns:
        return df

    df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")
    null_ts = df["timestamp"].isna().sum()
    if null_ts > 0:
        logger.warning(f"Step 3 — Dropping {null_ts} rows with unparseable timestamps")
        df = df.dropna(subset=["timestamp"])

    # Strip timezone info to avoid tz-aware vs tz-naive comparison errors
    if df["timestamp"].dt.tz is not None:
        df["timestamp"] = df["timestamp"].dt.tz_localize(None)

    # Drop events > 90 days old (use tz-naive now() to match data)
    cutoff = pd.Timestamp.now() - pd.Timedelta(days=90)
    df = df[df["timestamp"] >= cutoff]

    logger.info("Step 3 — Timestamps validated and normalized to UTC")
    return df


# ——— Step 4: Categorical Encoding ————————————————————————————————————————

def encode_categoricals(df: pd.DataFrame) -> pd.DataFrame:
    """Apply fixed label encoding to categorical fields."""
    if "event_type" in df.columns:
        df["event_type_encoded"] = df["event_type"].map(EVENT_TYPE_ENCODING).fillna(-1).astype(int)

    if "resource_type" in df.columns:
        df["resource_type_encoded"] = df["resource_type"].map(RESOURCE_TYPE_ENCODING).fillna(-1).astype(int)

    if "auth_method" in df.columns:
        df["auth_method_encoded"] = df["auth_method"].map(AUTH_METHOD_ENCODING).fillna(0).astype(int)

    logger.info("Step 4 â€” Categorical fields encoded")
    return df


# â”€â”€â”€ Step 5: Feature Scaling â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def scale_features(
    df: pd.DataFrame,
    continuous_cols: list,
    scaler_type: str = "standard",
    fit: bool = True,
    save_path: str = None,
) -> pd.DataFrame:
    """Apply StandardScaler or MinMaxScaler to continuous features."""
    if scaler_type == "standard":
        scaler = StandardScaler()
    else:
        scaler = MinMaxScaler()

    existing_cols = [c for c in continuous_cols if c in df.columns]
    if not existing_cols:
        return df

    if fit:
        df[existing_cols] = scaler.fit_transform(df[existing_cols])
        if save_path:
            os.makedirs(os.path.dirname(save_path), exist_ok=True)
            joblib.dump(scaler, save_path)
            logger.info(f"Step 5 â€” Scaler saved to {save_path}")
    else:
        if save_path and os.path.exists(save_path):
            scaler = joblib.load(save_path)
        df[existing_cols] = scaler.transform(df[existing_cols])

    logger.info(f"Step 5 â€” {scaler_type} scaling applied to {len(existing_cols)} columns")
    return df


# â”€â”€â”€ Step 6: Class Imbalance (XGBoost Training Only) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def apply_smote(X: pd.DataFrame, y: pd.Series):
    """Apply SMOTE oversampling for XGBoost training."""
    try:
        from imblearn.over_sampling import SMOTE
        smote = SMOTE(random_state=42)
        X_resampled, y_resampled = smote.fit_resample(X, y)
        logger.info(f"Step 6 â€” SMOTE applied: {len(X)} â†’ {len(X_resampled)} samples")
        return X_resampled, y_resampled
    except ImportError:
        logger.warning("imbalanced-learn not installed; skipping SMOTE")
        return X, y


# â”€â”€â”€ Step 7: Outlier Capping (Winsorization) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def cap_outliers(df: pd.DataFrame) -> pd.DataFrame:
    """Cap extreme values to prevent baseline poisoning."""
    if "data_volume_bytes" in df.columns:
        cap = df["data_volume_bytes"].quantile(0.99)
        df["data_volume_bytes"] = df["data_volume_bytes"].clip(upper=cap)

    if "session_duration_minutes" in df.columns:
        df["session_duration_minutes"] = df["session_duration_minutes"].clip(upper=960)  # 16 hours

    if "failed_auth_attempts" in df.columns:
        df["failed_auth_attempts"] = df["failed_auth_attempts"].clip(upper=100)

    logger.info("Step 7 â€” Outliers capped (Winsorization)")
    return df


# â”€â”€â”€ Full Cleaning Pipeline â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def clean_data(df: pd.DataFrame, fit_scalers: bool = True, save_dir: str = None) -> pd.DataFrame:
    """Run all 7 cleaning steps in sequence."""
    logger.info("Starting data cleaning pipeline...")

    df = remove_duplicates(df)
    df = handle_missing_values(df)
    df = validate_timestamps(df)
    df = encode_categoricals(df)
    df = cap_outliers(df)
    # Scaling is deferred to model-specific preprocessing

    logger.info("âœ… Data cleaning pipeline complete")
    return df
