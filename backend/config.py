"""
SENTINEL-AI — Configuration
Loads environment variables and exports Firebase config + risk thresholds.
"""

import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    """Flask configuration loaded from .env"""

    # Flask
    SECRET_KEY = os.getenv("SECRET_KEY", "sentinel-ai-dev-key")
    DEBUG = os.getenv("FLASK_DEBUG", "True").lower() == "true"

    # Firebase
    FIREBASE_PROJECT_ID = os.getenv("FIREBASE_PROJECT_ID", "")
    FIREBASE_PRIVATE_KEY_ID = os.getenv("FIREBASE_PRIVATE_KEY_ID", "")
    FIREBASE_PRIVATE_KEY = os.getenv("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n")
    FIREBASE_CLIENT_EMAIL = os.getenv("FIREBASE_CLIENT_EMAIL", "")
    FIREBASE_CLIENT_ID = os.getenv("FIREBASE_CLIENT_ID", "")
    FIREBASE_AUTH_URI = os.getenv("FIREBASE_AUTH_URI", "https://accounts.google.com/o/oauth2/auth")
    FIREBASE_TOKEN_URI = os.getenv("FIREBASE_TOKEN_URI", "https://oauth2.googleapis.com/token")
    FIREBASE_AUTH_PROVIDER_CERT_URL = os.getenv("FIREBASE_AUTH_PROVIDER_CERT_URL", "https://www.googleapis.com/oauth2/v1/certs")
    FIREBASE_CLIENT_CERT_URL = os.getenv("FIREBASE_CLIENT_CERT_URL", "")
    FIREBASE_UNIVERSE_DOMAIN = os.getenv("FIREBASE_UNIVERSE_DOMAIN", "googleapis.com")

    # Risk Thresholds
    RISK_THRESHOLD_LOW = float(os.getenv("RISK_THRESHOLD_LOW", "0.4"))
    RISK_THRESHOLD_MEDIUM = float(os.getenv("RISK_THRESHOLD_MEDIUM", "0.7"))
    RISK_THRESHOLD_CRITICAL = float(os.getenv("RISK_THRESHOLD_CRITICAL", "1.0"))

    # Model Configuration
    ISOLATION_FOREST_CONTAMINATION = float(os.getenv("IF_CONTAMINATION", "0.05"))
    ISOLATION_FOREST_ESTIMATORS = int(os.getenv("IF_ESTIMATORS", "200"))
    ONE_CLASS_SVM_NU = float(os.getenv("OC_SVM_NU", "0.05"))
    AUTOENCODER_THRESHOLD_PERCENTILE = float(os.getenv("AE_THRESHOLD_PERCENTILE", "95"))

    # Tier 2 Analysis Interval (seconds)
    TIER2_INTERVAL_SECONDS = int(os.getenv("TIER2_INTERVAL_SECONDS", "300"))

    # Data Paths
    RAW_DATA_DIR = os.path.join(os.path.dirname(__file__), "data", "raw")
    PROCESSED_DATA_DIR = os.path.join(os.path.dirname(__file__), "data", "processed")
    SAVED_MODELS_DIR = os.path.join(os.path.dirname(__file__), "models", "saved")
