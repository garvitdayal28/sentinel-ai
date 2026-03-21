from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_apscheduler import APScheduler
from scenarios import EventGenerator
from dispatcher import dispatcher
from employees import EMPLOYEES, update_resignation_notice
import random

app = Flask(__name__)
CORS(app)
scheduler = APScheduler()

streaming_active = False
current_interval = 3
active_scenarios = [] 
continuous_scenarios = {}
recent_events = []

def stream_tick():
    if not streaming_active:
        return
        
    global active_scenarios, recent_events
    
    event = None
    
    # Process queued single-fire first
    if active_scenarios:
        scenario_type, user_id = active_scenarios.pop(0)
        user = next((u for u in EMPLOYEES if u["user_id"] == user_id), None)
        if user:
            event = generate_by_type(scenario_type, user)
    # Then continuous if no single fire
    elif continuous_scenarios:
        # Just pick one active continuous scenario
        user_id, scenario_type = list(continuous_scenarios.items())[0] 
        user = next((u for u in EMPLOYEES if u["user_id"] == user_id), None)
        if user:
            event = generate_by_type(scenario_type, user)
            
    # Default to normal
    if not event:
        event = EventGenerator.generate_normal_event()
        
    dispatcher.send_event(event)
    
    recent_events.insert(0, event)
    if len(recent_events) > 20:
        recent_events.pop()

def generate_by_type(scenario_type, user):
    if scenario_type == "malicious": return EventGenerator.scenario_malicious_insider(user)
    elif scenario_type == "negligent": return EventGenerator.scenario_negligent_insider(user)
    elif scenario_type == "compromised": return EventGenerator.scenario_compromised_insider(user)
    elif scenario_type == "slow_escalator": return EventGenerator.scenario_slow_escalator(user)
    return EventGenerator.generate_normal_event(user)

@app.route('/api/status', methods=['GET'])
def get_status():
    return jsonify({
        "streaming_active": streaming_active,
        "interval": current_interval,
        "is_connected_to_indra": dispatcher.is_connected,
        "employees_count": len(EMPLOYEES),
        "api_key": dispatcher.api_key,
        "indra_url": dispatcher.indra_url,
        "continuous_scenarios": continuous_scenarios
    })

@app.route('/api/streaming/toggle', methods=['POST'])
def toggle_streaming():
    global streaming_active
    streaming_active = request.json.get("active", not streaming_active)
    if streaming_active and not dispatcher.is_connected:
        dispatcher.connect()
    return jsonify({"streaming_active": streaming_active})

@app.route('/api/settings', methods=['POST'])
def update_settings():
    data = request.json
    dispatcher.update_settings(data.get('indra_url'), data.get('api_key'))
    return jsonify({"success": True})

@app.route('/api/scenarios/trigger', methods=['POST'])
def trigger_scenario():
    data = request.json
    scenario_type = data.get("type", "malicious")
    user_id = data.get("user_id")
    mode = data.get("mode", "once") # 'once' or 'continuous'
    
    global active_scenarios, continuous_scenarios
    if mode == "once":
        active_scenarios.append((scenario_type, user_id))
        # Clear it from continuous if it was there
        if user_id in continuous_scenarios: 
            del continuous_scenarios[user_id]
    else:
        continuous_scenarios[user_id] = scenario_type
        
    return jsonify({"status": "queued", "mode": mode})

@app.route('/api/scenarios/stop_continuous', methods=['POST'])
def stop_continuous():
    user_id = request.json.get("user_id")
    if user_id in continuous_scenarios:
        del continuous_scenarios[user_id]
    return jsonify({"success": True})

@app.route('/api/events/log', methods=['GET'])
def get_event_log():
    return jsonify(recent_events)

@app.route('/api/employees', methods=['GET'])
def get_employees():
    return jsonify(EMPLOYEES)

@app.route('/api/employees/resignation', methods=['POST'])
def toggle_resignation():
    data = request.json
    success = update_resignation_notice(data.get("user_id"), data.get("status", True))
    return jsonify({"success": success})

if __name__ == '__main__':
    scheduler.add_job(id='streaming_job', func=stream_tick, trigger='interval', seconds=current_interval)
    scheduler.init_app(app)
    scheduler.start()
    dispatcher.connect()
    app.run(port=4000, debug=False, use_reloader=False)
