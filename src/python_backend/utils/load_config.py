
#!/usr/bin/env python3

import os
import json
import logging

def load_config(config_path=None):
    """Load configuration from JSON file"""
    if config_path is None:
        # Try multiple possible locations
        possible_paths = [
            os.path.join(os.path.dirname(__file__), '..', 'config.json'),
            '/home/Carole/cinfobot/config.json',
            'config.json'
        ]
        
        for path in possible_paths:
            if os.path.exists(path):
                config_path = path
                break
        
        if config_path is None:
            # Use the first path as default
            config_path = possible_paths[0]
    
    try:
        if os.path.exists(config_path):
            with open(config_path, 'r') as f:
                config = json.load(f)
            print(f"Configuration loaded from {config_path}")
            return ConfigDict(config)
        else:
            print(f"Configuration file not found at {config_path}, using defaults")
            return ConfigDict({})
    except Exception as e:
        print(f"Error loading configuration: {e}")
        return ConfigDict({})

class ConfigDict(dict):
    """Configuration dictionary with get method and defaults"""
    
    def __init__(self, data):
        super().__init__(data)
        self.defaults = {
            "version": "1.0.0",
            "building_name": "ICT University",
            "debug": False,
            "api_port": 5000,
            "camera_index": 0,
            "default_language": "en-US",
            "speech_rate": 150,
            "speech_volume": 0.8,
            "proximity_threshold": 400,
            "proximity_update_interval": 0.1,
            "servo_pan_pin": 18,
            "servo_tilt_pin": 19,
            "emergency_phone": "653922517",
            "emergency_email": "cmartine104@gmail.com",
            "supabase_url": "https://cqgtqmftvzthxxfvayyg.supabase.co",
        "supabase_key": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxZ3RxbWZ0dnp0aHh4ZnZheXlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4MjI0MDgsImV4cCI6MjA2NDM5ODQwOH0.wae4W5hpCOW23PEuLOVYcf7m8xJd34Rw5ziZdx8uCVo"
    
        }
    
    def get(self, key, default=None):
        """Get configuration value with fallback to defaults"""
        # Try to get from loaded config
        if key in self:
            return self[key]
        
        # Try to get from defaults
        if key in self.defaults:
            return self.defaults[key]
        
        # Return provided default
        return default
