import socketio
import threading
import requests
import os
from dotenv import load_dotenv

load_dotenv()

class EventDispatcher:
    def __init__(self, indra_backend_url="http://localhost:5000", api_key="sk_live_demo_key_123456789"):
        self.indra_url = indra_backend_url
        self.api_key = os.getenv("INDRA_API_KEY", api_key)
        self.sio = socketio.Client()
        self.is_connected = False
        
        @self.sio.on('connect')
        def on_connect():
            print(f"Connected to INDRA via WebSocket.")
            self.is_connected = True
            # Authenticate immediately
            self.sio.emit('authenticate', {'api_key': self.api_key})
            
        @self.sio.on('disconnect')
        def on_disconnect():
            print("Disconnected from INDRA.")
            self.is_connected = False

    def update_settings(self, indra_url, api_key):
        self.disconnect()
        if indra_url: self.indra_url = indra_url
        if api_key: self.api_key = api_key
        # Attempt to reconnect with new settings
        self.connect()

    def connect(self):
        try:
            if not self.is_connected:
                self.sio.connect(self.indra_url)
            return True
        except Exception as e:
            print(f"Failed to connect to INDRA: {e}")
            return False

    def disconnect(self):
        if self.is_connected:
            self.sio.disconnect()

    def send_event(self, event_data):
        if self.is_connected:
            self.sio.emit('event_stream', event_data)
        else:
            # Fallback HTTP POST
            try:
                requests.post(f"{self.indra_url}/api/ingest", 
                              json=event_data, 
                              headers={"X-API-KEY": self.api_key}, timeout=2)
            except Exception as e:
                pass

dispatcher = EventDispatcher(
    indra_backend_url=os.getenv("INDRA_BACKEND_URL", "http://localhost:5000")
)
