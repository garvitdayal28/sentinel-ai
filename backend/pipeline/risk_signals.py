"""
INDRA — Risk Signal Extraction
Rule-based boolean flag extraction. These flags feed into ML models as features.
"""

import pandas as pd
import numpy as np
import math
from utils.logger import get_logger

logger = get_logger(__name__)

# ——— Thresholds ———————————————————————————————————————————————————————

IMPOSSIBLE_TRAVEL_KM = 500       # Minimum distance for impossible travel (km)
IMPOSSIBLE_TRAVEL_MINUTES = 60   # Maximum time window (minutes)
BULK_DOWNLOAD_FILES = 10         # Files accessed within window
BULK_DOWNLOAD_WINDOW_MIN = 30    # Window size in minutes
OFF_HOURS_START = 20             # 8 PM
OFF_HOURS_END = 6                # 6 AM

# ——— City coordinates for impossible travel calculation ———————————————

CITY_COORDS = {
    "New Delhi":        (28.6139, 77.2090),
    "Delhi":            (28.6139, 77.2090),
    "Mumbai":           (19.0760, 72.8777),
    "Bangalore":        (12.9716, 77.5946),
    "Hyderabad":        (17.3850, 78.4867),
    "Chennai":          (13.0827, 80.2707),
    "Kolkata":          (22.5726, 88.3639),
    "Moscow, Russia":   (55.7558, 37.6173),
    "Moscow":           (55.7558, 37.6173),
    "London":           (51.5074, -0.1278),
    "New York":         (40.7128, -74.0060),
    "Beijing":          (39.9042, 116.4074),
}


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Compute haversine distance between two lat/lon points in km."""
    R = 6371  # Earth's radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return R * c


def extract_impossible_travel(events_df: pd.DataFrame) -> pd.Series:
    """
    Flag events where a user logged in from two geographically distant
    locations within a short time window.
    Uses city-level geolocation and haversine distance.
    """
    flag = pd.Series(0, index=events_df.index, name="impossible_travel_flag")

    if "geolocation" not in events_df.columns or "timestamp" not in events_df.columns:
        logger.info("Extracted impossible_travel_flag (no geolocation data)")
        return flag

    df = events_df.copy()
    if not pd.api.types.is_datetime64_any_dtype(df["timestamp"]):
        df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")

    df = df.sort_values(["user_id", "timestamp"])

    for user_id, group in df.groupby("user_id"):
        prev_geo = None
        prev_ts = None
        prev_idx = None

        for idx, row in group.iterrows():
            curr_geo = str(row.get("geolocation", "")).strip()
            curr_ts = row["timestamp"]

            if prev_geo is not None and curr_geo and prev_geo != curr_geo:
                coords1 = CITY_COORDS.get(prev_geo)
                coords2 = CITY_COORDS.get(curr_geo)

                if coords1 and coords2:
                    dist_km = _haversine_km(*coords1, *coords2)
                    time_diff_min = (curr_ts - prev_ts).total_seconds() / 60

                    if time_diff_min > 0 and dist_km > IMPOSSIBLE_TRAVEL_KM and time_diff_min < IMPOSSIBLE_TRAVEL_MINUTES:
                        flag.at[idx] = 1
                        logger.debug(
                            f"Impossible travel: {user_id} went {dist_km:.0f}km "
                            f"({prev_geo} → {curr_geo}) in {time_diff_min:.0f}min"
                        )

            prev_geo = curr_geo
            prev_ts = curr_ts
            prev_idx = idx

    flagged = flag.sum()
    logger.info(f"Extracted impossible_travel_flag — {flagged} events flagged")
    return flag


def extract_clearance_mismatch(events_df: pd.DataFrame, users_df: pd.DataFrame = None) -> pd.Series:
    """
    Flag events where a user accesses resources above their clearance level.
    Uses resource_clearance vs clearance_level columns if available.
    """
    flag = pd.Series(0, index=events_df.index, name="clearance_mismatch_flag")

    if "clearance_level" in events_df.columns and "resource_clearance" in events_df.columns:
        flag = (events_df["resource_clearance"] > events_df["clearance_level"]).astype(int)
        flag.name = "clearance_mismatch_flag"
    elif users_df is not None and "clearance_level" in events_df.columns and "zone_clearance_level" in events_df.columns:
        merged = events_df.merge(
            users_df[["user_id", "clearance_level"]], on="user_id", how="left", suffixes=("_resource", "_user")
        )
        flag = (merged["clearance_level_resource"] > merged["clearance_level_user"]).astype(int)
        flag.name = "clearance_mismatch_flag"

    flagged = flag.sum()
    logger.info(f"Extracted clearance_mismatch_flag — {flagged} events flagged")
    return flag


def extract_bulk_download(events_df: pd.DataFrame) -> pd.Series:
    """
    Flag events where a user accesses >threshold files within a short window.
    Sliding window: count file_access events per user within BULK_DOWNLOAD_WINDOW_MIN.
    """
    flag = pd.Series(0, index=events_df.index, name="bulk_download_flag")

    if "event_type" not in events_df.columns or "timestamp" not in events_df.columns:
        logger.info("Extracted bulk_download_flag (no event_type/timestamp data)")
        return flag

    df = events_df.copy()
    if not pd.api.types.is_datetime64_any_dtype(df["timestamp"]):
        df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")

    # Only consider file_access events
    file_events = df[df["event_type"].isin(["file_access", "db_query"])].copy()
    file_events = file_events.sort_values(["user_id", "timestamp"])

    window = pd.Timedelta(minutes=BULK_DOWNLOAD_WINDOW_MIN)

    for user_id, group in file_events.groupby("user_id"):
        timestamps = group["timestamp"].values
        indices = group.index.values

        for i in range(len(timestamps)):
            # Count events within the window starting from this event
            count = 0
            for j in range(i, len(timestamps)):
                if pd.Timestamp(timestamps[j]) - pd.Timestamp(timestamps[i]) <= window:
                    count += 1
                else:
                    break

            if count >= BULK_DOWNLOAD_FILES:
                # Flag all events in this window
                for j in range(i, min(i + count, len(indices))):
                    if pd.Timestamp(timestamps[j]) - pd.Timestamp(timestamps[i]) <= window:
                        flag.at[indices[j]] = 1

    flagged = flag.sum()
    logger.info(f"Extracted bulk_download_flag — {flagged} events flagged")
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
    flagged = flag.sum()
    logger.info(f"Extracted off_hours_flag — {flagged} events flagged")
    return flag


def extract_new_device(events_df: pd.DataFrame) -> pd.Series:
    """
    Flag events from a device not seen in the user's earlier history.
    First occurrence of any device_id per user is flagged.
    """
    flag = pd.Series(0, index=events_df.index, name="new_device_flag")

    if "device_id" not in events_df.columns or "timestamp" not in events_df.columns:
        logger.info("Extracted new_device_flag (no device_id data)")
        return flag

    df = events_df.copy()
    if not pd.api.types.is_datetime64_any_dtype(df["timestamp"]):
        df["timestamp"] = pd.to_datetime(df["timestamp"], errors="coerce")

    df = df.sort_values(["user_id", "timestamp"])

    for user_id, group in df.groupby("user_id"):
        seen_devices = set()
        for idx, row in group.iterrows():
            device = row.get("device_id", "")
            if device and device != "UNKNOWN_DEVICE":
                if device not in seen_devices:
                    if len(seen_devices) > 0:
                        # Not the first device ever — this is a new one
                        flag.at[idx] = 1
                    seen_devices.add(device)

    flagged = flag.sum()
    logger.info(f"Extracted new_device_flag — {flagged} events flagged")
    return flag


def extract_resignation_status(events_df: pd.DataFrame, users_df: pd.DataFrame = None) -> pd.Series:
    """Flag events from users who have submitted resignation notices."""
    flag = pd.Series(0, index=events_df.index, name="resignation_flag")

    # Check if resignation_notice is directly in the events data
    if "resignation_notice" in events_df.columns:
        flag = events_df["resignation_notice"].fillna(False).astype(int)
        flag.name = "resignation_flag"
    elif users_df is not None and "resignation_notice" in users_df.columns:
        resigned_users = set(users_df[users_df["resignation_notice"] == True]["user_id"])
        flag = events_df["user_id"].isin(resigned_users).astype(int)
        flag.name = "resignation_flag"

    flagged = flag.sum()
    logger.info(f"Extracted resignation_flag — {flagged} events flagged")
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

    total_flags = (
        df["impossible_travel_flag"].sum() +
        df["clearance_mismatch_flag"].sum() +
        df["bulk_download_flag"].sum() +
        df["off_hours_flag"].sum() +
        df["new_device_flag"].sum() +
        df["resignation_flag"].sum()
    )
    logger.info(f"All 6 risk signals extracted for {len(df)} events ({total_flags} total flags)")
    return df
