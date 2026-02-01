
#!/usr/bin/env python3

"""
Configuration Manager
-------------------
Handles all configuration loading and management for CinfoBot.
"""

import os
import sys

# Add the current directory to the path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src.python_backend.utils.load_config import load_config
from src.python_backend.utils.logger import setup_logger

class ConfigManager:
    """Manages configuration loading and setup"""
    
    def __init__(self, config_path=None, debug=False):
        self.logger = setup_logger("ConfigManager", debug)
        self.config = load_config(config_path)
        self.logger.info("Configuration loaded")
    
    def get_config(self):
        """Get the loaded configuration"""
        return self.config
    
    def get_logger(self):
        """Get the configured logger"""
        return self.logger
