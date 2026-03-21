"""
INDRA — Flask Entry Point
Registers all blueprints, initializes Firebase, loads ML models on startup.
WebSocket server via flask-socketio for real-time event ingestion.
"""

from flask import Flask
from flask_cors import CORS
from flask_socketio import SocketIO, emit, disconnect
from flask_apscheduler import APScheduler
from dotenv import load_dotenv
import os
import hashlib

# Load environment variables
load_dotenv()

# Global SocketIO instance
socketio = SocketIO()

# Store connected orgs: { sid: { org_id, api_key_hash } }
connected_clients = {}

# Global reference to loaded ML model (if available)
loaded_model = None


def create_app():
    """Application factory — creates and configures the Flask app."""
    global loaded_model

    app = Flask(__name__)
    app.config.from_object("config.Config")

    # Enable CORS for React dev server
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize SocketIO
    socketio.init_app(app, cors_allowed_origins="*", async_mode="eventlet")

    # Initialize Firebase on startup
    from utils.firebase_client import _get_firestore, is_initialized
    with app.app_context():
        db = _get_firestore()
        if is_initialized():
            app.logger.info("✅ Firebase Firestore connected successfully")
        else:
            app.logger.warning("⚠️ Firebase Firestore not connected — running in offline mode")

    # Try to load pre-trained Isolation Forest model
    try:
        from models.isolation_forest import load as load_if_model
        model_path = os.path.join(os.path.dirname(__file__), "models", "saved", "isolation_forest.pkl")
        if os.path.exists(model_path):
            loaded_model = load_if_model(model_path)
            app.logger.info("✅ Isolation Forest model loaded from disk")
        else:
            app.logger.info("ℹ️ No pre-trained model found — will train on first data upload")
    except Exception as e:
        app.logger.warning(f"⚠️ Could not load Isolation Forest model: {e}")

    # Register blueprints
    from routes.ingest import ingest_bp
    from routes.analyze import analyze_bp
    from routes.alerts import alerts_bp
    from routes.users import users_bp
    from routes.org import org_bp

    app.register_blueprint(ingest_bp, url_prefix="/api")
    app.register_blueprint(analyze_bp, url_prefix="/api")
    app.register_blueprint(alerts_bp, url_prefix="/api")
    app.register_blueprint(users_bp, url_prefix="/api")
    app.register_blueprint(org_bp, url_prefix="/api")

    # Health check
    @app.route("/api/health", methods=["GET"])
    def health():
        return {
            "status": "ok",
            "service": "INDRA",
            "firebase": is_initialized(),
            "model_loaded": loaded_model is not None,
            "connected_clients": len(connected_clients),
            "project_id": os.getenv("FIREBASE_PROJECT_ID", "not-set"),
        }

    # Configure APScheduler for Tier 2 analysis
    scheduler = APScheduler()
    scheduler.init_app(app)

    @scheduler.task("interval", id="tier2_analysis", seconds=int(os.getenv("TIER2_INTERVAL_SECONDS", "300")))
    def tier2_analysis_job():
        """Run Tier 2 deep analysis every 5 minutes."""
        with app.app_context():
            app.logger.info("⏰ Tier 2 analysis cycle triggered (placeholder)")
            # TODO: Run autoencoder + DBSCAN + XGBoost on flagged users

    scheduler.start()

    return app


# ——— WebSocket Event Handlers ————————————————————————————————————————

@socketio.on("connect")
def handle_connect():
    """Client connected — waiting for authentication."""
    from flask import request
    print(f"🔌 WebSocket client connected: {request.sid}")


@socketio.on("disconnect")
def handle_disconnect():
    """Client disconnected — clean up."""
    from flask import request
    sid = request.sid
    if sid in connected_clients:
        org_info = connected_clients.pop(sid)
        print(f"🔌 WebSocket client disconnected: {org_info.get('org_id', 'unknown')}")
    else:
        print(f"🔌 WebSocket client disconnected: {sid}")


@socketio.on("authenticate")
def handle_authenticate(data):
    """
    Authenticate a connecting client with their API key.
    Expected data: { "api_key": "sk_live_..." }
    """
    from flask import request
    api_key = data.get("api_key", "")

    if not api_key:
        emit("auth_error", {"error": "No API key provided"})
        disconnect()
        return

    # For demo: accept any key starting with "sk_live_"
    # In production: validate against Firestore hash
    if api_key.startswith("sk_live_"):
        api_key_hash = hashlib.sha256(api_key.encode()).hexdigest()
        connected_clients[request.sid] = {
            "org_id": "demo_org",
            "api_key_hash": api_key_hash,
            "authenticated": True,
        }
        emit("auth_success", {"message": "Authenticated successfully", "org_id": "demo_org"})
        print(f"✅ Client authenticated: {request.sid}")
    else:
        emit("auth_error", {"error": "Invalid API key format"})
        disconnect()


@socketio.on("event_stream")
def handle_event(data):
    """
    Process an incoming event from a connected client.
    Runs through the Tier 1 pipeline and returns the score.
    """
    from flask import request
    sid = request.sid

    # Check authentication
    if sid not in connected_clients or not connected_clients[sid].get("authenticated"):
        emit("error", {"error": "Not authenticated"})
        return

    # Process the event through the ingest pipeline
    try:
        from routes.ingest import process_single_event
        result = process_single_event(data)
        emit("event_scored", result)

        # If anomalous, broadcast to all dashboard listeners
        if result.get("anomaly_score", 0) > 0.5:
            socketio.emit("new_alert", result, broadcast=True)

    except Exception as e:
        emit("error", {"error": str(e)})


# ——— Main Entry Point ————————————————————————————————————————————————

if __name__ == "__main__":
    app = create_app()
    print("\n" + "=" * 60)
    print("  INDRA — Intelligent Network Defense and Risk Analysis")
    print("  Backend server starting on port 5000")
    print("  WebSocket: enabled")
    print("  Scheduler: Tier 2 analysis every 5 minutes")
    print("=" * 60 + "\n")
    socketio.run(app, debug=True, host="0.0.0.0", port=5000)
