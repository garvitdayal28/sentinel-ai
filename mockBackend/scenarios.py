import random
import uuid
from datetime import datetime
from employees import get_random_employee

class EventGenerator:
    @staticmethod
    def generate_normal_event(user=None):
        if not user:
            user = get_random_employee()
            
        event_types = ["login", "file_access", "db_query", "network", "physical"]
        # Weight event types
        type_weights = [0.1, 0.4, 0.3, 0.1, 0.1]
        event_type = random.choices(event_types, weights=type_weights)[0]
        
        # Resource ID based on typical systems
        resource_id = random.choice(user["typical_systems"])
        
        # Typical data volume with some randomness
        data_volume = int(user["base_data_volume"] * random.uniform(0.1, 1.5))
        
        # IP Address
        ip_parts = [10, 0, 0, random.randint(1, 254)]
        ip_address = ".".join(map(str, ip_parts))
        
        # Geolocation - mostly organization's registered city (let's say Mumbai, India)
        geolocation = "Mumbai, India"
        
        # Device ID
        device_id = f"WS-{user['user_id']}-{random.randint(1, 5)}"
        
        # Hour of Day - mostly within normal hours
        if random.random() < 0.95:
            hour_of_day = random.randint(user["normal_hours"][0], user["normal_hours"][1])
        else:
            hour_of_day = random.randint(0, 23)
            
        return {
            "event_id": str(uuid.uuid4()),
            "user_id": user["user_id"],
            "user_name": user["user_name"],
            "department": user["department"],
            "clearance_level": user["clearance_level"],
            "timestamp": datetime.now().isoformat(),
            "event_type": event_type,
            "resource_id": resource_id,
            "resource_clearance": user["clearance_level"], # Usually matches
            "data_volume": data_volume,
            "ip_address": ip_address,
            "device_id": device_id,
            "hour_of_day": hour_of_day,
            "geolocation": geolocation,
            "resignation_notice": user["resignation_notice"]
        }

    @staticmethod
    def scenario_malicious_insider(user):
        """Persona 1 — The Malicious Insider: Bulk file downloads, unusual hours, etc."""
        # Force unusual hours and high volume
        hour_of_day = (user["normal_hours"][1] + random.randint(1, 4)) % 24
        data_volume = user["base_data_volume"] * 20 # 20x baseline
        
        return {
            "event_id": str(uuid.uuid4()),
            "user_id": user["user_id"],
            "user_name": user["user_name"],
            "department": user["department"],
            "clearance_level": user["clearance_level"],
            "timestamp": datetime.now().isoformat(),
            "event_type": "file_access",
            "resource_id": "SENSITIVE-DATA-VAULT-01", # Unusual resource
            "resource_clearance": 3,
            "data_volume": data_volume,
            "ip_address": "10.0.0.250",
            "device_id": f"WS-{user['user_id']}-UNKNOWN",
            "hour_of_day": hour_of_day,
            "geolocation": "Mumbai, India",
            "resignation_notice": user.get("resignation_notice", False)
        }

    @staticmethod
    def scenario_negligent_insider(user):
        """Persona 2 — The Negligent Insider: Peer access mismatch or repeated login fails."""
        return {
            "event_id": str(uuid.uuid4()),
            "user_id": user["user_id"],
            "user_name": user["user_name"],
            "department": user["department"],
            "clearance_level": user["clearance_level"],
            "timestamp": datetime.now().isoformat(),
            "event_type": "login",
            "resource_id": "UNAUTHORIZED-ADMIN-PORTAL",
            "resource_clearance": 3, # Requires higher clearance
            "data_volume": 0,
            "ip_address": "192.168.1.15", # Non-standard internal network
            "device_id": "PERSONAL-LAPTOP-01",
            "hour_of_day": 14,
            "geolocation": "Mumbai, India",
            "resignation_notice": user["resignation_notice"]
        }

    @staticmethod
    def scenario_compromised_insider(user):
        """Persona 3 — The Compromised Insider: Impossible travel."""
        # Event from a far location
        return {
            "event_id": str(uuid.uuid4()),
            "user_id": user["user_id"],
            "user_name": user["user_name"],
            "department": user["department"],
            "clearance_level": user["clearance_level"],
            "timestamp": datetime.now().isoformat(),
            "event_type": "login",
            "resource_id": "EXTERNAL-LOGIN-GATEWAY",
            "resource_clearance": 1,
            "data_volume": 500,
            "ip_address": "185.23.45.122", # External IP
            "device_id": "UNKNOWN-ANDROID-01",
            "hour_of_day": 3, # Off-hours
            "geolocation": "Saint Petersburg, Russia", # Impossible travel if last seen in Mumbai
            "resignation_notice": user["resignation_notice"]
        }

    @staticmethod
    def scenario_slow_escalator(user):
        """Phase 1: Slow Escalator: Gradual clearance violation to sensitive systems."""
        return {
            "event_id": str(uuid.uuid4()),
            "user_id": user["user_id"],
            "user_name": user["user_name"],
            "department": user["department"],
            "clearance_level": user["clearance_level"],
            "timestamp": datetime.now().isoformat(),
            "event_type": "file_access",
            "resource_id": "RESTRICTED-ARCHIVE-01",
            "resource_clearance": user["clearance_level"] + 1, # Escalated clearance requirement
            "data_volume": user.get("base_data_volume", 1000) * 2,
            "ip_address": "10.0.0.45",
            "device_id": f"WS-{user['user_id']}-1",
            "hour_of_day": 18,
            "geolocation": "Mumbai, India",
            "resignation_notice": user.get("resignation_notice", False)
        }

