"""
INDRA â€” Ingest Route
POST /api/ingest â€” Receives raw log events, writes to Firestore, runs Tier 1 scoring.
"""

from flask import Blueprint, request, jsonify
from datetime import datetime
import uuid
from utils.logger import get_logger
from utils import firebase_client as fb

logger = get_logger(__name__)

ingest_bp = Blueprint("ingest", __name__)


@ingest_bp.route("/ingest", methods=["POST"])
def ingest_event():
    """
    Ingest a single log event or batch of events.
    Writes events to Firestore and runs Tier 1 Isolation Forest scoring.
    
    Request body:
        {
            "events": [
                {
                    "user_id": "USR-0001",
                    "timestamp": "2025-01-15T14:30:00Z",
                    "event_type": "file_access",
                    "source_ip": "192.168.1.50",
                    "resource_id": "RES-0042",
                    "resource_type": "file",
                    "action": "read",
                    "data_volume_bytes": 150000,
                    "device_id": "DEV-USR-0001-01"
                }
            ]
        }
    """
    try:
        data = request.get_json()
        if not data or "events" not in data:
            return jsonify({"error": "Missing 'events' in request body"}), 400

        events = data["events"]
        logger.info(f"Ingesting {len(events)} events")

        scores = []
        anomalies_detected = 0

        for event in events:
            # Generate event ID if not present
            event_id = event.get("event_id", str(uuid.uuid4()))
            event["event_id"] = event_id

            # Ensure timestamp
            if "timestamp" not in event:
                event["timestamp"] = datetime.utcnow().isoformat()

            # TODO: Run through data cleaner â†’ feature engineer â†’ Tier 1 scoring
            anomaly_score = 0.0  # Placeholder until models are trained

            event["anomaly_score_tier1"] = anomaly_score

            # Write event to Firestore
            from utils.firebase_client import _get_firestore
            db = _get_firestore()
            if db:
                db.collection("events").document(event_id).set(event)

            scores.append({
                "user_id": event.get("user_id", "unknown"),
                "event_id": event_id,
                "anomaly_score": anomaly_score,
            })

            if anomaly_score > 0.5:
                anomalies_detected += 1

        return jsonify({
            "status": "ok",
            "events_processed": len(events),
            "anomalies_detected": anomalies_detected,
            "scores": scores,
        }), 200

    except Exception as e:
        logger.error(f"Ingest error: {e}")
        return jsonify({"error": str(e)}), 500
