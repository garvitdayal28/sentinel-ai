"""
SENTINEL-AI — MITRE ATT&CK Mapper
Static lookup table mapping detected behaviors to MITRE ATT&CK technique IDs.
"""

from utils.logger import get_logger

logger = get_logger(__name__)

# MITRE ATT&CK technique mappings (from PRD Section 9.2)
MITRE_MAPPING = {
    "bulk_download": {
        "id": "T1005",
        "name": "Data from Local System",
        "tactic": "Collection",
        "description": "Adversary collects data from the local system.",
    },
    "network_share_access": {
        "id": "T1039",
        "name": "Data from Network Shared Drive",
        "tactic": "Collection",
        "description": "Adversary accesses unusual network shares.",
    },
    "impossible_travel": {
        "id": "T1078",
        "name": "Valid Accounts",
        "tactic": "Defense Evasion, Persistence, Privilege Escalation",
        "description": "Credential anomaly indicating compromised account.",
    },
    "credential_anomaly": {
        "id": "T1078",
        "name": "Valid Accounts",
        "tactic": "Defense Evasion, Persistence, Privilege Escalation",
        "description": "Credential usage anomaly indicating compromised account.",
    },
    "usb_connected": {
        "id": "T1052",
        "name": "Exfiltration Over Physical Medium",
        "tactic": "Exfiltration",
        "description": "Unauthorized USB device detected.",
    },
    "off_hours_access": {
        "id": "T1078.002",
        "name": "Domain Accounts",
        "tactic": "Defense Evasion, Persistence",
        "description": "Suspicious off-hours access pattern.",
    },
    "lateral_movement": {
        "id": "T1021",
        "name": "Remote Services",
        "tactic": "Lateral Movement",
        "description": "Movement to unfamiliar systems.",
    },
    "large_external_email": {
        "id": "T1048",
        "name": "Exfiltration Over Alternative Protocol",
        "tactic": "Exfiltration",
        "description": "Large attachment sent to external domain.",
    },
}


def map_behaviors_to_mitre(detected_behaviors: list) -> list:
    """
    Map list of detected behavior strings to MITRE ATT&CK techniques.
    Returns list of technique dicts.
    """
    techniques = []
    for behavior in detected_behaviors:
        if behavior in MITRE_MAPPING:
            techniques.append(MITRE_MAPPING[behavior])
            logger.info(f"Mapped '{behavior}' → {MITRE_MAPPING[behavior]['id']}")
        else:
            logger.warning(f"No MITRE mapping found for behavior: {behavior}")

    # Deduplicate by technique ID
    seen_ids = set()
    unique_techniques = []
    for t in techniques:
        if t["id"] not in seen_ids:
            seen_ids.add(t["id"])
            unique_techniques.append(t)

    return unique_techniques


def get_technique_by_id(technique_id: str) -> dict:
    """Look up a MITRE technique by its ID."""
    for behavior, tech in MITRE_MAPPING.items():
        if tech["id"] == technique_id:
            return tech
    return None
