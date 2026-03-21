import pandas as pd
import numpy as np
import random
from datetime import datetime, timedelta

def generate_mock_data(num_records=500):
    users = [f"usr_{i:03d}" for i in range(1, 21)]  # 20 users
    resources = {
        "file": ["doc_req", "financial_q3", "source_code"],
        "database": ["customer_db", "employee_db", "prod_db"],
        "application": ["jira", "confluence", "internal_portal"],
        "network": ["vpn_node_1", "vpn_node_2", "proxy_fw"]
    }
    
    locations = ["Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai"]
    auth_methods = ["password", "SSO", "MFA", "biometric"]
    
    records = []
    
    start_time = datetime.now() - timedelta(days=60)
    
    for _ in range(num_records):
        user = random.choice(users)
        
        # Determine if this row is an anomaly (approx 5% chance)
        is_anomaly = random.random() < 0.05
        
        timestamp = start_time + timedelta(
            days=random.randint(0, 59), 
            hours=random.randint(8, 18) if not is_anomaly else random.randint(0, 5), # Anomalies happen at night mostly
            minutes=random.randint(0, 59)
        )
        
        res_type = random.choice(list(resources.keys()))
        resource_id = random.choice(resources[res_type])
        
        event_types = {
            "file": "file_access",
            "database": "db_query",
            "application": "login",
            "network": "network"
        }
        event_type = event_types[res_type]
        
        if is_anomaly:
            location = "Moscow" if random.random() < 0.5 else "Beijing"
            data_vol = random.randint(5000000, 20000000) # large volume
            auth = "password"
            failed_auth = random.randint(3, 10)
            session_dur = random.randint(600, 960)
            device_id = "UNKNOWN_DEVICE"
        else:
            location = random.choice(locations)
            data_vol = random.randint(100, 50000)
            auth = random.choice(auth_methods)
            failed_auth = random.randint(0, 1)
            session_dur = random.randint(10, 240)
            device_id = f"dev_{user}"
            
        records.append({
            "user_id": user,
            "timestamp": timestamp.isoformat() + "Z",
            "resource_id": resource_id,
            "event_type": event_type,
            "geolocation": location,
            "data_volume_bytes": data_vol,
            "device_id": device_id,
            "auth_method": auth,
            "badge_result": "SUCCESS" if not is_anomaly else "NO_RECORD",
            "biometric_result": "SUCCESS" if auth == "biometric" else "NO_RECORD",
            "resource_type": res_type,
            "session_duration_minutes": session_dur,
            "failed_auth_attempts": failed_auth
        })
        
    df = pd.DataFrame(records)
    # sort by time
    df = df.sort_values(by="timestamp").reset_index(drop=True)
    df.to_csv("mock_historical_data.csv", index=False)
    print(f"Generated {num_records} records and saved to mock_historical_data.csv")

if __name__ == "__main__":
    generate_mock_data(1000)
