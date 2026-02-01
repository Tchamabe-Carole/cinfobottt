
#!/usr/bin/env python3

import os
import json
import threading

class Config:
    def __init__(self, config_path=None):
        """Initialize configuration manager"""
        self.config_path = config_path or os.path.join(os.path.dirname(__file__), '..', 'config.json')
        self.data = {}
        self.defaults = {
            "version": "1.0.0",
            "building_name": "ICT University",
            "debug": False,
            "camera": {
                "enabled": True,
                "width": 640,
                "height": 480,
                "fps": 15,
                "index": 0
            },
            "facial_recognition": {
                "enabled": True,
                "tolerance": 0.45,
                "min_face_size": 50
            },
            "sensors": {
                "dht11": {
                    "pin": 4,
                    "enabled": True,
                    "type": 22
                },
                "proximity": {
                    "i2c_address": "0x29",
                    "detection_distance": 200,
                    "enabled": True,
                    "pin": 23
                }
            },
            "servo": {
                "enabled": True,
                "pan_pin": 17,
                "tilt_pin": 18
            },
            "speech": {
                "enabled": True,
                "voice_rate": 150,
                "voice_volume": 0.8,
                "language": "en"
            },
            "display": {
                "screen_timeout": 30,
                "brightness": 100
            },
            "system": {
                "debug": False,
                "log_level": "INFO",
                "sensor_update_interval": 2.0
            },
            "supabase_url": "https://cqgtqmftvzthxxfvayyg.supabase.co",
            "supabase_key": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNxZ3RxbWZ0dnp0aHh4ZnZheXlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDg4MjI0MDgsImV4cCI6MjA2NDM5ODQwOH0.wae4W5hpCOW23PEuLOVYcf7m8xJd34Rw5ziZdx8uCVo"
        }
        self.lock = threading.Lock()
        
        # Load configuration
        self.load()
    
    def load(self):
        """Load configuration from file"""
        with self.lock:
            try:
                if os.path.exists(self.config_path):
                    with open(self.config_path, 'r') as f:
                        self.data = json.load(f)
                    print(f"Configuration loaded from {self.config_path}")
                else:
                    # Create default config file
                    self.data = self.defaults.copy()
                    self.save()
                    print(f"Created default configuration at {self.config_path}")
            except Exception as e:
                print(f"Error loading configuration: {str(e)}")
                self.data = self.defaults.copy()
    
    def save(self):
        """Save configuration to file"""
        with self.lock:
            try:
                os.makedirs(os.path.dirname(self.config_path), exist_ok=True)
                with open(self.config_path, 'w') as f:
                    json.dump(self.data, f, indent=2)
                print(f"Configuration saved to {self.config_path}")
                return True
            except Exception as e:
                print(f"Error saving configuration: {str(e)}")
                return False
    
    def get(self, key, default=None):
        """Get a configuration value using dot notation"""
        with self.lock:
            # Handle dot notation (e.g., 'camera.enabled')
            if '.' in key:
                keys = key.split('.')
                value = self.data
                
                try:
                    for k in keys:
                        value = value[k]
                    return value
                except (KeyError, TypeError):
                    # Try defaults
                    value = self.defaults
                    try:
                        for k in keys:
                            value = value[k]
                        return value
                    except (KeyError, TypeError):
                        return default
            else:
                # Simple key access
                value = self.data.get(key)
                if value is not None:
                    return value
                
                # Try defaults
                value = self.defaults.get(key)
                if value is not None:
                    return value
                    
                return default
    
    def set(self, key, value):
        """Set a configuration value using dot notation"""
        with self.lock:
            if '.' in key:
                keys = key.split('.')
                config = self.data
                
                # Navigate to the parent of the target key
                for k in keys[:-1]:
                    if k not in config:
                        config[k] = {}
                    config = config[k]
                
                # Set the value
                config[keys[-1]] = value
            else:
                self.data[key] = value
            
            return self.save()
    
    def update(self, config_dict):
        """Update multiple configuration values at once"""
        with self.lock:
            self.data.update(config_dict)
            return self.save()
    
    def reset(self):
        """Reset to default configuration"""
        with self.lock:
            self.data = self.defaults.copy()
            return self.save()
    
    def is_enabled(self, module_name):
        """Check if a module is enabled"""
        return self.get(f"{module_name}.enabled", False)


# For compatibility with existing code that expects ConfigManager
class ConfigManager(Config):
    """Alias for Config class to maintain compatibility"""
    pass
