"""
INDRA â€” Firebase Client
Firestore read/write helper functions for alerts, users, events, and config.
"""

import os
from utils.logger import get_logger

logger = get_logger(__name__)

# Firebase Admin SDK (lazy initialization)
_db = None
_initialized = False


def _get_firestore():
    """Lazy-initialize Firestore client using service account from .env."""
    global _db, _initialized
    if _db is not None:
        return _db

    try:
        import firebase_admin
        from firebase_admin import credentials, firestore

        if not firebase_admin._apps:
            cred = credentials.Certificate({
                "type": os.getenv("FIREBASE_TYPE", "service_account"),
                "project_id": os.getenv("FIREBASE_PROJECT_ID", ""),
                "private_key_id": os.getenv("FIREBASE_PRIVATE_KEY_ID", ""),
                "private_key": os.getenv("FIREBASE_PRIVATE_KEY", "").replace("\\n", "\n"),
                "client_email": os.getenv("FIREBASE_CLIENT_EMAIL", ""),
                "client_id": os.getenv("FIREBASE_CLIENT_ID", ""),
                "auth_uri": os.getenv("FIREBASE_AUTH_URI", "https://accounts.google.com/o/oauth2/auth"),
                "token_uri": os.getenv("FIREBASE_TOKEN_URI", "https://oauth2.googleapis.com/token"),
                "auth_provider_x509_cert_url": os.getenv("FIREBASE_AUTH_PROVIDER_CERT_URL", "https://www.googleapis.com/oauth2/v1/certs"),
                "client_x509_cert_url": os.getenv("FIREBASE_CLIENT_CERT_URL", ""),
                "universe_domain": os.getenv("FIREBASE_UNIVERSE_DOMAIN", "googleapis.com"),
            })
            firebase_admin.initialize_app(cred)
            logger.info(f"Firebase Admin SDK initialized for project: {os.getenv('FIREBASE_PROJECT_ID')}")

        _db = firestore.client()
        _initialized = True
        logger.info("Firestore client initialized successfully")
        return _db

    except Exception as e:
        logger.error(f"Failed to initialize Firestore: {e}")
        return None


def is_initialized() -> bool:
    """Check if Firebase has been initialized."""
    return _initialized


# â”€â”€â”€ Alerts â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def write_alert(alert: dict) -> str:
    """Write an alert document to Firestore. Returns the alert ID."""
    db = _get_firestore()
    if db is None:
        logger.warning("Firestore unavailable â€” alert not persisted")
        return alert.get("alert_id", "")

    doc_ref = db.collection("alerts").document(alert.get("alert_id"))
    doc_ref.set(alert)
    logger.info(f"Alert {alert.get('alert_id')} written to Firestore")
    return alert.get("alert_id", "")


def get_alerts(filters: dict = None, limit: int = 50, offset: int = 0) -> list:
    """Read alerts from Firestore with optional filters."""
    db = _get_firestore()
    if db is None:
        return []

    query = db.collection("alerts")
    if filters:
        if "severity" in filters and filters["severity"]:
            query = query.where("severity", "==", filters["severity"])
        if "status" in filters and filters["status"]:
            query = query.where("status", "==", filters["status"])
        if "user_id" in filters and filters["user_id"]:
            query = query.where("user_id", "==", filters["user_id"])

    query = query.order_by("timestamp", direction="DESCENDING")
    query = query.limit(limit).offset(offset)

    docs = list(query.stream())
    return [{"id": doc.id, **doc.to_dict()} for doc in docs]


def update_alert(alert_id: str, updates: dict) -> bool:
    """Update specific fields on an alert document."""
    db = _get_firestore()
    if db is None:
        return False

    doc_ref = db.collection("alerts").document(alert_id)
    doc_ref.update(updates)
    logger.info(f"Alert {alert_id} updated with {list(updates.keys())}")
    return True


# â”€â”€â”€ Users â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def write_user_profile(user_id: str, profile: dict) -> None:
    """Write or update a user profile in Firestore."""
    db = _get_firestore()
    if db is None:
        return

    doc_ref = db.collection("users").document(user_id)
    doc_ref.set(profile, merge=True)
    logger.info(f"User profile {user_id} written to Firestore")


def get_user_profile(user_id: str) -> dict:
    """Read a user profile from Firestore."""
    db = _get_firestore()
    if db is None:
        return {}

    doc = db.collection("users").document(user_id).get()
    return doc.to_dict() if doc.exists else {}


def get_all_users(limit: int = 100) -> list:
    """Read all user profiles."""
    db = _get_firestore()
    if db is None:
        return []

    query = db.collection("users").limit(limit)
    return [{"id": doc.id, **doc.to_dict()} for doc in query.stream()]


# â”€â”€â”€ Risk History â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def append_risk_score(user_id: str, date: str, score: float) -> None:
    """Append a risk score entry to a user's risk history subcollection."""
    db = _get_firestore()
    if db is None:
        return

    db.collection("users").document(user_id).collection("risk_history").add({
        "date": date,
        "score": score,
    })


def get_risk_history(user_id: str, limit: int = 30) -> list:
    """Get recent risk history for a user."""
    db = _get_firestore()
    if db is None:
        return []

    query = (
        db.collection("users").document(user_id).collection("risk_history")
        .order_by("date", direction="DESCENDING")
        .limit(limit)
    )
    return [doc.to_dict() for doc in query.stream()]


# â”€â”€â”€ Organization Config â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def get_org_config(org_id: str = "default") -> dict:
    """Read organization configuration from Firestore."""
    db = _get_firestore()
    if db is None:
        return {}

    doc = db.collection("organizations").document(org_id).get()
    return doc.to_dict() if doc.exists else {}


def update_org_config(org_id: str, config: dict) -> bool:
    """Update organization configuration."""
    db = _get_firestore()
    if db is None:
        return False

    db.collection("organizations").document(org_id).set(config, merge=True)
    logger.info(f"Org config {org_id} updated")
    return True
