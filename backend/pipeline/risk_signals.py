"""
INDRA â€” Risk Signal Extraction
Rule-based boolean flag extraction. These flags feed into ML models as features.
"""

import pandas as pd
import numpy as np
from utils.logger import get_logger

logger = get_logger(__name__)

# â”€â”€â”€ Thresholds â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

IMPOSSIBLE_TRAVEL_KM = 500       # Minimum distance for impossible travel (km)
IMPOSSIBLE_TRAVEL_MINUTES = 60   # Maximum time window (minutes)
BULK_DOWNLOAD_FILES = 20         # Files accessed within window
BULK_DOWNLOAD_WINDOW_MIN = 30    # Window size in minutes
OFF_HOURS_START = 20             # 8 PM
OFF_HOURS_END = 6                # 6 AM


def extract_impossible_travel(events_df: pd.DataFrame) -> pd.Series:
    """
    Flag events where a user logged in from two geographically distant
    locations within a short time window.
    """
    # Placeholder â€” requires geolocation distance calculation
    flag = pd.Series(0, index=events_df.index, name="impossible_travel_flag")
    logger.info("Extracted impossible_travel_flag")
    return flag


def extract_clearance_mismatch(events_df: pd.DataFrame, users_df: pd.DataFrame = None) -> pd.Series:
    """
    Flag events where a user accesses resources above their clearance level.
    """
    flag = pd.Series(0, index=events_df.index, name="clearance_mismatch_flag")

    if users_df is not None and "clearance_level" in events_df.columns and "zone_clearance_level" in events_df.columns:
        merged = events_df.merge(
            users_df[["user_id", "clearance_level"]], on="user_id", how="left", suffixes=("_resource", "_user")
        )
        flag = (merged["clearance_level_resource"] > merged["clearance_level_user"]).astype(int)
        flag.name = "clearance_mismatch_flag"

    logger.info("Extracted clearance_mismatch_flag")
    return flag


def extract_bulk_download(events_df: pd.DataFrame) -> pd.Series:
    """
    Flag events where a user accesses > threshold files within a short window.
    """
    flag = pd.Series(0, index=events_df.index, name="bulk_download_flag")
    # TODO: Implement sliding window count per user
    logger.info("Extracted bulk_download_flag")
    return flag


def extract_off_hours_access(events_df: pd.DataFrame) -> pd.Series:
    """
    Flag events occurring outside normal business hours.
    """
    if "hour_of_day" in events_df.columns:
        flag = ((events_df["hour_of_day"] >= OFF_HOURS_START) | (events_df["hour_of_day"] <= OFF_HOURS_END)).astype(int)
    elif "timestamp" in events_df.columns:
        ts = pd.to_datetime(events_df["timestamp"], errors="coerce")
        hour = ts.dt.hour
        flag = ((hour >= OFF_HOURS_START) | (hour <= OFF_HOURS_END)).astype(int)
    else:
        flag = pd.Series(0, index=events_df.index)

    flag.name = "off_hours_flag"
    logger.info("Extracted off_hours_flag")
    return flag


def extract_new_device(events_df: pd.DataFrame) -> pd.Series:
    """Flag events with a device not seen in user's history."""
    flag = pd.Series(0, index=events_df.index, name="new_device_flag")
    # TODO: Compare against user's known device roster
    logger.info("Extracted new_device_flag")
    return flag


def extract_resignation_status(events_df: pd.DataFrame, users_df: pd.DataFrame = None) -> pd.Series:
    """Flag events from users who have submitted resignation notices."""
    flag = pd.Series(0, index=events_df.index, name="resignation_flag")
    if users_df is not None and "resignation_notice" in users_df.columns:
        resigned_users = set(users_df[users_df["resignation_notice"] == True]["user_id"])
        flag = events_df["user_id"].isin(resigned_users).astype(int)
        flag.name = "resignation_flag"
    logger.info("Extracted resignation_flag")
    return flag


def extract_all_risk_signals(events_df: pd.DataFrame, users_df: pd.DataFrame = None) -> pd.DataFrame:
    """Run all risk signal extractors and append flags to the DataFrame."""
    df = events_df.copy()
    df["impossible_travel_flag"] = extract_impossible_travel(df).values
    df["clearance_mismatch_flag"] = extract_clearance_mismatch(df, users_df).values
    df["bulk_download_flag"] = extract_bulk_download(df).values
    df["off_hours_flag"] = extract_off_hours_access(df).values
    df["new_device_flag"] = extract_new_device(df).values
    df["resignation_flag"] = extract_resignation_status(df, users_df).values

    logger.info(f"All 6 risk signals extracted for {len(df)} events")
    return df
