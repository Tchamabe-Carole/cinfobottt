
#!/usr/bin/env python3

import json
import logging
import os

class ConfigManager:
    """Configuration manager for CinfoBot system"""
    
    def __init__(self, config_path="config/config.json"):
        self.logger = logging.getLogger(__name__)
        self.config_path = config_path
        self.config = {}
        
        # Default configuration
        self.default_config = {
            "sensors": {
                "dht11": {
                    "pin": 4,
                    "enabled": True
                },
                "proximity": {
                    "i2c_address": 0x29,
                    "detection_distance": 200,  # cm
                    "enabled": True
                }
            },
            "camera": {
                "enabled": True,
                "width": 640,
                "height": 480,
                "fps": 30
            },
            "speech": {
                "enabled": True,
                "voice_rate": 150,
                "voice_volume": 0.8,
                "language": "en"
            },
            "display": {
                "screen_timeout": 30,  # seconds
                "brightness": 100
            },
            "system": {
                "debug": False,
                "log_level": "INFO"
            }
        }
        
        self.load_config()
    
    def load_config(self):
        """Load configuration from file or create default"""
        try:
            if os.path.exists(self.config_path):
                with open(self.config_path, 'r') as f:
                    self.config = json.load(f)
                self.logger.info(f"Configuration loaded from {self.config_path}")
            else:
                self.logger.info("Configuration file not found, using defaults")
                self.config = self.default_config.copy()
                self.save_config()
                
        except Exception as e:
            self.logger.error(f"Error loading config: {e}")
            self.config = self.default_config.copy()
    
    def save_config(self):
        """Save configuration to file"""
        try:
            os.makedirs(os.path.dirname(self.config_path), exist_ok=True)
            with open(self.config_path, 'w') as f:
                json.dump(self.config, f, indent=4)
            self.logger.info(f"Configuration saved to {self.config_path}")
        except Exception as e:
            self.logger.error(f"Error saving config: {e}")
    
    def get(self, key_path, default=None):
        """Get configuration value using dot notation"""
        keys = key_path.split('.')
        value = self.config
        
        try:
            for key in keys:
                value = value[key]
            return value
        except (KeyError, TypeError):
            return default
    
    def set(self, key_path, value):
        """Set configuration value using dot notation"""
        keys = key_path.split('.')
        config = self.config
        
        # Navigate to the parent of the target key
        for key in keys[:-1]:
            if key not in config:
                config[key] = {}
            config = config[key]
        
        # Set the value
        config[keys[-1]] = value
        self.save_config()
    
    def is_enabled(self, module_name):
        """Check if a module is enabled"""
        return self.get(f"{module_name}.enabled", False)
