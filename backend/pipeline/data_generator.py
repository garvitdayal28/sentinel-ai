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


# â”€â”€â”€ Constants â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

DEPARTMENTS = ["Engineering", "Research", "Finance", "HR", "IT", "Security", "Executive"]
CLEARANCE_LEVELS = [1, 2, 3, 4, 5]  # 1 = lowest, 5 = highest (classified)
AUTH_METHODS = ["password", "MFA", "biometric", "SSO"]
RESOURCE_TYPES = ["file", "database", "application", "network"]
ZONES = ["lobby", "office_floor", "server_room", "lab", "executive_suite", "scif"]
CITIES = ["Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai"]
EVENT_TYPES = ["login", "file_access", "db_query", "network", "physical"]

NUM_USERS = 50
NUM_DAYS = 30
EVENTS_PER_USER_PER_DAY = 15


# â”€â”€â”€ User Profile Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def generate_user_roster(num_users: int = NUM_USERS) -> pd.DataFrame:
    """Generate a roster of fake employees with departments and clearance levels."""
    users = []
    for i in range(num_users):
        user = {
            "user_id": f"USR-{i+1:04d}",
            "name": f"Employee_{i+1}",
            "department": random.choice(DEPARTMENTS),
            "clearance_level": random.choice(CLEARANCE_LEVELS),
            "employment_status": "active",
            "resignation_notice": False,
            "recent_performance_flag": random.choice([True, False]),
        }
        users.append(user)

    # Plant anomaly: mark 2 users with resignation notice
    users[5]["resignation_notice"] = True
    users[22]["resignation_notice"] = True

    return pd.DataFrame(users)


# â”€â”€â”€ Login Log Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def generate_login_logs(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate synthetic login records for all users."""
    records = []
    base_date = datetime.utcnow() - timedelta(days=num_days)

    for _, user in users_df.iterrows():
        for day in range(num_days):
            num_logins = random.randint(1, 4)
            for _ in range(num_logins):
                hour = random.gauss(9, 2)  # Normal work hours centered at 9 AM
                hour = max(0, min(23, int(hour)))
                ts = base_date + timedelta(days=day, hours=hour, minutes=random.randint(0, 59))

                records.append({
                    "user_id": user["user_id"],
                    "timestamp": ts.isoformat(),
                    "source_ip": f"192.168.{random.randint(1, 10)}.{random.randint(1, 254)}",
                    "geolocation": random.choice(CITIES),
                    "device_id": f"DEV-{user['user_id']}-{random.randint(1, 3):02d}",
                    "auth_method": random.choice(AUTH_METHODS),
                    "success": random.choices([True, False], weights=[0.95, 0.05])[0],
                    "is_vpn": random.choices([True, False], weights=[0.2, 0.8])[0],
                })

    return pd.DataFrame(records)


# â”€â”€â”€ Access Log Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def generate_access_logs(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate file/database/application access logs."""
    records = []
    base_date = datetime.utcnow() - timedelta(days=num_days)

    for _, user in users_df.iterrows():
        for day in range(num_days):
            num_events = random.randint(5, EVENTS_PER_USER_PER_DAY)
            for _ in range(num_events):
                hour = random.gauss(10, 3)
                hour = max(0, min(23, int(hour)))
                ts = base_date + timedelta(days=day, hours=hour, minutes=random.randint(0, 59))

                records.append({
                    "user_id": user["user_id"],
                    "timestamp": ts.isoformat(),
                    "resource_id": f"RES-{random.randint(1, 200):04d}",
                    "resource_type": random.choice(RESOURCE_TYPES),
                    "action": random.choice(["read", "write", "delete", "execute"]),
                    "data_volume_bytes": int(np.random.exponential(50000)),
                })

    return pd.DataFrame(records)


# â”€â”€â”€ Communication Metadata Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def generate_comm_metadata(users_df: pd.DataFrame, num_days: int = NUM_DAYS) -> pd.DataFrame:
    """Generate communication metadata (never content â€” headers/metadata only)."""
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


# â”€â”€â”€ Physical Access Log Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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


# â”€â”€â”€ Anomaly Scenario Planter â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def plant_anomalies(login_df: pd.DataFrame, access_df: pd.DataFrame, users_df: pd.DataFrame) -> tuple:
    """
    Inject 3-4 clear anomaly scenarios into the generated data:
    1. Bulk downloader (USR-0006 â€” resigned, mass file access)
    2. Impossible travel (USR-0010 â€” login from Delhi then Mumbai within 30 min)
    3. Clearance mismatch (USR-0015 â€” clearance 1 accessing clearance 5 resources)
    4. Off-hours exfiltration (USR-0023 â€” resigned, 2 AM bulk access)
    """
    # TODO: Implement anomaly injection logic
    return login_df, access_df


# â”€â”€â”€ Main Generator â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

def generate_all_data(output_dir: str = None) -> dict:
    """Generate all synthetic datasets and save to CSV."""
    if output_dir is None:
        output_dir = os.path.join(os.path.dirname(__file__), "..", "data", "raw")
    os.makedirs(output_dir, exist_ok=True)

    users_df = generate_user_roster()
    login_df = generate_login_logs(users_df)
    access_df = generate_access_logs(users_df)
    comm_df = generate_comm_metadata(users_df)
    physical_df = generate_physical_logs(users_df)

    # Plant anomalies
    login_df, access_df = plant_anomalies(login_df, access_df, users_df)

    # Save
    users_df.to_csv(os.path.join(output_dir, "hr_data.csv"), index=False)
    login_df.to_csv(os.path.join(output_dir, "login_logs.csv"), index=False)
    access_df.to_csv(os.path.join(output_dir, "access_logs.csv"), index=False)
    comm_df.to_csv(os.path.join(output_dir, "comm_metadata.csv"), index=False)
    physical_df.to_csv(os.path.join(output_dir, "physical_logs.csv"), index=False)

    return {
        "hr_data": users_df,
        "login_logs": login_df,
        "access_logs": access_df,
        "comm_metadata": comm_df,
        "physical_logs": physical_df,
    }


if __name__ == "__main__":
    data = generate_all_data()
    for name, df in data.items():
        print(f"  {name}: {len(df)} records")
    print("âœ… Synthetic data generated successfully.")
