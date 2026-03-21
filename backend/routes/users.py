"""
INDRA — Users Route
GET /api/users       — List all users from Firestore
GET /api/user/<id>   — Full user profile with baseline + risk history + alerts + events
"""

from flask import Blueprint, request, jsonify
from utils.logger import get_logger
from utils import firebase_client as fb

logger = get_logger(__name__)

users_bp = Blueprint("users", __name__)


@users_bp.route("/users", methods=["GET"])
def get_users():
    """
    List all users from Firestore with current risk score summary.
    
    Query params:
        department  — Filter by department
        limit       — Max results (default 50)
    """
    try:
        department = request.args.get("department")
        limit_val = int(request.args.get("limit", 50))

        logger.info(f"Fetching users — dept={department}")

        users = fb.get_all_users(limit=limit_val)

        # Optional: filter by department client-side
        if department:
            users = [u for u in users if u.get("department") == department]

        return jsonify({
            "users": users,
            "total": len(users),
        }), 200

    except Exception as e:
        logger.error(f"Get users error: {e}")
        return jsonify({"error": str(e)}), 500


@users_bp.route("/user/<user_id>", methods=["GET"])
def get_user_profile(user_id):
    """
    Full user profile from Firestore including baseline, risk history,
    recent events, and linked alerts.
    """
    try:
        logger.info(f"Fetching profile for user {user_id}")

        profile = fb.get_user_profile(user_id)
        risk_history = fb.get_risk_history(user_id, limit=30)

        # Fetch linked alerts for this user
        linked_alerts = fb.get_alerts(
            filters={"user_id": user_id},
            limit=20,
            offset=0,
        )

        # Fetch recent events for this user
        recent_events = []
        try:
            from utils.firebase_client import _get_firestore
            db = _get_firestore()
            if db:
                events_query = (
                    db.collection("events")
                    .where("user_id", "==", user_id)
                    .order_by("timestamp", direction="DESCENDING")
                    .limit(20)
                )
                recent_events = [
                    {"id": doc.id, **doc.to_dict()}
                    for doc in events_query.stream()
                ]
        except Exception as e:
            logger.warning(f"Could not fetch recent events: {e}")

        return jsonify({
            "user_id": user_id,
            "profile": profile,
            "baseline": profile.get("baseline", {}),
            "risk_history": risk_history,
            "recent_events": recent_events,
            "linked_alerts": linked_alerts,
        }), 200

    except Exception as e:
        logger.error(f"Get user profile error: {e}")
        return jsonify({"error": str(e)}), 500
