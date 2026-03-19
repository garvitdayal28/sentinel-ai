"""
SENTINEL-AI — Constants
Fixed label encodings, threshold values, department lists, and other constants.
"""

# ─── Event Type Encoding (Fixed Label Mapping) ───────────────────────────────
EVENT_TYPE_ENCODING = {
    "login": 0,
    "file_access": 1,
    "db_query": 2,
    "network": 3,
    "physical": 4,
}

# ─── Resource Type Encoding ──────────────────────────────────────────────────
RESOURCE_TYPE_ENCODING = {
    "file": 0,
    "database": 1,
    "application": 2,
    "network": 3,
}

# ─── Auth Method Encoding (Ordinal — higher = stronger) ─────────────────────
AUTH_METHOD_ENCODING = {
    "password": 0,
    "SSO": 1,
    "MFA": 2,
    "biometric": 3,
}

# ─── Departments ─────────────────────────────────────────────────────────────
DEPARTMENTS = [
    "Engineering",
    "Research",
    "Finance",
    "HR",
    "IT",
    "Security",
    "Executive",
]

# ─── Clearance Levels ────────────────────────────────────────────────────────
CLEARANCE_LEVELS = {
    1: "Public",
    2: "Internal",
    3: "Confidential",
    4: "Secret",
    5: "Top Secret",
}

# ─── Default Risk Thresholds ─────────────────────────────────────────────────
DEFAULT_THRESHOLDS = {
    "LOW": 0.4,
    "MEDIUM": 0.7,
    "CRITICAL": 1.0,
}

# ─── Alert Statuses ──────────────────────────────────────────────────────────
ALERT_STATUSES = ["OPEN", "ACKNOWLEDGED", "CONFIRMED", "DISMISSED"]

# ─── Threat Personas ─────────────────────────────────────────────────────────
THREAT_PERSONAS = ["MALICIOUS", "NEGLIGENT", "COMPROMISED"]

# ─── Outlier Caps (Winsorization) ────────────────────────────────────────────
OUTLIER_CAPS = {
    "session_duration_minutes": 960,   # 16 hours
    "failed_auth_attempts": 100,       # Per day
}

# ─── Unknown / Default Values ────────────────────────────────────────────────
UNKNOWN_DEVICE = "UNKNOWN_DEVICE"
DEFAULT_CITY = "Delhi"
DEFAULT_AUTH_METHOD = "password"
