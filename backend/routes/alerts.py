"""
INDRA â€” Alerts Route
GET  /api/alerts         â€” List all alerts (with filters) from Firestore
PATCH /api/alerts/<id>   â€” Update alert status (confirm/dismiss/escalate)
"""

from flask import Blueprint, request, jsonify
from utils.logger import get_logger
from utils import firebase_client as fb

logger = get_logger(__name__)

alerts_bp = Blueprint("alerts", __name__)


@alerts_bp.route("/alerts", methods=["GET"])
def get_alerts():
    """
    Retrieve alerts from Firestore with optional filters.
    
    Query params:
        severity  â€” LOW, MEDIUM, CRITICAL
        status    â€” OPEN, ACKNOWLEDGED, CONFIRMED, DISMISSED
        user_id   â€” Filter by specific user
        limit     â€” Max results (default 50)
        offset    â€” Pagination offset
    """
    try:
        severity = request.args.get("severity")
        status = request.args.get("status")
        user_id = request.args.get("user_id")
        limit_val = int(request.args.get("limit", 50))
        offset_val = int(request.args.get("offset", 0))

        filters = {}
        if severity:
            filters["severity"] = severity
        if status:
            filters["status"] = status
        if user_id:
            filters["user_id"] = user_id

        logger.info(f"Fetching alerts â€” severity={severity}, status={status}, user={user_id}")

        alerts = fb.get_alerts(filters=filters, limit=limit_val, offset=offset_val)

        return jsonify({
            "alerts": alerts,
            "total": len(alerts),
            "limit": limit_val,
            "offset": offset_val,
        }), 200

    except Exception as e:
        logger.error(f"Get alerts error: {e}")
        return jsonify({"error": str(e)}), 500


@alerts_bp.route("/alerts/<alert_id>", methods=["PATCH"])
def update_alert(alert_id):
    """
    Update an alert's status (analyst workflow) in Firestore.
    
    Request body:
        {
            "status": "CONFIRMED",
            "analyst_id": "analyst-001",
            "resolution_note": "Confirmed data exfiltration attempt"
        }
    """
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "Missing request body"}), 400

        new_status = data.get("status")
        analyst_id = data.get("analyst_id")
        resolution_note = data.get("resolution_note", "")

        logger.info(f"Updating alert {alert_id} â†’ {new_status} by {analyst_id}")

        updates = {}
        if new_status:
            updates["status"] = new_status
        if analyst_id:
            updates["analyst_id"] = analyst_id
        if resolution_note:
            updates["resolution_note"] = resolution_note

        success = fb.update_alert(alert_id, updates)

        if success:
            return jsonify({
                "status": "ok",
                "alert_id": alert_id,
                "new_status": new_status,
            }), 200
        else:
            return jsonify({"error": "Failed to update â€” Firestore unavailable"}), 503

    except Exception as e:
        logger.error(f"Update alert error: {e}")
        return jsonify({"error": str(e)}), 500
