"""
INDRA â€” Severity Router
Routes risk score â†’ LOW / MEDIUM / CRITICAL with modifier escalation rules.
"""

from utils.logger import get_logger

logger = get_logger(__name__)

# Default thresholds (can be overridden from config)
THRESHOLDS = {
    "LOW": 0.4,
    "MEDIUM": 0.7,
    "CRITICAL": 1.0,
}

SEVERITY_LEVELS = ["LOW", "MEDIUM", "CRITICAL"]


def classify_severity(risk_score: float, thresholds: dict = None) -> str:
    """Map a risk score (0.0â€“1.0) to a severity tier."""
    t = thresholds or THRESHOLDS
    if risk_score >= t["MEDIUM"]:
        return "CRITICAL"
    elif risk_score >= t["LOW"]:
        return "MEDIUM"
    else:
        return "LOW"


def apply_modifiers(
    severity: str,
    resignation_flag: bool = False,
    clearance_mismatch_flag: bool = False,
    mitre_technique_count: int = 0,
) -> str:
    """
    Apply escalation modifiers per PRD Section 9.3:
    - Resignation notice â†’ escalate one level
    - Clearance mismatch â†’ escalate to CRITICAL regardless
    - Multiple MITRE techniques â†’ escalate one level
    """
    current_idx = SEVERITY_LEVELS.index(severity)

    # Clearance mismatch always escalates to CRITICAL
    if clearance_mismatch_flag:
        logger.info(f"Severity escalated to CRITICAL (clearance mismatch)")
        return "CRITICAL"

    # Resignation notice â†’ escalate one level
    if resignation_flag and current_idx < len(SEVERITY_LEVELS) - 1:
        current_idx += 1
        logger.info(f"Severity escalated by one level (resignation flag)")

    # Multiple MITRE techniques â†’ escalate one level
    if mitre_technique_count > 1 and current_idx < len(SEVERITY_LEVELS) - 1:
        current_idx += 1
        logger.info(f"Severity escalated by one level ({mitre_technique_count} MITRE techniques)")

    return SEVERITY_LEVELS[current_idx]


def route_alert(
    risk_score: float,
    resignation_flag: bool = False,
    clearance_mismatch_flag: bool = False,
    mitre_technique_count: int = 0,
    thresholds: dict = None,
) -> str:
    """Full severity routing: classify + apply modifiers."""
    base_severity = classify_severity(risk_score, thresholds)
    final_severity = apply_modifiers(
        base_severity,
        resignation_flag=resignation_flag,
        clearance_mismatch_flag=clearance_mismatch_flag,
        mitre_technique_count=mitre_technique_count,
    )
    logger.info(f"Risk {risk_score:.2f} â†’ {base_severity} â†’ {final_severity}")
    return final_severity
