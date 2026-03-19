"""
SENTINEL-AI — Behavioral Baseline Builder
Builds per-user rolling behavioral baselines using Exponential Moving Average (EMA).
"""

import pandas as pd
import numpy as np
from utils.logger import get_logger

logger = get_logger(__name__)

# EMA span (in days) for baseline smoothing
EMA_SPAN = 30


def build_user_baseline(daily_agg: pd.DataFrame, span: int = EMA_SPAN) -> pd.DataFrame:
    """
    Build per-user rolling behavioral baselines from daily aggregates.
    Baseline includes: typical login hours, typical data volumes,
    typical systems accessed, and peer interactions.

    Uses Exponential Moving Average so the baseline adapts to
    legitimate role changes without manual updates.
    """
    baselines = []

    for user_id, user_df in daily_agg.groupby("user_id"):
        user_df = user_df.sort_values("date")

        baseline = {
            "user_id": user_id,
            "avg_login_hour": user_df["avg_hour"].ewm(span=span).mean().iloc[-1] if "avg_hour" in user_df.columns else 9.0,
            "avg_daily_events": user_df["total_events"].ewm(span=span).mean().iloc[-1],
            "avg_daily_data_volume": user_df["total_data_volume"].ewm(span=span).mean().iloc[-1],
            "avg_unique_resources": user_df["unique_resources"].ewm(span=span).mean().iloc[-1] if "unique_resources" in user_df.columns else 0,
            "std_daily_events": user_df["total_events"].std(),
            "std_daily_data_volume": user_df["total_data_volume"].std(),
            "baseline_days": len(user_df),
        }
        baselines.append(baseline)

    baseline_df = pd.DataFrame(baselines)
    logger.info(f"Built baselines for {len(baseline_df)} users (EMA span={span} days)")
    return baseline_df


def compute_deviation_scores(
    daily_agg: pd.DataFrame, baselines: pd.DataFrame
) -> pd.DataFrame:
    """
    Compute deviation scores: how far today's behavior is from baseline.
    Returns a DataFrame with z-score–like deviation columns per user per day.
    """
    merged = daily_agg.merge(baselines, on="user_id", how="left", suffixes=("", "_bl"))

    if "total_events" in merged.columns and "avg_daily_events" in merged.columns:
        merged["events_deviation"] = (
            (merged["total_events"] - merged["avg_daily_events"]) / merged["std_daily_events"].replace(0, 1)
        )

    if "total_data_volume" in merged.columns and "avg_daily_data_volume" in merged.columns:
        merged["data_volume_deviation"] = (
            (merged["total_data_volume"] - merged["avg_daily_data_volume"]) / merged["std_daily_data_volume"].replace(0, 1)
        )

    logger.info(f"Computed deviation scores for {len(merged)} user-day records")
    return merged
