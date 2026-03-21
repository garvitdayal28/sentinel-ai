"""
INDRA â€” Synthetic Data Generator
Generates realistic login, access, communication, physical, and HR logs
with planted anomaly scenarios for demo/testing.
"""

import pandas as pd
import numpy as np
from datetime import datetime, timedelta
import random
import uuid
import os


# ——— Constants ————————————————————————————————————————————————————————

DEPARTMENTS = ["Research", "IT", "HR", "Admin", "Security", "Finance"]
CLEARANCE_LEVELS = [1, 2, 3]  # 1 = Public, 2 = Internal, 3 = Confidential
AUTH_METHODS = ["password", "MFA", "biometric", "SSO"]
RESOURCE_TYPES = ["file", "database", "application", "network"]
ZONES = ["lobby", "office_floor", "server_room", "lab", "executive_suite", "scif"]
CITIES = ["New Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai"]
EVENT_TYPES = ["login", "file_access", "db_query", "network", "physical"]

# Resources with clearance levels
RESOURCES = {
    # Clearance 1 — Public
    "RES-HR-001": {"name": "hr_portal", "clearance": 1, "type": "application"},
    "RES-FIN-001": {"name": "expense_tracker", "clearance": 1, "type": "application"},
    "RES-ADM-001": {"name": "office_supplies_db", "clearance": 1, "type": "database"},
    "RES-COM-001": {"name": "internal_chat", "clearance": 1, "type": "network"},
    # Clearance 2 — Internal
    "RES-IT-001": {"name": "server_logs", "clearance": 2, "type": "file"},
    "RES-IT-002": {"name": "network_monitoring", "clearance": 2, "type": "application"},
    "RES-SEC-001": {"name": "access_audit_logs", "clearance": 2, "type": "database"},
    "RES-FIN-002": {"name": "payroll_database", "clearance": 2, "type": "database"},
    # Clearance 3 — Confidential
    "RES-RES-001": {"name": "classified_research", "clearance": 3, "type": "file"},
    "RES-RES-002": {"name": "satellite_data", "clearance": 3, "type": "database"},
    "RES-SEC-002": {"name": "threat_intel_feed", "clearance": 3, "type": "network"},
    "RES-RES-003": {"name": "project_brahmos_docs", "clearance": 3, "type": "file"},
}

# PRD Employee Roster — 8 named employees
EMPLOYEE_ROSTER = [
    {"user_id": "EMP001", "name": "Dr. Rajesh Kumar",  "department": "Research",  "clearance_level": 3,
     "typical_hours": (8, 18), "typical_resources": ["RES-RES-001", "RES-RES-002", "RES-RES-003"]},
    {"user_id": "EMP002", "name": "Priya Sharma",      "department": "HR",        "clearance_level": 1,
     "typical_hours": (9, 17), "typical_resources": ["RES-HR-001", "RES-COM-001", "RES-FIN-001"]},
    {"user_id": "EMP003", "name": "Vikram Singh",      "department": "IT",        "clearance_level": 2,
     "typical_hours": (7, 20), "typical_resources": ["RES-IT-001", "RES-IT-002", "RES-SEC-001"]},
    {"user_id": "EMP004", "name": "Anita Desai",       "department": "Finance",   "clearance_level": 1,
     "typical_hours": (9, 18), "typical_resources": ["RES-FIN-001", "RES-FIN-002", "RES-HR-001"]},
    {"user_id": "EMP005", "name": "Suresh Nair",       "department": "Admin",     "clearance_level": 1,
     "typical_hours": (9, 17), "typical_resources": ["RES-ADM-001", "RES-COM-001", "RES-HR-001"]},
    {"user_id": "EMP006", "name": "Kavitha Menon",     "department": "Security",  "clearance_level": 2,
     "typical_hours": (6, 22), "typical_resources": ["RES-SEC-001", "RES-IT-002", "RES-SEC-002"]},
    {"user_id": "EMP007", "name": "Arjun Patel",       "department": "Research",  "clearance_level": 3,
     "typical_hours": (8, 19), "typical_resources": ["RES-RES-001", "RES-RES-003", "RES-IT-001"]},
    {"user_id": "EMP008", "name": "Deepa Iyer",        "department": "IT",        "clearance_level": 2,
     "typical_hours": (8, 20), "typical_resources": ["RES-IT-001", "RES-IT-002", "RES-COM-001"]},
]

NUM_USERS = len(EMPLOYEE_ROSTER) # Derived from the roster
NUM_DAYS = 30
EVENTS_PER_USER_PER_DAY = 15


# ——— User Profile Generator ——————————————————————————————————————————

def generate_user_roster() -> pd.DataFrame:
    """Generate the 8-employee roster from the PRD with named Indian employees."""
    users = []
    for emp in EMPLOYEE_ROSTER:
        users.append({
            "user_id": emp["user_id"],
            "name": emp["name"],
            "department": emp["department"],
            "clearance_level": emp["clearance_level"],
            "employment_status": "active",
            "resignation_notice": False,
            "recent_performance_flag": False,
        })

    # EMP001 (Dr. Rajesh Kumar) has a resignation notice — key for Scenario 1
    users[0]["resignation_notice"] = True

    return pd.DataFrame(users)


# ——— Login Log Generator ——————————————————————————————————————————————

def _get_employee_profile(user_id: str) -> dict:
    """Look up an employee's behavioral profile from the roster."""
    for emp in EMPLOYEE_ROSTER:
        if emp["user_id"] == user_id:
            return emp
    return {"typical_hours": (9, 17), "typical_resources": []}


def generate_login_logs(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate synthetic login records based on each employee's typical hours."""
    records = []
    base_date = datetime.utcnow() - timedelta(days=num_days)

    for _, user in users_df.iterrows():
        profile = _get_employee_profile(user["user_id"])
        start_h, end_h = profile["typical_hours"]
        mid_h = (start_h + end_h) / 2

        for day in range(num_days):
            num_logins = random.randint(1, 4)
            for _ in range(num_logins):
                hour = random.gauss(mid_h, 1.5)
                hour = max(start_h, min(end_h, int(hour)))
                ts = base_date + timedelta(days=day, hours=hour, minutes=random.randint(0, 59))

                records.append({
                    "user_id": user["user_id"],
                    "user_name": user["name"],
                    "department": user["department"],
                    "clearance_level": user["clearance_level"],
                    "timestamp": ts.isoformat(),
                    "event_type": "login",
                    "source_ip": f"192.168.{random.randint(1, 10)}.{random.randint(1, 254)}",
                    "ip_address": f"192.168.{random.randint(1, 10)}.{random.randint(1, 254)}",
                    "geolocation": "New Delhi",
                    "device_id": f"DEV-{user['user_id']}-{random.randint(1, 2):02d}",
                    "auth_method": random.choices(AUTH_METHODS, weights=[0.3, 0.4, 0.2, 0.1])[0],
                    "success": random.choices([True, False], weights=[0.95, 0.05])[0],
                    "is_vpn": random.choices([True, False], weights=[0.15, 0.85])[0],
                    "hour_of_day": hour,
                    "resignation_notice": user["resignation_notice"],
                })

    return pd.DataFrame(records)


# ——— Access Log Generator ————————————————————————————————————————————

def generate_access_logs(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate access logs scoped to each employee's typical resources + clearance."""
    records = []
    base_date = datetime.utcnow() - timedelta(days=num_days)

    for _, user in users_df.iterrows():
        profile = _get_employee_profile(user["user_id"])
        start_h, end_h = profile["typical_hours"]
        mid_h = (start_h + end_h) / 2
        # Only access resources at or below their clearance
        allowed_resources = [
            (rid, r) for rid, r in RESOURCES.items()
            if r["clearance"] <= user["clearance_level"]
        ]
        if not allowed_resources:
            allowed_resources = list(RESOURCES.items())[:3]

        for day in range(num_days):
            num_events = random.randint(5, EVENTS_PER_USER_PER_DAY)
            for _ in range(num_events):
                hour = random.gauss(mid_h, 2)
                hour = max(start_h, min(end_h, int(hour)))
                ts = base_date + timedelta(days=day, hours=hour, minutes=random.randint(0, 59))

                # Prefer typical resources 70% of the time
                if random.random() < 0.7 and profile["typical_resources"]:
                    res_id = random.choice(profile["typical_resources"])
                    res = RESOURCES.get(res_id, {"name": res_id, "clearance": 1, "type": "file"})
                else:
                    res_id, res = random.choice(allowed_resources)

                records.append({
                    "event_id": str(uuid.uuid4()),
                    "user_id": user["user_id"],
                    "user_name": user["name"],
                    "department": user["department"],
                    "clearance_level": user["clearance_level"],
                    "timestamp": ts.isoformat(),
                    "event_type": random.choice(["file_access", "db_query"]),
                    "resource_id": res_id,
                    "resource_clearance": res["clearance"],
                    "data_volume": int(np.random.exponential(50000)),
                    "ip_address": f"192.168.{random.randint(1, 10)}.{random.randint(1, 254)}",
                    "device_id": f"DEV-{user['user_id']}-{random.randint(1, 2):02d}",
                    "hour_of_day": hour,
                    "geolocation": "New Delhi",
                    "resignation_notice": user["resignation_notice"],
                })

    return pd.DataFrame(records)


# ——— Communication Metadata Generator ————————————————————————————————————

def generate_comm_metadata(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate communication metadata (never content — headers/metadata only)."""
    records = []
    base_date = datetime.utcnow() - timedelta(days=num_days)

    for _, user in users_df.iterrows():
        for day in range(num_days):
            num_msgs = random.randint(2, 15)
            for _ in range(num_msgs):
                ts = base_date + timedelta(days=day, hours=random.randint(8, 18), minutes=random.randint(0, 59))

                records.append({
                    "user_id": user["user_id"],
                    "timestamp": ts.isoformat(),
                    "recipient_count": random.randint(1, 10),
                    "attachment_size_bytes": random.choice([0, 0, 0, random.randint(1000, 5000000)]),
                    "external_domain_flag": random.choices([True, False], weights=[0.1, 0.9])[0],
                    "message_frequency": random.randint(1, 30),
                })

    return pd.DataFrame(records)


# ——— Physical Access Log Generator ———————————————————————————————————————

def generate_physical_logs(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate badge/biometric physical access records."""
    records = []
    base_date = datetime.utcnow() - timedelta(days=num_days)

    for _, user in users_df.iterrows():
        for day in range(num_days):
            num_entries = random.randint(2, 6)
            for _ in range(num_entries):
                hour = random.gauss(9, 2)
                hour = max(0, min(23, int(hour)))
                ts = base_date + timedelta(days=day, hours=hour, minutes=random.randint(0, 59))

                records.append({
                    "user_id": user["user_id"],
                    "timestamp": ts.isoformat(),
                    "zone_id": random.choice(ZONES),
                    "zone_clearance_level": random.randint(1, 5),
                    "badge_result": random.choices(["success", "denied"], weights=[0.95, 0.05])[0],
                    "biometric_result": random.choices(["success", "failed", "NO_RECORD"], weights=[0.85, 0.05, 0.1])[0],
                })

    return pd.DataFrame(records)


# ——— Anomaly Scenario Planter ——————————————————————————————————————————

def plant_anomalies(login_df: pd.DataFrame, access_df: pd.DataFrame, users_df: pd.DataFrame) -> tuple:
    """
    Inject 4 anomaly scenarios from the PRD:
    1. Bulk Downloader — EMP001 (Dr. Rajesh Kumar, Research, clearance 3, resigned)
    2. Impossible Travel — EMP003 (Vikram Singh, IT) logs in from Moscow after Delhi
    3. Clearance Violation — EMP002 (Priya Sharma, HR, clearance 1) accesses satellite_data (clearance 3)
    4. Slow Escalator — EMP005 (Suresh Nair, Admin, clearance 1) progressively accesses sensitive systems
    """
    base_date = datetime.utcnow() - timedelta(days=3)  # Plant in recent days
    anomaly_events = []

    # ── Scenario 1: Bulk Downloader ──────────────────────────────────────
    # Dr. Rajesh Kumar downloads classified files at 2am over 3 nights
    for night in range(3):
        ts_base = base_date + timedelta(days=night)
        for i in range(8):  # 8 large downloads per night
            ts = ts_base.replace(hour=2, minute=random.randint(0, 59))
            anomaly_events.append({
                "event_id": str(uuid.uuid4()),
                "user_id": "EMP001",
                "user_name": "Dr. Rajesh Kumar",
                "department": "Research",
                "clearance_level": 3,
                "timestamp": ts.isoformat(),
                "event_type": "file_access",
                "resource_id": random.choice(["RES-RES-001", "RES-RES-002", "RES-RES-003"]),
                "resource_clearance": 3,
                "data_volume": random.randint(50_000_000, 200_000_000),  # 50-200 MB
                "ip_address": "192.168.1.15",
                "device_id": "DEV-EMP001-01",
                "hour_of_day": 2,
                "geolocation": "New Delhi",
                "resignation_notice": True,
                "_scenario": "bulk_downloader",
            })

    # ── Scenario 2: Impossible Travel ────────────────────────────────────
    # Vikram Singh logs in from New Delhi, then 15 min later from Moscow
    ts_delhi = base_date.replace(hour=10, minute=30)
    ts_moscow = base_date.replace(hour=10, minute=45)  # 15 min later

    # Normal Delhi login
    anomaly_events.append({
        "event_id": str(uuid.uuid4()),
        "user_id": "EMP003",
        "user_name": "Vikram Singh",
        "department": "IT",
        "clearance_level": 2,
        "timestamp": ts_delhi.isoformat(),
        "event_type": "login",
        "resource_id": "RES-IT-001", # Placeholder, login events don't have resource_id
        "resource_clearance": 2,
        "data_volume": 0,
        "ip_address": "192.168.5.42",
        "device_id": "DEV-EMP003-01",
        "hour_of_day": 10,
        "geolocation": "New Delhi",
        "resignation_notice": False,
        "_scenario": "impossible_travel",
    })
    # Moscow login 15 min later
    anomaly_events.append({
        "event_id": str(uuid.uuid4()),
        "user_id": "EMP003",
        "user_name": "Vikram Singh",
        "department": "IT",
        "clearance_level": 2,
        "timestamp": ts_moscow.isoformat(),
        "event_type": "login",
        "resource_id": "RES-IT-002", # Placeholder
        "resource_clearance": 2,
        "data_volume": 0,
        "ip_address": "85.143.220.71",  # Foreign IP
        "device_id": "DEV-UNKNOWN-99",  # Unknown device
        "hour_of_day": 10,
        "geolocation": "Moscow, Russia",
        "resignation_notice": False,
        "_scenario": "impossible_travel",
    })

    # ── Scenario 3: Clearance Violation ──────────────────────────────────
    # Priya Sharma (HR, clearance 1) queries satellite_data (clearance 3)
    for i in range(5):  # 5 violation events over 2 days
        ts = base_date + timedelta(days=i % 2, hours=random.randint(10, 16), minutes=random.randint(0, 59))
        anomaly_events.append({
            "event_id": str(uuid.uuid4()),
            "user_id": "EMP002",
            "user_name": "Priya Sharma",
            "department": "HR",
            "clearance_level": 1,
            "timestamp": ts.isoformat(),
            "event_type": "db_query",
            "resource_id": "RES-RES-002",  # satellite_data
            "resource_clearance": 3,
            "data_volume": random.randint(100_000, 500_000),
            "ip_address": "192.168.3.88",
            "device_id": "DEV-EMP002-01",
            "hour_of_day": ts.hour,
            "geolocation": "New Delhi",
            "resignation_notice": False,
            "_scenario": "clearance_violation",
        })

    # ── Scenario 4: Slow Escalator ───────────────────────────────────────
    # Suresh Nair (Admin, clearance 1) gradually accesses higher-clearance resources
    escalation_resources = [
        ("RES-ADM-001", 1),   # Day 1: normal admin stuff
        ("RES-COM-001", 1),   # Day 2: still normal
        ("RES-FIN-002", 2),   # Day 3: payroll (clearance 2) — slight step up
        ("RES-SEC-001", 2),   # Day 4: audit logs (clearance 2)
        ("RES-IT-001", 2),    # Day 5: server logs (clearance 2)
        ("RES-SEC-002", 3),   # Day 6: threat intel (clearance 3!) — escalation
        ("RES-RES-001", 3),   # Day 7: classified research (clearance 3!)
        ("RES-RES-002", 3),   # Day 8: satellite data (clearance 3!)
    ]
    for day_idx, (res_id, res_clearance) in enumerate(escalation_resources):
        ts = base_date + timedelta(days=day_idx, hours=random.randint(9, 16), minutes=random.randint(0, 59))
        anomaly_events.append({
            "event_id": str(uuid.uuid4()),
            "user_id": "EMP005",
            "user_name": "Suresh Nair",
            "department": "Admin",
            "clearance_level": 1,
            "timestamp": ts.isoformat(),
            "event_type": "file_access" if res_clearance >= 2 else "db_query",
            "resource_id": res_id,
            "resource_clearance": res_clearance,
            "data_volume": random.randint(10_000, 100_000) * res_clearance,
            "ip_address": "192.168.2.201",
            "device_id": "DEV-EMP005-01",
            "hour_of_day": ts.hour,
            "geolocation": "New Delhi",
            "resignation_notice": False,
            "_scenario": "slow_escalator",
        })

    # Merge anomaly events into the access log
    anomaly_df = pd.DataFrame(anomaly_events)
    
    # Separate login anomalies from access anomalies
    login_anomaly_df = anomaly_df[anomaly_df["event_type"] == "login"].drop(columns=["resource_id", "resource_clearance", "data_volume"])
    access_anomaly_df = anomaly_df[anomaly_df["event_type"] != "login"]

    # Ensure all columns are present in login_anomaly_df before concat
    # Add missing columns to login_anomaly_df with default values
    for col in login_df.columns:
        if col not in login_anomaly_df.columns:
            login_anomaly_df[col] = None
    
    # Ensure all columns are present in access_anomaly_df before concat
    for col in access_df.columns:
        if col not in access_anomaly_df.columns:
            access_anomaly_df[col] = None

    login_df = pd.concat([login_df, login_anomaly_df[login_df.columns]], ignore_index=True)
    access_df = pd.concat([access_df, access_anomaly_df[access_df.columns]], ignore_index=True)
    
    login_df = login_df.sort_values("timestamp").reset_index(drop=True)
    access_df = access_df.sort_values("timestamp").reset_index(drop=True)

    print(f"  ⚠ Planted {len(anomaly_events)} anomaly events across 4 scenarios")
    return login_df, access_df


# ——— Main Generator ————————————————————————————————————————————————————————

def generate_all_data(output_dir: str = None) -> dict:
    """Generate all synthetic datasets and save to CSV."""
    if output_dir is None:
        output_dir = os.path.join(os.path.dirname(__file__), "..", "data", "raw")
    os.makedirs(output_dir, exist_ok=True)

    print("Generating INDRA synthetic data...")
    users_df = generate_user_roster()
    print(f"  ✓ {len(users_df)} employees in roster")

    login_df = generate_login_logs(users_df)
    print(f"  ✓ {len(login_df)} login records")

    access_df = generate_access_logs(users_df)
    print(f"  ✓ {len(access_df)} access records")

    comm_df = generate_comm_metadata(users_df)
    print(f"  ✓ {len(comm_df)} communication metadata records")

    physical_df = generate_physical_logs(users_df)
    print(f"  ✓ {len(physical_df)} physical access records")

    # Plant anomalies
    login_df, access_df = plant_anomalies(login_df, access_df, users_df)

    # Save
    users_df.to_csv(os.path.join(output_dir, "hr_data.csv"), index=False)
    login_df.to_csv(os.path.join(output_dir, "login_logs.csv"), index=False)
    access_df.to_csv(os.path.join(output_dir, "access_logs.csv"), index=False)
    comm_df.to_csv(os.path.join(output_dir, "comm_metadata.csv"), index=False)
    physical_df.to_csv(os.path.join(output_dir, "physical_logs.csv"), index=False)

    print(f"\n✅ All data saved to {output_dir}")
    return {
        "hr_data": users_df,
        "login_logs": login_df,
        "access_logs": access_df,
        "comm_metadata": comm_df,
        "physical_logs": physical_df,
    }


if __name__ == "__main__":
    data = generate_all_data()
    print("\nSummary:")
    for name, df in data.items():
        print(f"  {name}: {len(df)} records")

    # Verify anomalies were planted
    access = data["access_logs"]
    login = data["login_logs"]

    print(f"\nPlanted anomalies:")
    if "_scenario" in access.columns:
        access_scenarios = access["_scenario"].dropna().value_counts()
        for scenario, count in access_scenarios.items():
            print(f"  Access - {scenario}: {count} events")

    if "_scenario" in login.columns:
        login_scenarios = login["_scenario"].dropna().value_counts()
        for scenario, count in login_scenarios.items():
            print(f"  Login - {scenario}: {count} events")

    print("\n✅ Synthetic data generated successfully.")

