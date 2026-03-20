
import random

# Initial employee roster for simulation
EMPLOYEES = [
    {
        "user_id": "EMP001",
        "user_name": "Garvit Dayal",
        "department": "Security Intelligence",
        "clearance_level": 3,
        "resignation_notice": False,
        "normal_hours": (9, 18),
        "typical_systems": ["SEC-INT-01", "INTEL-DB-MAIN", "FS-CLASSIFIED-01"],
        "base_data_volume": 50000000, # 50 MB
    },
    {
        "user_id": "EMP002",
        "user_name": "Yug",
        "department": "DevOps",
        "clearance_level": 2,
        "resignation_notice": False,
        "normal_hours": (10, 19),
        "typical_systems": ["GIT-PROD-SRV", "CI-CD-PIPELINE", "AWS-S3-MAIN-BUCKET"],
        "base_data_volume": 120000000, # 120 MB
    },
    {
        "user_id": "EMP003",
        "user_name": "Aditya Singh",
        "department": "Research",
        "clearance_level": 3,
        "resignation_notice": False,
        "normal_hours": (9, 17),
        "typical_systems": ["RS-LAB-01", "QUANTUM-SIM-02", "PAPER-REPO-01"],
        "base_data_volume": 250000000, # 250 MB
    },
    {
        "user_id": "EMP004",
        "user_name": "Ananya Sharma",
        "department": "Human Resources",
        "clearance_level": 1,
        "resignation_notice": False,
        "normal_hours": (9, 18),
        "typical_systems": ["HR-PORTAL-MAIN", "PAYROLL-SYS-01"],
        "base_data_volume": 10000000, # 10 MB
    },
    {
        "user_id": "EMP005",
        "user_name": "Rahul Verma",
        "department": "IT Support",
        "clearance_level": 2,
        "resignation_notice": False,
        "normal_hours": (8, 20),
        "typical_systems": ["IT-TICKET-SRV", "LOG-VIEWER-MAIN", "DESKTOP-REPO-01"],
        "base_data_volume": 80000000, # 80 MB
    }
]

def get_random_employee():
    return random.choice(EMPLOYEES)

def update_resignation_notice(user_id, status):
    for emp in EMPLOYEES:
        if emp["user_id"] == user_id:
            emp["resignation_notice"] = status
            return True
    return False
