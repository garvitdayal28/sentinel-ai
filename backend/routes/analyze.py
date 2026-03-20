"""
INDRA â€” Analyze Route
POST /api/analyze â€” Triggers manual Tier 2 deep analysis cycle.
"""

from flask import Blueprint, request, jsonify
from utils.logger import get_logger

logger = get_logger(__name__)

analyze_bp = Blueprint("analyze", __name__)


@analyze_bp.route("/analyze", methods=["POST"])
def trigger_analysis():
    """
    Manually trigger a Tier 2 deep analysis cycle.
    Runs Autoencoder, DBSCAN, and XGBoost on aggregated user data.
    
    Request body (optional):
        {
            "user_ids": ["USR-0006", "USR-0010"],  // Specific users, or empty for all flagged
            "force_all": false
        }
    
    Response:
        {
            "status": "ok",
            "users_analyzed": 2,
            "alerts_generated": 1,
            "results": [...]
        }
    """
    try:
        data = request.get_json() or {}
        user_ids = data.get("user_ids", [])
        force_all = data.get("force_all", False)

        logger.info(f"Manual analysis triggered â€” users: {user_ids or 'all flagged'}")

        # TODO: Run Tier 2 analysis pipeline
        # 1. Aggregate daily features for target users
        # 2. Run Autoencoder scoring
        # 3. Run DBSCAN clustering check
        # 4. Run XGBoost ensemble scoring
        # 5. Generate alerts for high-risk users

        return jsonify({
            "status": "ok",
            "users_analyzed": len(user_ids) if user_ids else 0,
            "alerts_generated": 0,
            "results": [],
        }), 200

    except Exception as e:
        logger.error(f"Analysis error: {e}")
        return jsonify({"error": str(e)}), 500
