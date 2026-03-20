from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_apscheduler import APScheduler
from scenarios import EventGenerator
from dispatcher import EventDispatcher
from employees import EMPLOYEES, update_resignation_notice
import random
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
CORS(app)
scheduler = APScheduler()

# Initialize dispatcher pointing to port 5000 (SENTINEL-AI backend)
sentinel_url = os.getenv("SENTINEL_BACKEND_URL", "http://localhost:5000")
dispatcher = EventDispatcher(sentinel_url)

# In-memory session state
streaming_active = False
current_interval = 3 # seconds
active_scenarios = [] # List of scenarios to fire on next ticks

def stream_tick():
    if not streaming_active:
        return
        
    global active_scenarios
    
    # Check if a scenario is queued
    if active_scenarios:
        scenario_type, user_id = active_scenarios.pop(0)
        # Find user
        user = next((u for u in EMPLOYEES if u["user_id"] == user_id), None)
        if user:
            if scenario_type == "malicious":
                event = EventGenerator.scenario_malicious_insider(user)
            elif scenario_type == "negligent":
                event = EventGenerator.scenario_negligent_insider(user)
            elif scenario_type == "compromised":
                event = EventGenerator.scenario_compromised_insider(user)
            else:
                event = EventGenerator.generate_normal_event(user)
        else:
            event = EventGenerator.generate_normal_event()
    else:
        # Just random normal activity
        event = EventGenerator.generate_normal_event()
        
    # Send via dispatcher (WebSocket or fallback HTTP)
    dispatcher.send_event(event)
    print(f"Sent event: {event['event_type']} for {event['user_name']}")

@app.route('/api/status', methods=['GET'])
def get_status():
    return jsonify({
        "streaming_active": streaming_active,
        "interval": current_interval,
        "is_connected_to_sentinel": dispatcher.is_connected,
        "employees_count": len(EMPLOYEES)
    })

@app.route('/api/streaming/toggle', methods=['POST'])
def toggle_streaming():
    global streaming_active
    data = request.json
    streaming_active = data.get("active", not streaming_active)
    
    if streaming_active and not dispatcher.is_connected:
        dispatcher.connect()
        
    return jsonify({"streaming_active": streaming_active})

@app.route('/api/scenarios/trigger', methods=['POST'])
def trigger_scenario():
    data = request.json
    scenario_type = data.get("type", "malicious")
    user_id = data.get("user_id")
    
    global active_scenarios
    active_scenarios.append((scenario_type, user_id))
    
    return jsonify({"status": "queued", "scenario": scenario_type, "user_id": user_id})

@app.route('/api/employees', methods=['GET'])
def get_employees():
    return jsonify(EMPLOYEES)

@app.route('/api/employees/resignation', methods=['POST'])
def toggle_resignation():
    data = request.json
    user_id = data.get("user_id")
    status = data.get("status", True)
    
    success = update_resignation_notice(user_id, status)
    return jsonify({"success": success})

if __name__ == '__main__':
    # Add streaming job to scheduler
    scheduler.add_job(id='streaming_job', func=stream_tick, trigger='interval', seconds=current_interval)
    scheduler.init_app(app)
    scheduler.start()
    
    # Try connecting to SENTINEL-AI on startup if configured
    dispatcher.connect()
    
    print("Mock Organization Portal Backend running on port 4000.")
    app.run(port=4000, debug=False, use_reloader=False)
