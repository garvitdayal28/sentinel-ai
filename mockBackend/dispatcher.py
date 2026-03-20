import socketio
import threading
import time
import requests
import json
import os
from dotenv import load_dotenv

load_dotenv()

class EventDispatcher:
    def __init__(self, sentinel_backend_url="http://localhost:5000"):
        self.sentinel_url = sentinel_backend_url
        self.sio = socketio.Client()
        self.api_key = os.getenv("SENTINEL_API_KEY", "sk_live_demo_key_123456789")
        self.is_connected = False
        self.streaming_thread = None
        self.stop_streaming = threading.Event()
        
        @self.sio.on('connect')
        def on_connect():
            print(f"Connected to SENTINEL-AI via WebSocket.")
            self.is_connected = True
            # Authenticate immediately
            self.sio.emit('authenticate', {'api_key': self.api_key})
            
        @self.sio.on('disconnect')
        def on_disconnect():
            print("Disconnected from SENTINEL-AI.")
            self.is_connected = False

    def connect(self):
        try:
            self.sio.connect(self.sentinel_url)
            return True
        except Exception as e:
            print(f"Failed to connect to SENTINEL-AI: {e}")
            return False

    def disconnect(self):
        if self.is_connected:
            self.sio.disconnect()

    def send_event(self, event_data):
        if self.is_connected:
            self.sio.emit('event_stream', event_data)
        else:
            # Fallback to HTTP POST if WebSocket is down
            try:
                requests.post(f"{self.sentinel_url}/api/ingest", 
                              json=event_data, 
                              headers={"X-API-KEY": self.api_key})
            except Exception as e:
                print(f"Failed to send event via HTTP fallback: {e}")

    def upload_historical_data(self, data_list):
        """Upload batch data via HTTP."""
        try:
            response = requests.post(f"{self.sentinel_url}/api/upload", 
                                  json={"data": data_list},
                                  headers={"X-API-KEY": self.api_key})
            return response.json()
        except Exception as e:
            return {"status": "error", "message": str(e)}

dispatcher = EventDispatcher()
