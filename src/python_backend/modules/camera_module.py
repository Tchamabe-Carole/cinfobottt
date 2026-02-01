#!/usr/bin/env python3

import logging
import threading
import time
import numpy as np
import cv2

try:
    from picamera2 import Picamera2
    CAMERA_AVAILABLE = True
except ImportError:
    CAMERA_AVAILABLE = False

class CameraModule:
    """Enhanced camera module with automatic face detection, training, and recognition"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        self.enabled = self.config.get('camera.enabled', True)
        
        self.picam = None
        self.is_running = False
        self.capture_thread = None
        self.current_frame = None
        self.frame_lock = threading.Lock()
        
        # Camera settings
        self.width = self.config.get('camera.width', 640)
        self.height = self.config.get('camera.height', 480)
        self.fps = self.config.get('camera.fps', 15)
        
        # Module references
        self.facial_recognition = None
        self.servo_controller = None
        self.recognition_callback = None
        
        # Face detection and training settings
        self.detection_interval = 5  # Process every 5th frame
        self.training_cooldown = 10  # Seconds between training prompts
        self.last_training_prompt = 0
        
        # Current detection data
        self.current_detections = []
        self.detection_lock = threading.Lock()
        
        if not CAMERA_AVAILABLE:
            self.logger.warning("picamera2 not available - camera disabled")
            self.enabled = False
        elif self.enabled:
            self.initialize_camera()
    
    def initialize_camera(self):
        """Initialize picamera2"""
        if not CAMERA_AVAILABLE:
            return False
            
        try:
            self.picam = Picamera2()
            config = self.picam.create_preview_configuration(
                main={"size": (self.width, self.height), "format": "RGB888"}
            )
            self.picam.configure(config)
            self.picam.start()
            time.sleep(2)  # Let camera warm up
            
            self.logger.info(f"picamera2 initialized: {self.width}x{self.height}@{self.fps}fps")
            return True
            
        except Exception as e:
            self.logger.error(f"Error initializing picamera2: {e}")
            return False
    
    def set_modules(self, facial_recognition, servo_controller):
        """Set facial recognition and servo controller modules"""
        self.facial_recognition = facial_recognition
        self.servo_controller = servo_controller
    
    def set_recognition_callback(self, callback):
        """Set callback for recognition events"""
        self.recognition_callback = callback
    
    def start_recognition(self):
        """Start automatic face recognition and training"""
        if not self.enabled or self.is_running:
            return False
            
        self.is_running = True
        self.capture_thread = threading.Thread(target=self._recognition_loop)
        self.capture_thread.daemon = True
        self.capture_thread.start()
        self.logger.info("Automatic face recognition and training started")
        return True
    
    def stop_recognition(self):
        """Stop face recognition"""
        self.is_running = False
        if self.capture_thread and self.capture_thread.is_alive():
            self.capture_thread.join(timeout=3)
        self.logger.info("Face recognition stopped")
    
    def _recognition_loop(self):
        """Main recognition loop with automatic training"""
        frame_count = 0
        
        while self.is_running:
            if not self.picam:
                time.sleep(1)
                continue
                
            try:
                # Capture frame from picamera2
                frame = self.capture_frame()
                if frame is None:
                    time.sleep(0.1)
                    continue
                
                # Store current frame
                with self.frame_lock:
                    self.current_frame = frame.copy()
                
                frame_count += 1
                
                # Process facial recognition periodically
                if frame_count % self.detection_interval == 0 and self.facial_recognition:
                    recognized_faces = self.facial_recognition.recognize_faces(frame)
                    
                    with self.detection_lock:
                        self.current_detections = recognized_faces
                    
                    for face_data in recognized_faces:
                        name = face_data['name']
                        center = face_data['center']
                        person_type = face_data.get('person_type', 'visitor')
                        is_new_face = face_data.get('is_new_face', False)
                        
                        # Track face with servo if available
                        if self.servo_controller and center:
                            self.servo_controller.track_face(center, (frame.shape[1], frame.shape[0]))
                        
                        if is_new_face:
                            # Handle new face detection - automatic training prompt
                            self._handle_new_face_detection(frame)
                        elif name != "Unknown":
                            # Known face recognized - attendance already marked in recognize_faces
                            if self.recognition_callback:
                                self.recognition_callback(name, face_data.get('user_data'), person_type)
                            
                            self.logger.info(f"Recognized: {name} ({person_type})")
                
                time.sleep(1.0 / self.fps)
                
            except Exception as e:
                self.logger.error(f"Error in recognition loop: {e}")
                time.sleep(1)
    
    def _handle_new_face_detection(self, frame):
        """Handle detection of a new unknown face"""
        current_time = time.time()
        
        # Check cooldown to avoid spam training prompts
        if current_time - self.last_training_prompt < self.training_cooldown:
            return
        
        self.last_training_prompt = current_time
        
        # Check if there are faces waiting for training
        if self.facial_recognition.get_pending_training_count() > 0:
            print("\n" + "="*50)
            print("🔍 NEW FACE DETECTED!")
            print("="*50)
            print("A new person has been detected by the system.")
            print("Would you like to register this person?")
            
            # In a real implementation, you might:
            # 1. Send a notification to a web interface
            # 2. Use speech recognition to get the name
            # 3. Use a mobile app to register the person
            # 4. Store the face temporarily until manual registration
            
            # For now, we'll prompt for console input (replace with your preferred method)
            try:
                name = input("\nEnter person's name (or press Enter to skip): ").strip()
                if name:
                    print("Person type:")
                    print("1. Staff")
                    print("2. Visitor")
                    
                    while True:
                        choice = input("Choose (1 for Staff, 2 for Visitor): ").strip()
                        if choice == "1":
                            person_type = "staff"
                            break
                        elif choice == "2":
                            person_type = "visitor"
                            break
                        else:
                            print("Please enter 1 or 2")
                    
                    # Train the new face
                    success = self.facial_recognition.train_new_face(name, person_type)
                    if success:
                        print(f"✅ Successfully registered: {name} ({person_type})")
                        print(f"Attendance has been marked for {name}")
                    else:
                        print(f"❌ Failed to register: {name}")
                else:
                    print("⏭️  Registration skipped")
                    
            except KeyboardInterrupt:
                print("\n⏭️  Registration skipped")
            except Exception as e:
                self.logger.error(f"Error in training prompt: {e}")
    
    def capture_frame(self):
        """Get current frame from camera"""
        if not self.picam:
            return None
            
        try:
            frame = self.picam.capture_array()
            return frame
        except Exception as e:
            self.logger.error(f"Error capturing frame: {e}")
            return None
    
    def get_current_frame_with_overlay(self):
        """Get current frame with face detection overlay"""
        with self.frame_lock:
            if self.current_frame is None:
                return None
            frame = self.current_frame.copy()
        
        with self.detection_lock:
            detections = self.current_detections.copy()
        
        # Draw overlays on frame
        for face_data in detections:
            name = face_data['name']
            location = face_data['location']
            person_type = face_data.get('person_type', 'visitor')
            is_new_face = face_data.get('is_new_face', False)
            confidence = face_data.get('confidence', 0.0)
            
            if location:
                left, top, right, bottom = location
                
                # Choose color based on recognition status
                if is_new_face:
                    color = (0, 255, 255)  # Yellow for new faces
                    label = "New Person"
                elif name != "Unknown":
                    color = (0, 255, 0) if person_type == 'staff' else (0, 165, 255)  # Green for staff, orange for visitors
                    label = f"{name} ({person_type.title()})"
                else:
                    color = (0, 0, 255)  # Red for unknown
                    label = "Unknown"
                
                # Draw rectangle around face
                cv2.rectangle(frame, (left, top), (right, bottom), color, 2)
                
                # Draw label background
                label_size = cv2.getTextSize(label, cv2.FONT_HERSHEY_DUPLEX, 0.6, 1)[0]
                cv2.rectangle(frame, (left, bottom - 35), (left + label_size[0] + 10, bottom), color, cv2.FILLED)
                
                # Draw label text
                cv2.putText(frame, label, (left + 5, bottom - 10), cv2.FONT_HERSHEY_DUPLEX, 0.6, (255, 255, 255), 1)
                
                # Draw confidence if known face
                if name != "Unknown" and not is_new_face:
                    conf_text = f"{confidence:.2f}"
                    cv2.putText(frame, conf_text, (left + 5, top - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.5, color, 1)
        
        return frame
    
    def register_new_user(self, name, person_type='visitor'):
        """Register a new user with current frame"""
        if not self.facial_recognition:
            return False
            
        frame = self.capture_frame()
        if frame is None:
            return False
            
        return self.facial_recognition.register_face(frame, name, person_type)
    
    def train_pending_face(self, name, person_type='visitor'):
        """Train a face that's currently in the training queue"""
        if not self.facial_recognition:
            return False
            
        return self.facial_recognition.train_new_face(name, person_type)
    
    def get_current_detections(self):
        """Get current face detections"""
        with self.detection_lock:
            return self.current_detections.copy()
    
    def stop(self):
        """Stop camera module"""
        self.stop_recognition()
        
        if self.picam:
            try:
                self.picam.stop()
            except:
                pass
        
        self.logger.info("Camera module stopped")
    
    def get_status(self):
        """Get camera status"""
        return {
            'enabled': self.enabled,
            'available': CAMERA_AVAILABLE,
            'is_running': self.is_running,
            'camera_active': self.picam is not None,
            'resolution': f"{self.width}x{self.height}",
            'fps': self.fps,
            'current_detections': len(self.current_detections) if hasattr(self, 'current_detections') else 0
        }