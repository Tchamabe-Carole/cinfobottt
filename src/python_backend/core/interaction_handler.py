
#!/usr/bin/env python3

"""
Interaction Handler
------------------
Handles all person interactions and voice command processing.
"""

import time
import threading
from time import sleep

class InteractionHandler:
    """Handles person interactions and voice commands"""
    
    def __init__(self, modules, config, logger):
        self.modules = modules
        self.config = config
        self.logger = logger
        self.screen_active = False
        self.current_session = None
    
    def handle_proximity_event(self, event_type, event_data):
        """Handle proximity sensor events"""
        self.logger.info(f"Proximity event: {event_type}")
        
        if event_type == 'person_detected':
            self.on_person_approached(event_data)
        elif event_type == 'person_left':
            self.on_person_left(event_data)
    
    def on_person_approached(self, event_data):
        """Handle when someone approaches the kiosk"""
        self.logger.info("Person approached - starting interaction sequence")
        
        # Wake screen
        self.screen_active = True
        
        # Stop any advertisements/hologram display
        self.modules['hologram'].clear()
        
        # Center camera
        self.modules['servo'].center_camera()
        
        # Start face recognition process
        threading.Thread(target=self.process_person_interaction, daemon=True).start()
    
    def process_person_interaction(self):
        """Main interaction process when someone approaches"""
        try:
            # Wait a moment for person to stabilize in front of camera
            sleep(1)
            
            # Attempt face recognition
            recognition_result = self.modules['face_recognition'].recognize_face_from_proximity()
            
            if 'error' in recognition_result:
                self.logger.error(f"Face recognition error: {recognition_result['error']}")
                return
            
            if recognition_result['status'] == 'known_person':
                # Known person - greet and log attendance
                name = recognition_result['name']
                greeting = recognition_result['greeting']
                
                # Speak greeting
                self.modules['nlp'].speak(greeting)
                
                self.logger.info(f"Known person detected: {name}")
                
                # Start listening for voice commands
                self.start_voice_command_session(name)
                
            elif recognition_result['status'] == 'unknown_person':
                # Unknown person - ask for name
                greeting = recognition_result['greeting']
                
                # Speak greeting and name request
                self.modules['nlp'].speak(greeting)
                
                # Start name collection process
                self.collect_new_person_info()
                
            else:
                # No face detected - ask person to look at camera
                greeting = recognition_result.get('greeting', 
                    'Please look at the camera so I can assist you.')
                self.modules['nlp'].speak(greeting)
                
                # Try again after a moment
                sleep(2)
                if self.screen_active:  # Check if person is still there
                    self.process_person_interaction()
        
        except Exception as e:
            self.logger.error(f"Error in person interaction: {e}")
    
    def collect_new_person_info(self):
        """Collect information from a new person"""
        try:
            # Ask for name with option to skip
            name_request = self.modules['nlp'].get_response('name_request')
            self.modules['nlp'].speak(f"{name_request} You can speak your name or type it. Say 'rather not say' to skip.")
            
            # Listen for speech input
            speech_result = self.modules['nlp'].listen_for_speech(timeout=10)
            
            name = None
            if 'text' in speech_result and speech_result['text']:
                text = speech_result['text'].strip()
                
                if 'rather not say' in text.lower() or 'prefer not' in text.lower():
                    # Anonymous registration
                    name = f"Anonymous_{int(time.time())}"
                    self.modules['nlp'].speak("No problem. I'll register you anonymously for security purposes.")
                else:
                    # Extract name from speech
                    name = text.title()  # Capitalize properly
                    self.modules['nlp'].speak(f"Nice to meet you, {name}! I'll now register your face.")
            
            if name:
                # Start face training
                training_result = self.modules['face_recognition'].start_face_training(name)
                
                if training_result['status'] == 'training_started':
                    self.modules['nlp'].speak("Please look at the camera while I learn your face. This will take a few seconds.")
                    
                    # Wait for training to complete
                    while self.modules['face_recognition'].training_mode:
                        sleep(0.5)
                    
                    # Get training result
                    training_status = self.modules['face_recognition'].get_training_status()
                    
                    # Welcome message
                    welcome_msg = self.modules['nlp'].get_response('welcome_new').format(name)
                    attendance_msg = self.modules['nlp'].get_response('attendance_logged')
                    
                    self.modules['nlp'].speak(f"{welcome_msg} {attendance_msg}")
                    
                    # Start voice command session
                    self.start_voice_command_session(name)
            else:
                # Fallback if no name provided
                self.modules['nlp'].speak("I'll register you anonymously for security purposes.")
                anonymous_name = f"Anonymous_{int(time.time())}"
                self.modules['face_recognition'].start_face_training(anonymous_name)
        
        except Exception as e:
            self.logger.error(f"Error collecting new person info: {e}")
    
    def start_voice_command_session(self, person_name):
        """Start listening for voice commands from the person"""
        try:
            help_question = self.modules['nlp'].get_response('help_question')
            self.modules['nlp'].speak(help_question)
            
            # Listen for commands for up to 30 seconds
            session_timeout = time.time() + 30
            
            while self.screen_active and time.time() < session_timeout:
                # Listen for speech
                speech_result = self.modules['nlp'].listen_for_speech(timeout=5)
                
                if 'text' in speech_result and speech_result['text']:
                    command_text = speech_result['text']
                    self.logger.info(f"Voice command from {person_name}: {command_text}")
                    
                    # Process the command
                    command_result = self.modules['nlp'].process_voice_command(command_text)
                    
                    if command_result['type'] == 'directions':
                        self.handle_directions_request(command_result['location'], person_name)
                        
                    elif command_result['type'] == 'emergency':
                        self.handle_emergency_request(person_name)
                        
                    elif command_result['type'] == 'greeting':
                        self.modules['nlp'].speak(command_result['response'])
                        
                    else:
                        # Unknown command
                        self.modules['nlp'].speak(command_result['response'])
                        self.modules['nlp'].speak(help_question)  # Ask again
                    
                    # Reset session timeout after each interaction
                    session_timeout = time.time() + 30
                
                sleep(0.1)
        
        except Exception as e:
            self.logger.error(f"Error in voice command session: {e}")
    
    def handle_directions_request(self, location, person_name):
        """Handle direction requests"""
        try:
            # Get directions from TaskManager logic
            from services.TaskManager import TaskManager
            directions = TaskManager.getLocationDirections(location, self.modules['nlp'].current_language)
            
            # Speak directions
            self.modules['nlp'].speak(directions)
            
            # Display on hologram if available
            if location.lower() in ['reception', 'auditorium', 'cafeteria', 'library']:
                self.modules['hologram'].display(f"{location.lower()}_map")
            
            # Log the request
            self.modules['db'].add_frequent_destination(person_name, location)
            
            self.logger.info(f"Provided directions to {location} for {person_name}")
        
        except Exception as e:
            self.logger.error(f"Error handling directions request: {e}")
            self.modules['nlp'].speak("I'm sorry, I had trouble finding directions to that location.")
    
    def handle_emergency_request(self, person_name):
        """Handle emergency assistance requests"""
        try:
            # Log emergency alert
            alert_data = {
                'message': f'Emergency assistance requested by {person_name}',
                'location': 'Main Kiosk',
                'person': person_name,
                'timestamp': time.time()
            }
            
            # Log to admin dashboard
            self.modules['admin'].log_emergency_alert(alert_data)
            
            # Speak emergency response
            emergency_msg = self.modules['nlp'].get_response('emergency_alert')
            self.modules['nlp'].speak(emergency_msg)
            
            # Display emergency hologram
            self.modules['hologram'].display('emergency')
            
            self.logger.warning(f"Emergency alert triggered by {person_name}")
        
        except Exception as e:
            self.logger.error(f"Error handling emergency request: {e}")
    
    def on_person_left(self, event_data):
        """Handle when person leaves the detection area"""
        self.logger.info("Person left - returning to idle state")
        
        # Deactivate screen after a delay
        threading.Timer(5.0, self.return_to_idle).start()
    
    def return_to_idle(self):
        """Return system to idle state"""
        proximity_module = self.modules.get('proximity')
        if not proximity_module or not proximity_module.is_person_detected():
            self.screen_active = False
            self.current_session = None
            
            # Center camera
            self.modules['servo'].center_camera()
            
            # Clear hologram
            self.modules['hologram'].clear()
            
            # Start showing advertisements after 5 seconds
            threading.Timer(5.0, self.start_advertisements).start()
            
            self.logger.info("System returned to idle state")
    
    def start_advertisements(self):
        """Start showing advertisements when idle"""
        if not self.screen_active:
            # Get active advertisements
            ads = self.modules['admin'].get_active_advertisements()
            
            if ads:
                # Start advertisement cycle
                threading.Thread(target=self.cycle_advertisements, args=(ads,), daemon=True).start()
    
    def cycle_advertisements(self, advertisements):
        """Cycle through advertisements"""
        ad_index = 0
        
        while not self.screen_active and advertisements:
            ad = advertisements[ad_index]
            duration = ad.get('duration', 10)
            
            # Display advertisement (this would be handled by the frontend)
            self.logger.info(f"Displaying advertisement: {ad['title']}")
            
            # Sleep for advertisement duration
            sleep(duration)
            
            # Move to next advertisement
            ad_index = (ad_index + 1) % len(advertisements)
