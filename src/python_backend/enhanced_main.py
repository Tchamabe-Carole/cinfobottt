#!/usr/bin/env python3

import logging
import time
import threading
from src.python_backend.config_manager import ConfigManager
from src.python_backend.modules.dht11_module import DHT11Module
from src.python_backend.modules.proximity_sensor import ProximitySensor
from src.python_backend.modules.speech import SpeechModule
from src.python_backend.modules.camera import CameraModule
from src.python_backend.modules.face_recognition_module import FacialRecognitionModule
from src.python_backend.modules.nlp_module import NLPModule
from src.python_backend.modules.display_module import DisplayModule
from src.python_backend.modules.servo_controller import ServoController
from src.python_backend.utils.weather_service import WeatherService
from src.python_backend.enhanced_web_server import EnhancedWebServer
import argparse
import sys

class EnhancedCinfoBot:
    def __init__(self, config_path="config/config.json", debug=False):
        # Setup logging
        log_level = logging.DEBUG if debug else logging.INFO
        logging.basicConfig(
            level=log_level,
            format='%(asctime)s [%(levelname)s] [%(name)s] %(message)s'
        )
        self.logger = logging.getLogger(__name__)
        
        # Initialize configuration
        self.config_manager = ConfigManager(config_path)
        self.debug = debug
        
        # Initialize modules dictionary
        self.modules = {}
        
        # System state
        self.is_running = False
        self.person_detected = False
        self.current_user = None
        self.last_interaction = time.time()
        
        # Initialize all modules
        self.initialize_modules()
        
        # Setup callbacks
        self.setup_callbacks()
        
        self.logger.info("Enhanced CinfoBot initialized successfully")
    
    def initialize_modules(self):
        """Initialize all system modules"""
        try:
            # DHT11 Temperature/Humidity sensor
            self.logger.info("Initializing DHT11 sensor...")
            self.modules['dht11'] = DHT11Module(self.config_manager)
            
            # VL53L0X Proximity sensor
            self.logger.info("Initializing proximity sensor...")
            self.modules['proximity'] = ProximitySensor(self.config_manager)
            
            # Speech module
            self.logger.info("Initializing speech module...")
            self.modules['speech'] = SpeechModule(self.config_manager)
            
            # Facial recognition module
            self.logger.info("Initializing facial recognition...")
            self.modules['facial_recognition'] = FacialRecognitionModule(self.config_manager)
            
            # Servo controller
            self.logger.info("Initializing servo controller...")
            self.modules['servo'] = ServoController(self.config_manager)
            
            # Camera module
            self.logger.info("Initializing camera module...")
            self.modules['camera'] = CameraModule(self.config_manager)
            
            # Set up module integrations
            self.modules['camera'].set_modules(
                self.modules['facial_recognition'],
                self.modules['servo']
            )
            
            # NLP module
            self.logger.info("Initializing NLP module...")
            self.modules['nlp'] = NLPModule(self.config_manager)
            
            # Display module
            self.logger.info("Initializing display module...")
            self.modules['display'] = DisplayModule(self.config_manager)
            
            # Weather service
            self.logger.info("Initializing weather service...")
            self.weather_service = WeatherService()
            
            self.logger.info("All modules initialized successfully")
            
        except Exception as e:
            self.logger.error(f"Error initializing modules: {e}")
            raise
    
    def setup_callbacks(self):
        """Setup module callbacks"""
        # Proximity sensor callback
        if 'proximity' in self.modules:
            self.modules['proximity'].proximity_callback = self.handle_proximity_event
        
        # Camera recognition callback
        if 'camera' in self.modules:
            self.modules['camera'].set_recognition_callback(self.handle_recognition_event)
    
    def handle_proximity_event(self, person_detected, distance):
        """Handle proximity sensor events"""
        self.person_detected = person_detected
        
        if person_detected:
            self.logger.info(f"Person detected at checking now {distance:.1f}cm")
            self.on_person_detected()
        else:
            self.logger.info("Person left")
            self.on_person_left()
    
    def handle_recognition_event(self, name, user_data, frame=None):
        """Handle facial recognition events with automatic registration"""
        if name == "Unknown" and frame is not None:
            self.handle_unknown_person(frame)
        elif name != "Unknown":
            self.handle_known_person(name, user_data)
    
    def handle_unknown_person(self, frame):
        """Handle unknown person detection with automatic registration"""
        try:
            if 'speech' in self.modules:
                self.modules['speech'].speak(
                    "Hello! I don't recognize you. What is your name?"
                )
            
            # Get name input (voice first, then keyboard fallback)
            name = self.get_user_name_input()
            
            if name and 'facial_recognition' in self.modules:
                success = self.modules['facial_recognition'].register_face(frame, name)
                if success:
                    self.logger.info(f"Successfully registered new user: {name}")
                    if 'speech' in self.modules:
                        self.modules['speech'].speak(
                            f"Welcome {name}! You have been registered and your attendance is marked."
                        )
                    # Mark attendance immediately after registration
                    self.modules['facial_recognition'].mark_attendance(name)
                else:
                    self.logger.error(f"Failed to register user: {name}")
                    if 'speech' in self.modules:
                        self.modules['speech'].speak(
                            "Registration failed. Please try again."
                        )
                        
        except Exception as e:
            self.logger.error(f"Error handling unknown person: {e}")
    
    def handle_known_person(self, name, user_data):
        """Handle known person recognition"""
        try:
            self.current_user = {
                'name': name,
                'data': user_data
            }
            
            if 'speech' in self.modules:
                if user_data and user_data.get('visitCount', 0) > 1:
                    self.modules['speech'].speak(
                        f"Welcome back, {name}! Your attendance has been recorded."
                    )
                else:
                    self.modules['speech'].speak(
                        f"Hello {name}! Your attendance has been recorded."
                    )
            
            self.logger.info(f"Recognized user: {name}")
            
        except Exception as e:
            self.logger.error(f"Error handling known person: {e}")
    
    def get_user_name_input(self):
        """Get user name input (voice or keyboard fallback)"""
        try:
            if 'speech' in self.modules:
                # Try voice input first
                name = self.modules['speech'].listen(timeout=10)
                if name:
                    return name.strip()
            
            # Fallback to console input for testing
            return input("Please enter your name: ").strip()
            
        except Exception as e:
            self.logger.error(f"Error getting user input: {e}")
            return None
    
    def on_person_detected(self):
        """Called when a person is detected"""
        try:
            # Update last interaction time
            self.last_interaction = time.time()
            
            # Activate display
            if 'display' in self.modules:
                self.modules['display'].activate_screen()
            
            # Start camera recognition
            if 'camera' in self.modules:
                self.modules['camera'].start_recognition()
            
            # Center camera
            if 'servo' in self.modules:
                self.modules['servo'].center_camera()
            
            self.logger.info("System activated for detected person")
            
        except Exception as e:
            self.logger.error(f"Error in person detection handler: {e}")
    
    def on_person_left(self):
        """Called when a person leaves"""
        try:
            # Schedule system deactivation
            threading.Timer(30.0, self.deactivate_system).start()
            
        except Exception as e:
            self.logger.error(f"Error in person left handler: {e}")
    
    def deactivate_system(self):
        """Deactivate system when no one is around"""
        if time.time() - self.last_interaction > 25:
            try:
                # Stop camera recognition
                if 'camera' in self.modules:
                    self.modules['camera'].stop_recognition()
                
                # Deactivate display
                if 'display' in self.modules:
                    self.modules['display'].deactivate_screen()
                
                # Center camera
                if 'servo' in self.modules:
                    self.modules['servo'].center_camera()
                
                self.current_user = None
                self.logger.info("System deactivated due to inactivity")
                
            except Exception as e:
                self.logger.error(f"Error deactivating system: {e}")
    
    def start(self):
        """Start the CinfoBot system"""
        try:
            self.is_running = True
            self.logger.info("Starting Enhanced CinfoBot...")
            
            # Start modules that need to run continuously
            for module_name, module in self.modules.items():
                try:
                    if module_name == 'proximity' and hasattr(module, 'start_monitoring'):
                        module.start_monitoring()
                        self.logger.info(f"{module_name} monitoring started")
                except Exception as e:
                    self.logger.error(f"Failed to start {module_name}: {e}")
            
            # Start main loop
            self.main_loop()
            
        except Exception as e:
            self.logger.error(f"Error starting CinfoBot: {e}")
            self.stop()
    
    def stop(self):
        """Stop the CinfoBot system"""
        try:
            self.is_running = False
            self.logger.info("Stopping Enhanced CinfoBot...")
            
            # Stop all modules
            for module_name, module in self.modules.items():
                try:
                    if hasattr(module, 'stop'):
                        module.stop()
                    elif hasattr(module, 'stop_monitoring'):
                        module.stop_monitoring()
                    self.logger.info(f"{module_name} module stopped")
                except Exception as e:
                    self.logger.error(f"Error stopping {module_name}: {e}")
            
            self.logger.info("Enhanced CinfoBot stopped")
            
        except Exception as e:
            self.logger.error(f"Error stopping CinfoBot: {e}")
    
    def main_loop(self):
        """Main system loop"""
        self.logger.info("Entering main loop...")
        
        try:
            while self.is_running:
                # Read sensors periodically
                if 'dht11' in self.modules:
                    temp_data = self.modules['dht11'].get_last_reading()
                    if temp_data and self.debug:
                        self.logger.debug(f"Temperature: {temp_data['temperature']}°C, "
                                        f"Humidity: {temp_data['humidity']}%")
                
                # Check system status
                if self.debug:
                    self.log_system_status()
                
                # Sleep before next iteration
                time.sleep(5.0)
                
        except KeyboardInterrupt:
            self.logger.info("Received interrupt signal")
        except Exception as e:
            self.logger.error(f"Error in main loop: {e}")
        finally:
            self.stop()
    
    def log_system_status(self):
        """Log system status for debugging"""
        try:
            status = {
                'person_detected': self.person_detected,
                'current_user': self.current_user['name'] if self.current_user else None,
                'modules_status': {}
            }
            
            for name, module in self.modules.items():
                if hasattr(module, 'get_status'):
                    status['modules_status'][name] = module.get_status()
            
            self.logger.debug(f"System status: {status}")
            
        except Exception as e:
            self.logger.error(f"Error logging system status: {e}")

def main():
    parser = argparse.ArgumentParser(description='Enhanced CinfoBot System with Facial Recognition')
    parser.add_argument('--config', default='config/config.json', 
                       help='Path to configuration file')
    parser.add_argument('--debug', action='store_true', 
                       help='Enable debug logging')
    args = parser.parse_args()
    try:
        # Create and start CinfoBot
        bot = EnhancedCinfoBot(config_path=args.config, debug=args.debug)
        # Start the web server in a separate thread so both can run
        def start_web_server():
            server = EnhancedWebServer(
                config=bot.config_manager,
                db=bot.modules['facial_recognition'],  # or your actual DB module
                face_recognition_module=bot.modules['facial_recognition'],
                dht11_module=bot.modules['dht11'],
                proximity_module=bot.modules['proximity'],
                speech_module=bot.modules['speech']
            )
            server.start()
        threading.Thread(target=start_web_server, daemon=True).start()
        # Start the main bot loop (blocking)
        bot.start()
    except KeyboardInterrupt:
        print("\nShutting down CinfoBot...")
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()
