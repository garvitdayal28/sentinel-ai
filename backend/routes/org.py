"""
INDRA — Organization Routes
POST /api/org/register       — Register a new organization, generate API key
POST /api/upload/past-records — Upload CSV of past records, process through pipeline
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
import uuid
import hashlib
import secrets
import os
from utils.logger import get_logger
from utils import firebase_client as fb

logger = get_logger(__name__)

org_bp = Blueprint("org", __name__)


def _generate_api_key() -> str:
    """Generate a cryptographically secure API key."""
    random_bytes = secrets.token_hex(24)  # 48 hex chars
    return f"sk_live_{random_bytes}"


@org_bp.route("/org/register", methods=["POST"])
def register_org():
    """
    Register a new organization.
    
    Request body:
        {
            "org_name": "TechCorp India",
            "org_type": "IT Services",
            "admin_email": "admin@techcorp.in",
            "employee_count": 500,
            "region": "Asia-Pacific"
        }
    
    Returns the API key ONCE — it cannot be retrieved again.
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "Missing request body"}), 400

        required_fields = ["org_name", "admin_email"]
        for field in required_fields:
            if field not in data:
                return jsonify({"error": f"Missing required field: {field}"}), 400

        org_id = str(uuid.uuid4())[:8]
        raw_api_key = _generate_api_key()
        api_key_hash = hashlib.sha256(raw_api_key.encode()).hexdigest()

        org_doc = {
            "org_id": org_id,
            "org_name": data.get("org_name"),
            "org_type": data.get("org_type", ""),
            "admin_email": data.get("admin_email"),
            "employee_count": data.get("employee_count", 0),
            "region": data.get("region", ""),
            "api_key_hash": api_key_hash,
            "created_at": datetime.utcnow().isoformat(),
            "status": "active",
            "config": {
                "risk_threshold_low": 0.4,
                "risk_threshold_medium": 0.7,
                "risk_threshold_critical": 1.0,
                "working_hours_start": 7,
                "working_hours_end": 19,
                "playbook_enabled": False,
            },
        }

        # Write to Firestore
        fb.update_org_config(org_id, org_doc)
        logger.info(f"Organization registered: {data.get('org_name')} (ID: {org_id})")

        return jsonify({
            "status": "ok",
            "org_id": org_id,
            "org_name": data.get("org_name"),
            "api_key": raw_api_key,
            "message": "Save this API key — it will not be shown again.",
            "websocket_endpoint": "ws://localhost:5000",
            "http_endpoint": "http://localhost:5000/api/ingest",
        }), 201

    except Exception as e:
        logger.error(f"Org registration error: {e}")
        return jsonify({"error": str(e)}), 500


@org_bp.route("/upload/past-records", methods=["POST"])
def upload_past_records():
    """
    Upload CSV of past event records.
    Runs through: clean → features → baseline → train Isolation Forest.
    
    Request: multipart/form-data with a 'file' field containing the CSV.
    """
    try:
        import pandas as pd
        from pipeline.data_cleaner import clean_data
        from pipeline.feature_engineer import engineer_features
        from pipeline.baseline_builder import build_user_baseline
        from pipeline.risk_signals import extract_all_risk_signals
        from models.isolation_forest import train as train_if

        if "file" not in request.files:
            return jsonify({"error": "No file uploaded. Use 'file' field."}), 400

        file = request.files["file"]
        if not file.filename.endswith(".csv"):
            return jsonify({"error": "Only CSV files are supported"}), 400

        logger.info(f"Processing uploaded file: {file.filename}")

        # Read CSV
        df = pd.read_csv(file)
        original_count = len(df)
        logger.info(f"Loaded {original_count} records from {file.filename}")

        # Step 1: Clean data
        df_clean = clean_data(df)
        logger.info(f"After cleaning: {len(df_clean)} records")

        # Step 2: Engineer features
        features = engineer_features(df_clean)
        event_features = features["event_features"]
        daily_agg = features["daily_aggregates"]

        # Step 3: Extract risk signals
        event_features = extract_all_risk_signals(event_features)

        # Step 4: Build baselines
        baselines = build_user_baseline(daily_agg)
        logger.info(f"Built baselines for {len(baselines)} users")

        # Step 5: Train Isolation Forest
        model_save_path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "models", "saved", "isolation_forest.pkl")
        model = train_if(event_features, save_path=model_save_path)

        # Update global model reference
        import app as app_module
        app_module.loaded_model = model

        # Step 6: Write baselines to Firestore
        for _, baseline in baselines.iterrows():
            fb.write_user_profile(baseline["user_id"], {
                "baseline": baseline.to_dict(),
                "last_updated": datetime.utcnow().isoformat(),
            })

        return jsonify({
            "status": "ok",
            "records_uploaded": original_count,
            "records_after_cleaning": len(df_clean),
            "users_found": len(baselines),
            "model_trained": True,
            "message": f"Successfully processed {original_count} records and trained Isolation Forest model.",
        }), 200

    except Exception as e:
        logger.error(f"Upload error: {e}")
        return jsonify({"error": str(e)}), 500
