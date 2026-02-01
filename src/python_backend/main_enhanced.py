
#!/usr/bin/env python3

"""
Enhanced CinfoBot Main Application
---------------------------------
This script initializes all enhanced modules and starts the web server.
"""

import signal
import sys
import threading
from time import sleep
import yaml
import os

# Add current directory to Python path
current_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, current_dir)

from src.python_backend.core.config_manager import ConfigManager
from src.python_backend.core.module_manager import ModuleManager
from enhanced_web_server import EnhancedWebServer

class EnhancedCinfoBot:
    """Enhanced CinfoBot application class with full automation"""
    
    def __init__(self, config_path=None, debug=False):
        # Initialize configuration and logging
        self.config_manager = ConfigManager(config_path, debug)
        self.config = self.config_manager.get_config()
        self.logger = self.config_manager.get_logger()
        
        self.logger.info("Initializing Enhanced CinfoBot...")
        
        # Initialize module manager
        self.module_manager = ModuleManager(self.config, self.logger)
        self.modules = self.module_manager.get_all_modules()
        
        # Setup proximity callback
        if 'proximity' in self.modules:
            self.modules['proximity'].proximity_callback = self.handle_proximity_event
        
        # Initialize enhanced web server
        self.web_server = EnhancedWebServer(
            self.config,
            db=self.modules.get('db'),
            face_recognition_module=self.modules.get('face_recognition'),
            proximity_module=self.modules.get('proximity'),
            dht11_module=self.modules.get('dht11'),
            speech_module=self.modules.get('speech'),
            nlp_module=self.modules.get('nlp')
        )
        self.logger.info("Enhanced web server initialized")
        
        # Setup signal handlers
        signal.signal(signal.SIGINT, self.handle_shutdown)
        signal.signal(signal.SIGTERM, self.handle_shutdown)
    
    def handle_proximity_event(self, event):
        """Handle proximity sensor events"""
        if event == 'person_detected':
            self.logger.info("Person detected - activating system...")
            
            # Activate screen
            try:
                os.system("vcgencmd display_power 1")
                os.system("xset dpms force on")
            except:
                pass
            
            # Start face recognition
            if 'nlp' in self.modules:
                threading.Thread(target=self._handle_attendance, daemon=True).start()
        
        elif event == 'person_left':
            self.logger.info("Person left - scheduling screen deactivation...")
            # Deactivate screen after delay
            threading.Timer(30.0, self._deactivate_screen).start()
    
    def _handle_attendance(self):
        """Handle automatic attendance recognition"""
        try:
            # Give speech feedback
            if 'nlp' in self.modules:
                self.modules['nlp'].speak("Welcome! Please look at the camera for attendance.")
            
            # Wait for positioning
            sleep(3)
            
            # Attempt face recognition
            if 'face_recognition' in self.modules:
                result = self.modules['face_recognition'].recognize_face()
                
                if result and result.get('faces_found', 0) > 0:
                    persons = result.get('persons', [])
                    
                    for person in persons:
                        name = person.get('name', 'Unknown')
                        confidence = person.get('confidence', 0)
                        
                        if name != 'Unknown' and confidence > 0.6:
                            # Log attendance
                            if 'db' in self.modules:
                                self.modules['db'].log_attendance(name, person.get('face_id'))
                            
                            if 'nlp' in self.modules:
                                self.modules['nlp'].speak(f"Welcome back {name}! Your attendance has been recorded.")
                            
                            self.logger.info(f"Attendance logged for {name}")
                            return
                
                # No recognition
                if 'nlp' in self.modules:
                    self.modules['nlp'].speak("Face not recognized. Please register or try again.")
                    
        except Exception as e:
            self.logger.error(f"Error in attendance handling: {e}")
    
    def _deactivate_screen(self):
        """Deactivate screen when no person detected"""
        if 'proximity' in self.modules and not self.modules['proximity'].is_presence_detected():
            try:
                os.system("vcgencmd display_power 0")
                os.system("xset dpms force off")
                self.logger.info("Screen deactivated")
            except:
                pass
    
    def start(self):
        """Start all modules and the web server"""
        self.logger.info("Starting Enhanced CinfoBot...")
        
        # Start modules
        self.module_manager.start_all_modules()
        
        self.logger.info("All modules started")
        
        # Start web server in a separate thread
        server_thread = threading.Thread(target=self.web_server.start, daemon=True)
        server_thread.start()
        
        self.logger.info("Enhanced CinfoBot is running!")
        self.logger.info(f"Web interface available at http://localhost:{self.config.get('api_port', 5000)}")
        
        try:
            # Keep the main thread alive
            while True:
                sleep(1)
        except KeyboardInterrupt:
            self.handle_shutdown(None, None)
    
    def handle_shutdown(self, sig, frame):
        """Gracefully shutdown all components"""
        self.logger.info("Shutting down Enhanced CinfoBot...")
        
        # Shutdown components in reverse order
        self.web_server.shutdown()
        self.module_manager.shutdown_all_modules()
        
        self.logger.info("Enhanced CinfoBot shutdown complete. Goodbye!")
        sys.exit(0)

def parse_args():
    """Parse command line arguments"""
    import argparse
    parser = argparse.ArgumentParser(description="Enhanced CinfoBot - Automated Guidance System")
    parser.add_argument('--config', help='Path to configuration file')
    parser.add_argument('--debug', action='store_true', help='Enable debug logging')
    return parser.parse_args()

if __name__ == "__main__":
    # Parse command line arguments
    args = parse_args()
    
    # Create and start the Enhanced CinfoBot application
    bot = EnhancedCinfoBot(config_path=args.config, debug=args.debug)
    bot.start()
