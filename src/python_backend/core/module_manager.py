
#!/usr/bin/env python3

"""
Module Manager
-------------
Handles initialization and management of all CinfoBot modules.
"""

from src.python_backend.modules.face_recognition_module import FaceRecognitionModule
from src.python_backend.modules.proximity_sensor import ProximitySensorModule
from src.python_backend.modules.database import DatabaseModule
from src.python_backend.modules.dht11_module import DHT11Module
from src.python_backend.modules.speech import SpeechModule
from src.python_backend.modules.nlp_module import NLPModule

class ModuleManager:
    """Manages all CinfoBot modules"""
    
    def __init__(self, config, logger):
        self.config = config
        self.logger = logger
        self.modules = {}
        
        # Initialize modules in dependency order
        self._initialize_modules()
    
    def _initialize_modules(self):
        """Initialize all modules in the correct order"""
        # Initialize database first
        self.modules['db'] = DatabaseModule(self.config)
        self.logger.info("Database module initialized")
        
        # Initialize face recognition
        self.modules['face_recognition'] = FaceRecognitionModule(
            self.config, self.modules['db']
        )
        self.logger.info("Face recognition module initialized")
        
        # Initialize proximity sensor
        self.modules['proximity'] = ProximitySensorModule(self.config, None)
        self.logger.info("Proximity sensor module initialized")
        
        # Initialize DHT11 sensor
        self.modules['dht11'] = DHT11Module(self.config)
        self.logger.info("DHT11 sensor module initialized")
        
        # Initialize speech module
        self.modules['speech'] = SpeechModule(self.config, self.modules['db'])
        self.logger.info("Speech module initialized")
        
        # Initialize NLP module
        self.modules['nlp'] = NLPModule(self.config)
        self.logger.info("NLP module initialized")
    
    def get_module(self, module_name):
        """Get a specific module by name"""
        return self.modules.get(module_name)
    
    def get_all_modules(self):
        """Get all initialized modules"""
        return self.modules
    
    def start_all_modules(self):
        """Start all modules"""
        if hasattr(self.modules['db'], 'start'):
            self.modules['db'].start()
        self.modules['face_recognition'].start()
        self.modules['proximity'].start()
        self.modules['dht11'].start()
        self.logger.info("All modules started")
    
    def shutdown_all_modules(self):
        """Shutdown all modules in reverse order"""
        if 'nlp' in self.modules:
            self.modules['nlp'].shutdown()
        self.modules['speech'].shutdown()
        self.modules['dht11'].shutdown()
        self.modules['proximity'].shutdown()
        self.modules['face_recognition'].shutdown()
        if hasattr(self.modules['db'], 'shutdown'):
            self.modules['db'].shutdown()
        self.logger.info("All modules shutdown")
