"""
INDRA â€” Feature Engineer
Constructs event-level and session-level features for ML consumption.
"""

import pandas as pd
import numpy as np
from utils.logger import get_logger

logger = get_logger(__name__)


# â”€â”€â”€ Event-Level Features (Tier 1 â€” Real-Time) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def compute_event_features(events_df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute per-event features for Tier 1 Isolation Forest scoring.
    Features: hour_of_day, day_of_week, is_new_device, is_new_ip,
              is_off_hours, data_volume, resource_type, distance_from_last_login,
              time_since_last_login.
    """
    df = events_df.copy()

    # Ensure timestamp is datetime
    if not pd.api.types.is_datetime64_any_dtype(df["timestamp"]):
        df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")

    # Temporal features
    df["hour_of_day"] = df["timestamp"].dt.hour
    df["day_of_week"] = df["timestamp"].dt.dayofweek
    df["is_off_hours"] = ((df["hour_of_day"] < 7) | (df["hour_of_day"] > 19)).astype(int)

    # New device detection (first occurrence per user)
    if "device_id" in df.columns:
        user_first_device = df.groupby("user_id")["device_id"].apply(set).to_dict()
        # Mark as new if device hasn't been seen before in the user's history
        df["is_new_device"] = 0  # Placeholder â€” requires stateful tracking
    else:
        df["is_new_device"] = 0

    # New IP detection
    if "source_ip" in df.columns:
        df["is_new_ip"] = 0  # Placeholder â€” requires stateful tracking
    else:
        df["is_new_ip"] = 0

    # Data volume (already present or default to 0)
    if "data_volume_bytes" not in df.columns:
        df["data_volume_bytes"] = 0

    # Time since last login per user
    df = df.sort_values(["user_id", "timestamp"])
    df["time_since_last_event_min"] = (
        df.groupby("user_id")["timestamp"].diff().dt.total_seconds() / 60
    ).fillna(0)

    logger.info(f"Computed event-level features for {len(df)} events")
    return df


# â”€â”€â”€ Session / Daily Aggregate Features (Tier 2 â€” Deep Analysis) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def compute_daily_aggregates(events_df: pd.DataFrame) -> pd.DataFrame:
    """
    Compute per-user daily aggregate features for Tier 2 models.
    Features: total_files_accessed, unique_resource_types, failed_auth_attempts,
              clearance_mismatch_count, login_time_deviation, weekly_data_volume,
              new_systems_count.
    """
    df = events_df.copy()

    if not pd.api.types.is_datetime64_any_dtype(df["timestamp"]):
        df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")

    df["date"] = df["timestamp"].dt.date

    aggregates = df.groupby(["user_id", "date"]).agg(
        total_events=("timestamp", "count"),
        total_data_volume=("data_volume_bytes", "sum"),
        mean_data_volume=("data_volume_bytes", "mean"),
        unique_resources=("resource_id", "nunique") if "resource_id" in df.columns else ("timestamp", "count"),
        off_hours_count=("is_off_hours", "sum") if "is_off_hours" in df.columns else ("timestamp", "count"),
        avg_hour=("hour_of_day", "mean") if "hour_of_day" in df.columns else ("timestamp", "count"),
    ).reset_index()

    logger.info(f"Computed daily aggregates: {len(aggregates)} user-day rows")
    return aggregates


# â”€â”€â”€ Full Feature Engineering Pipeline â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def engineer_features(events_df: pd.DataFrame, output_dir: str = None) -> dict:
    """
    Run full feature engineering pipeline.
    Returns dict with event-level and daily aggregate DataFrames.
    """
    import os

    event_features = compute_event_features(events_df)
    daily_features = compute_daily_aggregates(event_features)

    if output_dir:
        os.makedirs(output_dir, exist_ok=True)
        event_features.to_csv(os.path.join(output_dir, "clean_events.csv"), index=False)
        daily_features.to_csv(os.path.join(output_dir, "daily_aggregates.csv"), index=False)
        logger.info(f"Feature-engineered files saved to {output_dir}")

    return {
        "event_features": event_features,
        "daily_aggregates": daily_features,
    }
