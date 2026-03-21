"""
INDRA — Model Training Script
Generates synthetic data → cleans → engineers features → trains Isolation Forest.
Run this once before starting the server to have a pre-trained model.

Usage:
    cd backend
    python train_model.py
"""

import sys
import os

# Add backend root to path so imports work
sys.path.insert(0, os.path.dirname(__file__))

def main():
    print("=" * 60)
    print("  INDRA — Model Training Pipeline")
    print("=" * 60)

    # Step 1: Generate synthetic data
    print("\n📊 Step 1: Generating synthetic data...")
    from pipeline.data_generator import generate_all_data
    data = generate_all_data()

    hr_df = data["hr_data"]
    access_df = data["access_logs"]
    login_df = data["login_logs"]

    print(f"   Employees: {len(hr_df)}")
    print(f"   Access logs: {len(access_df)}")
    print(f"   Login logs: {len(login_df)}")

    # Step 2: Clean data
    print("\n🧹 Step 2: Cleaning data...")
    from pipeline.data_cleaner import clean_data
    access_clean = clean_data(access_df)
    print(f"   After cleaning: {len(access_clean)} records")

    # Step 3: Engineer features
    print("\n⚙️ Step 3: Engineering features...")
    from pipeline.feature_engineer import compute_event_features, compute_daily_aggregates
    event_features = compute_event_features(access_clean)
    daily_agg = compute_daily_aggregates(event_features)
    print(f"   Event features: {len(event_features)} rows, {len(event_features.columns)} cols")
    print(f"   Daily aggregates: {len(daily_agg)} rows")

    # Step 4: Extract risk signals
    print("\n🚩 Step 4: Extracting risk signals...")
    from pipeline.risk_signals import extract_all_risk_signals
    event_features = extract_all_risk_signals(event_features, hr_df)

    # Show what was flagged
    flags = ["impossible_travel_flag", "clearance_mismatch_flag", "bulk_download_flag",
             "off_hours_flag", "new_device_flag", "resignation_flag"]
    for flag in flags:
        if flag in event_features.columns:
            count = event_features[flag].sum()
            if count > 0:
                print(f"   {flag}: {int(count)} events flagged")

    # Step 5: Build baselines
    print("\n📈 Step 5: Building behavioral baselines...")
    from pipeline.baseline_builder import build_user_baseline
    baselines = build_user_baseline(daily_agg)
    print(f"   Baselines for {len(baselines)} users")

    # Step 6: Train Isolation Forest
    print("\n🤖 Step 6: Training Isolation Forest...")
    from models.isolation_forest import train as train_if, FEATURE_COLS
    model_path = os.path.join(os.path.dirname(__file__), "models", "saved", "isolation_forest.pkl")
    model = train_if(event_features, save_path=model_path)
    print(f"   Model saved to: {model_path}")

    # Step 7: Quick validation — score a few events
    print("\n🧪 Step 7: Validation — scoring sample events...")
    from models.isolation_forest import score as if_score, predict as if_predict

    # Score all events
    scores = if_score(model, event_features)
    predictions = if_predict(model, event_features)

    n_anomalous = (predictions == -1).sum()
    n_normal = (predictions == 1).sum()
    print(f"   Normal events: {n_normal}")
    print(f"   Anomalous events: {n_anomalous}")
    print(f"   Anomaly rate: {n_anomalous / len(predictions) * 100:.1f}%")

    # Check if planted anomalies are detected
    if "clearance_mismatch_flag" in event_features.columns:
        mismatch_events = event_features[event_features["clearance_mismatch_flag"] == 1]
        if len(mismatch_events) > 0:
            mismatch_scores = if_score(model, mismatch_events)
            mismatch_preds = if_predict(model, mismatch_events)
            detected = (mismatch_preds == -1).sum()
            print(f"\n   Clearance violations: {len(mismatch_events)} events, {detected} detected by IF")

    # Save processed data
    print("\n💾 Saving processed data...")
    processed_dir = os.path.join(os.path.dirname(__file__), "data", "processed")
    os.makedirs(processed_dir, exist_ok=True)
    event_features.to_csv(os.path.join(processed_dir, "event_features.csv"), index=False)
    daily_agg.to_csv(os.path.join(processed_dir, "daily_aggregates.csv"), index=False)
    baselines.to_csv(os.path.join(processed_dir, "baselines.csv"), index=False)

    print("\n" + "=" * 60)
    print("  Training complete! The server will auto-load the model.")
    print("  Run: python app.py")
    print("=" * 60)


if __name__ == "__main__":
    main()
