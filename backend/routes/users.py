"""
INDRA â€” Users Route
GET /api/users       â€” List all users from Firestore
GET /api/user/<id>   â€” Full user profile with baseline + risk history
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
        department  â€” Filter by department
        limit       â€” Max results (default 50)
    """
    try:
        department = request.args.get("department")
        limit_val = int(request.args.get("limit", 50))

        logger.info(f"Fetching users â€” dept={department}")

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
    Full user profile from Firestore including baseline and risk history.
    """
    try:
        logger.info(f"Fetching profile for user {user_id}")

        profile = fb.get_user_profile(user_id)
        risk_history = fb.get_risk_history(user_id, limit=30)

        return jsonify({
            "user_id": user_id,
            "profile": profile,
            "baseline": profile.get("baseline", {}),
            "risk_history": risk_history,
            "recent_events": [],  # TODO: Fetch from events collection
            "linked_alerts": [],  # TODO: Query alerts by user_id
        }), 200

    except Exception as e:
        logger.error(f"Get user profile error: {e}")
        return jsonify({"error": str(e)}), 500
