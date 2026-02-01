#!/usr/bin/env python3

import os
import sys
import time
import signal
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
from enhanced_web_server import EnhancedWebServer
from modules.database_module import DatabaseModule
from src.python_backend.modules.face_recognition_module import FaceRecognitionModule

class CinfoBotSystem:
    def __init__(self):
        """Initialize the complete CinfoBot system"""
        self.config = {
            'building_name': 'ICT University',
            'api_port': 5000,
            'dht11_pin': 4,
            'proximity_threshold_mm': 1000,
            'camera_index': 0,
            'servo_pan_pin': 18,
            'servo_tilt_pin': 19,
            'version': '2.0.0'
        }
        
        self.running = False
        self.screen_active = False
        
        # Initialize database
        print("Initializing database...")
        self.db = DatabaseModule(self.config)
        
        # Initialize sensor modules
        print("Initializing sensors...")
        self.dht11 = DHT11Module(self.config)
        self.proximity = ProximitySensor(self.config, self.proximity_callback)
        
        # Initialize face recognition and camera
        print("Initializing face recognition...")
        self.face_recognition = FaceRecognitionModule(self.config, self.db)
        
        # Initialize speech module
        print("Initializing speech...")
        self.speech = SpeechModule(self.config, self.db)
        
        # Initialize web server
        print("Initializing web server...")
        self.web_server = EnhancedWebServer(
            self.config,
            db=self.db,
            face_recognition_module=self.face_recognition,
            dht11_module=self.dht11,
            proximity_module=self.proximity,
            speech_module=self.speech
        )
        
        # Setup signal handlers
        signal.signal(signal.SIGINT, self.signal_handler)
        signal.signal(signal.SIGTERM, self.signal_handler)
    
    def proximity_callback(self, event):
        """Handle proximity sensor events"""
        if event == 'person_detected':
            print("Person detected - activating system...")
            self.activate_screen()
            self.speech.speak("Welcome! Please look at the camera for attendance.")
            
            # Start face recognition after a short delay
            threading.Thread(target=self.handle_face_recognition, daemon=True).start()
        
        elif event == 'person_left':
            print("Person left - deactivating screen after delay...")
            # Deactivate screen after 30 seconds
            threading.Timer(30.0, self.deactivate_screen).start()
    
    def activate_screen(self):
        """Activate screen when person is detected"""
        if not self.screen_active:
            self.screen_active = True
            try:
                # Turn on display (for Raspberry Pi)
                os.system("vcgencmd display_power 1")
                os.system("xset dpms force on")
                print("Screen activated")
            except:
                print("Screen activation command failed (may not be on Raspberry Pi)")
    
    def deactivate_screen(self):
        """Deactivate screen when no person is detected"""
        if self.screen_active and not self.proximity.is_presence_detected():
            self.screen_active = False
            try:
                # Turn off display (for Raspberry Pi)
                os.system("vcgencmd display_power 0")
                os.system("xset dpms force off")
                print("Screen deactivated")
            except:
                print("Screen deactivation command failed (may not be on Raspberry Pi)")
    
    def handle_face_recognition(self):
        """Handle automatic face recognition for attendance"""
        try:
            # Wait for person to position themselves
            time.sleep(3)
            
            # Attempt face recognition multiple times
            for attempt in range(5):
                result = self.face_recognition.recognize_face()
                
                if result and result.get('faces_found', 0) > 0:
                    persons = result.get('persons', [])
                    
                    for person in persons:
                        name = person.get('name', 'Unknown')
                        confidence = person.get('confidence', 0)
                        
                        if name != 'Unknown' and confidence > 0.6:
                            # Log attendance
                            attendance_result = self.db.log_attendance(name, person.get('face_id'))
                            
                            if attendance_result.get('success'):
                                message = f"Welcome back {name}! Your attendance has been recorded."
                                print(f"Attendance logged for {name}")
                                self.speech.speak(message)
                                self.web_server.log_attendance_to_csv(name)
                                return  # Success, exit
                            else:
                                print(f"Failed to log attendance for {name}")
                        else:
                            print(f"Unknown person detected (confidence: {confidence:.2f})")
                
                # Wait before next attempt
                time.sleep(1)
            
            # If no recognition after all attempts
            print("No face recognized after multiple attempts")
            self.speech.speak("Face not recognized. Please register your face or try again.")
                
        except Exception as e:
            print(f"Error in face recognition: {e}")
    
    def start(self):
        """Start all system modules"""
        if self.running:
            return
        
        self.running = True
        print("Starting CinfoBot system...")
        
        try:
            # Start database
            if not self.db.start():
                print("ERROR: Failed to start database")
                return
            
            # Start sensor modules
            if not self.dht11.start():
                print("WARNING: DHT11 sensor failed to start")
            
            if not self.proximity.start():
                print("ERROR: Proximity sensor failed to start")
                return
            
            # Start face recognition
            if not self.face_recognition.start():
                print("ERROR: Face recognition failed to start")
                return
            
            print("All modules started successfully!")
            print(f"Web server starting on port {self.config['api_port']}")
            print("System ready for attendance tracking")
            
            # Start web server (this will block)
            self.web_server.start()
            
        except Exception as e:
            print(f"Error starting system: {e}")
            self.stop()
    
    def stop(self):
        """Stop all system modules"""
        if not self.running:
            return
        
        print("Stopping CinfoBot system...")
        self.running = False
        
        # Stop all modules
        self.speech.shutdown()
        self.face_recognition.shutdown()
        self.proximity.shutdown()
        self.dht11.shutdown()
        self.db.stop()
        
        print("System stopped.")
    
    def signal_handler(self, signum, frame):
        """Handle system signals for clean shutdown"""
        print(f"\nReceived signal {signum}, shutting down...")
        self.stop()
        sys.exit(0)

def main():
    """Main entry point"""
    print("=" * 60)
    print("CinfoBot Real Hardware System v2.0")
    print("=" * 60)
    
    try:
        system = CinfoBotSystem()
        system.start()
    except KeyboardInterrupt:
        print("\nShutdown requested by user")
    except Exception as e:
        print(f"System error: {e}")
        import traceback
        traceback.print_exc()
    finally:
        print("System shutdown complete.")

if __name__ == "__main__":
    main()
