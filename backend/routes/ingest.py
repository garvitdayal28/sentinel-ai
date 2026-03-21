"""
INDRA — Ingest Route
POST /api/ingest — Receives raw log events, processes through Tier 1 pipeline,
                   creates alerts if anomalous.
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
import uuid
import pandas as pd
from utils.logger import get_logger
from utils import firebase_client as fb

logger = get_logger(__name__)

ingest_bp = Blueprint("ingest", __name__)


def process_single_event(event: dict) -> dict:
    """
    Process a single event through the Tier 1 pipeline.
    Called by both the HTTP route and the WebSocket handler.
    Returns: dict with user_id, event_id, anomaly_score, alert info.
    """
    from pipeline.feature_engineer import compute_event_features
    from pipeline.risk_signals import extract_all_risk_signals
    from alerts.severity_router import route_alert
    from alerts.mitre_mapper import map_behaviors_to_mitre

    # Generate event ID if not present
    event_id = event.get("event_id", str(uuid.uuid4()))
    event["event_id"] = event_id

    # Ensure timestamp
    if "timestamp" not in event:
        event["timestamp"] = datetime.utcnow().isoformat()

    # Convert single event to DataFrame for pipeline compatibility
    event_df = pd.DataFrame([event])

    # Step 1: Compute event-level features
    try:
        event_df = compute_event_features(event_df)
    except Exception as e:
        logger.warning(f"Feature engineering failed: {e}")

    # Step 2: Extract risk signals
    try:
        event_df = extract_all_risk_signals(event_df)
    except Exception as e:
        logger.warning(f"Risk signal extraction failed: {e}")

    # Step 3: Score with Isolation Forest (if model is loaded)
    anomaly_score = 0.0
    try:
        from app import loaded_model
        if loaded_model is not None:
            from models.isolation_forest import score as if_score
            raw_scores = if_score(loaded_model, event_df)
            # Convert sklearn anomaly score (-1 to 1) to 0-1 risk score
            # More negative = more anomalous
            anomaly_score = max(0.0, min(1.0, 0.5 - raw_scores[0] * 0.5))
    except Exception as e:
        logger.warning(f"Isolation Forest scoring failed: {e}")

    # Step 4: Apply rule-based risk boosters
    clearance_mismatch = bool(event_df.iloc[0].get("clearance_mismatch_flag", 0))
    impossible_travel = bool(event_df.iloc[0].get("impossible_travel_flag", 0))
    bulk_download = bool(event_df.iloc[0].get("bulk_download_flag", 0))
    off_hours = bool(event_df.iloc[0].get("off_hours_flag", 0))
    resignation = bool(event_df.iloc[0].get("resignation_flag", 0))

    # Boost score based on risk signals
    if clearance_mismatch:
        anomaly_score = max(anomaly_score, 0.85)
    if impossible_travel:
        anomaly_score = max(anomaly_score, 0.80)
    if bulk_download and off_hours:
        anomaly_score = max(anomaly_score, 0.75)
    if bulk_download:
        anomaly_score = max(anomaly_score, 0.60)
    if off_hours and resignation:
        anomaly_score = max(anomaly_score, 0.70)
    if off_hours:
        anomaly_score = max(anomaly_score, 0.30)

    event["anomaly_score_tier1"] = anomaly_score

    # Step 5: Determine detected behaviors for MITRE mapping
    detected_behaviors = []
    if clearance_mismatch:
        detected_behaviors.append("credential_anomaly")
    if impossible_travel:
        detected_behaviors.append("impossible_travel")
    if bulk_download:
        detected_behaviors.append("bulk_download")
    if off_hours:
        detected_behaviors.append("off_hours_access")

    mitre_techniques = map_behaviors_to_mitre(detected_behaviors)

    # Step 6: Create alert if score exceeds threshold
    alert = None
    if anomaly_score >= 0.4:
        severity = route_alert(
            risk_score=anomaly_score,
            resignation_flag=resignation,
            clearance_mismatch_flag=clearance_mismatch,
            mitre_technique_count=len(mitre_techniques),
        )

        # Determine threat persona
        if clearance_mismatch or impossible_travel:
            threat_persona = "COMPROMISED"
        elif resignation and (bulk_download or off_hours):
            threat_persona = "MALICIOUS"
        else:
            threat_persona = "NEGLIGENT"

        alert = {
            "alert_id": str(uuid.uuid4()),
            "user_id": event.get("user_id", "unknown"),
            "user_name": event.get("user_name", "Unknown"),
            "department": event.get("department", ""),
            "timestamp": event.get("timestamp"),
            "severity": severity,
            "risk_score": round(anomaly_score, 4),
            "threat_persona": threat_persona,
            "mitre_techniques": [t["id"] for t in mitre_techniques],
            "mitre_details": mitre_techniques,
            "evidence": detected_behaviors,
            "status": "OPEN",
            "analyst_id": None,
            "resolution_note": None,
            "source_event_id": event_id,
        }

        # Write alert to Firestore
        fb.write_alert(alert)
        logger.info(f"🚨 Alert created: {severity} for {event.get('user_id')} (score={anomaly_score:.2f})")

    # Write event to Firestore
    db = fb._get_firestore()
    if db:
        db.collection("events").document(event_id).set(event)

    result = {
        "user_id": event.get("user_id", "unknown"),
        "event_id": event_id,
        "anomaly_score": round(anomaly_score, 4),
        "risk_signals": {
            "clearance_mismatch": clearance_mismatch,
            "impossible_travel": impossible_travel,
            "bulk_download": bulk_download,
            "off_hours": off_hours,
            "resignation": resignation,
        },
        "alert": alert,
    }

    return result


@ingest_bp.route("/ingest", methods=["POST"])
def ingest_event():
    """
    Ingest a single log event or batch of events via HTTP POST.
    
    Request body:
        {
            "events": [
                {
                    "user_id": "EMP001",
                    "user_name": "Dr. Rajesh Kumar",
                    "department": "Research",
                    "clearance_level": 3,
                    "timestamp": "2025-01-15T14:30:00Z",
                    "event_type": "file_access",
                    "resource_id": "RES-RES-001",
                    "resource_clearance": 3,
                    "data_volume": 150000,
                    "ip_address": "192.168.1.50",
                    "device_id": "DEV-EMP001-01",
                    "hour_of_day": 14,
                    "geolocation": "New Delhi",
                    "resignation_notice": true
                }
            ]
        }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "Missing request body"}), 400

        # Support both single event and batch
        if "events" in data:
            events = data["events"]
        elif "event_id" in data or "user_id" in data:
            events = [data]
        else:
            return jsonify({"error": "Missing 'events' in request body"}), 400

        logger.info(f"Ingesting {len(events)} events via HTTP")

        results = []
        anomalies_detected = 0

        for event in events:
            result = process_single_event(event)
            results.append(result)
            if result["anomaly_score"] > 0.4:
                anomalies_detected += 1

        return jsonify({
            "status": "ok",
            "events_processed": len(events),
            "anomalies_detected": anomalies_detected,
            "results": results,
        }), 200

    except Exception as e:
        logger.error(f"Ingest error: {e}")
        return jsonify({"error": str(e)}), 500
