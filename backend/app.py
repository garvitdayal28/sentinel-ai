"""
SENTINEL-AI — Flask Entry Point
Registers all blueprints, initializes Firebase, loads ML models on startup.
"""

from flask import Flask
from flask_cors import CORS
from dotenv import load_dotenv
import os

# Load environment variables
load_dotenv()

def create_app():
    """Application factory — creates and configures the Flask app."""
    app = Flask(__name__)
    app.config.from_object("config.Config")

    # Enable CORS for React dev server
    CORS(app, resources={r"/api/*": {"origins": "*"}})

    # Initialize Firebase on startup
    from utils.firebase_client import _get_firestore, is_initialized
    with app.app_context():
        db = _get_firestore()
        if is_initialized():
            app.logger.info("✅ Firebase Firestore connected successfully")
        else:
            app.logger.warning("⚠️ Firebase Firestore not connected — running in offline mode")

    # Register blueprints
    from routes.ingest import ingest_bp
    from routes.analyze import analyze_bp
    from routes.alerts import alerts_bp
    from routes.users import users_bp

    app.register_blueprint(ingest_bp, url_prefix="/api")
    app.register_blueprint(analyze_bp, url_prefix="/api")
    app.register_blueprint(alerts_bp, url_prefix="/api")
    app.register_blueprint(users_bp, url_prefix="/api")

    # Health check
    @app.route("/api/health", methods=["GET"])
    def health():
        return {
            "status": "ok",
            "service": "SENTINEL-AI",
            "firebase": is_initialized(),
            "project_id": os.getenv("FIREBASE_PROJECT_ID", "not-set"),
        }

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True, host="0.0.0.0", port=5000)
