
#!/usr/bin/env python3

import time
import threading
import math

# Try to import Raspberry Pi specific modules
try:
    import RPi.GPIO as GPIO
    from adafruit_servokit import ServoKit
    RPi_available = True
except ImportError:
    print("Warning: Raspberry Pi GPIO modules not available, using mock implementation")
    RPi_available = False

class EnhancedServoControlModule:
    def __init__(self, config):
        """Initialize enhanced servo control for camera tracking"""
        self.config = config
        self.running = False
        
        # Servo configuration
        self.pan_channel = 0  # Pan servo on channel 0
        self.tilt_channel = 1  # Tilt servo on channel 1
        
        # Servo limits (in degrees)
        self.pan_min = -90
        self.pan_max = 90
        self.tilt_min = -45
        self.tilt_max = 45
        
        # Current positions
        self.current_pan = 0
        self.current_tilt = 0
        self.target_pan = 0
        self.target_tilt = 0
        
        # Tracking parameters
        self.tracking_enabled = True
        self.smooth_factor = 0.4  # Increased for smoother tracking
        self.movement_threshold = 3  # Minimum movement threshold
        self.max_movement_speed = 2  # Maximum degrees per update
        
        # Face tracking state
        self.face_detected = False
        self.last_face_center = None
        self.face_lost_time = 0
        self.search_pattern_active = False
        
        # Initialize hardware
        self.kit = None
        if RPi_available:
            try:
                self.kit = ServoKit(channels=16)  # PCA9685 servo driver
                self._setup_servos()
                print("Enhanced servo control initialized")
            except Exception as e:
                print(f"Error initializing servo hardware: {e}")
                RPi_available = False
        
        if not RPi_available:
            print("Using mock servo implementation")
        
        # Start control thread
        self.control_thread = None
    
    def _setup_servos(self):
        """Setup servo parameters for Tower Pro SG90"""
        if self.kit:
            # Configure servo parameters for SG90
            self.kit.servo[self.pan_channel].set_pulse_width_range(500, 2500)
            self.kit.servo[self.tilt_channel].set_pulse_width_range(500, 2500)
            
            # Set actuation range
            self.kit.servo[self.pan_channel].actuation_range = 180
            self.kit.servo[self.tilt_channel].actuation_range = 180
            
            # Move to center position smoothly
            self.move_to_position(0, 0)
    
    def start(self):
        """Start servo control"""
        self.running = True
        self.control_thread = threading.Thread(target=self._control_loop, daemon=True)
        self.control_thread.start()
        print("Enhanced servo control started")
    
    def stop(self):
        """Stop servo control"""
        self.running = False
        if self.control_thread:
            self.control_thread.join(timeout=1.0)
        # Return to center position
        self.move_to_position(0, 0)
        print("Enhanced servo control stopped")
    
    def _control_loop(self):
        """Main control loop for smooth servo movement"""
        while self.running:
            try:
                # Smooth movement towards target
                pan_diff = self.target_pan - self.current_pan
                tilt_diff = self.target_tilt - self.current_tilt
                
                # Apply movement limits for smooth motion
                if abs(pan_diff) > self.movement_threshold:
                    movement = min(abs(pan_diff), self.max_movement_speed)
                    self.current_pan += movement if pan_diff > 0 else -movement
                
                if abs(tilt_diff) > self.movement_threshold:
                    movement = min(abs(tilt_diff), self.max_movement_speed)
                    self.current_tilt += movement if tilt_diff > 0 else -movement
                
                # Update servo positions
                self._update_servo_positions()
                
                # Check for face tracking timeout
                if self.face_detected and time.time() - self.face_lost_time > 3.0:
                    self.face_detected = False
                    self._start_search_pattern()
                
                time.sleep(0.05)  # 20Hz update rate
                
            except Exception as e:
                print(f"Servo control loop error: {e}")
                time.sleep(1.0)
    
    def track_face(self, face_center, frame_size):
        """Enhanced face tracking with smooth movement"""
        if not self.tracking_enabled or not self.running:
            return
        
        frame_width, frame_height = frame_size
        face_x, face_y = face_center
        
        # Update face detection state
        self.face_detected = True
        self.face_lost_time = time.time()
        self.search_pattern_active = False
        self.last_face_center = face_center
        
        # Calculate center offset
        center_x = frame_width // 2
        center_y = frame_height // 2
        
        error_x = face_x - center_x
        error_y = face_y - center_y
        
        # Convert pixel error to angle with improved sensitivity
        # Adjust these based on camera field of view and distance
        angle_per_pixel_x = 45.0 / frame_width  # Horizontal FOV
        angle_per_pixel_y = 30.0 / frame_height  # Vertical FOV
        
        # Calculate target angles with smoothing
        pan_adjustment = error_x * angle_per_pixel_x * self.smooth_factor
        tilt_adjustment = -error_y * angle_per_pixel_y * self.smooth_factor  # Invert Y
        
        # Update target positions
        self.target_pan = max(self.pan_min, min(self.pan_max, 
                                               self.current_pan + pan_adjustment))
        self.target_tilt = max(self.tilt_min, min(self.tilt_max, 
                                                 self.current_tilt + tilt_adjustment))
        
        print(f"Tracking face at ({face_x}, {face_y}) -> target pan: {self.target_pan:.1f}°, tilt: {self.target_tilt:.1f}°")
    
    def _start_search_pattern(self):
        """Start search pattern when face is lost"""
        if not self.search_pattern_active:
            self.search_pattern_active = True
            threading.Thread(target=self._search_for_face, daemon=True).start()
    
    def _search_for_face(self):
        """Search pattern to find lost face"""
        print("Starting face search pattern")
        
        # Search pattern: sweep horizontally first, then vertically
        search_positions = [
            (30, 0), (-30, 0), (0, 20), (0, -20),  # Quick scan
            (60, 10), (-60, 10), (0, 0)  # Wide scan and return to center
        ]
        
        for pan, tilt in search_positions:
            if not self.search_pattern_active or self.face_detected:
                break
            
            self.target_pan = max(self.pan_min, min(self.pan_max, pan))
            self.target_tilt = max(self.tilt_min, min(self.tilt_max, tilt))
            
            time.sleep(1.0)  # Wait at each position
        
        # Return to center if no face found
        if not self.face_detected:
            self.target_pan = 0
            self.target_tilt = 0
        
        self.search_pattern_active = False
    
    def move_to_position(self, pan_angle, tilt_angle):
        """Move servos to specific angles immediately"""
        # Clamp angles to limits
        pan_angle = max(self.pan_min, min(self.pan_max, pan_angle))
        tilt_angle = max(self.tilt_min, min(self.tilt_max, tilt_angle))
        
        self.target_pan = pan_angle
        self.target_tilt = tilt_angle
        self.current_pan = pan_angle
        self.current_tilt = tilt_angle
        
        self._update_servo_positions()
    
    def _update_servo_positions(self):
        """Update physical servo positions"""
        if RPi_available and self.kit:
            try:
                # Convert angles to servo positions (0-180 degrees)
                pan_servo_pos = int(self.current_pan + 90)  # Convert -90:90 to 0:180
                tilt_servo_pos = int(self.current_tilt + 90)  # Convert -90:90 to 0:180
                
                # Clamp to servo range
                pan_servo_pos = max(0, min(180, pan_servo_pos))
                tilt_servo_pos = max(0, min(180, tilt_servo_pos))
                
                self.kit.servo[self.pan_channel].angle = pan_servo_pos
                self.kit.servo[self.tilt_channel].angle = tilt_servo_pos
                
            except Exception as e:
                print(f"Error updating servo positions: {e}")
        else:
            # Mock implementation
            print(f"Mock servo positions - Pan: {self.current_pan:.1f}°, Tilt: {self.current_tilt:.1f}°")
    
    def center_camera(self):
        """Move camera to center position"""
        self.move_to_position(0, 0)
        print("Camera centered")
    
    def set_tracking_enabled(self, enabled):
        """Enable or disable face tracking"""
        self.tracking_enabled = enabled
        if not enabled:
            self.face_detected = False
            self.search_pattern_active = False
        print(f"Face tracking {'enabled' if enabled else 'disabled'}")
    
    def get_position(self):
        """Get current servo positions"""
        return {
            "pan": self.current_pan,
            "tilt": self.current_tilt,
            "target_pan": self.target_pan,
            "target_tilt": self.target_tilt,
            "tracking_enabled": self.tracking_enabled,
            "face_detected": self.face_detected
        }
    
    def calibrate_servos(self):
        """Calibrate servo positions"""
        print("Starting servo calibration...")
        
        # Test movement range
        positions = [(0, 0), (45, 30), (-45, -30), (0, 0)]
        
        for pan, tilt in positions:
            self.move_to_position(pan, tilt)
            time.sleep(1.0)
        
        print("Servo calibration complete")
    
    def shutdown(self):
        """Clean shutdown"""
        self.stop()
        if RPi_available and self.kit:
            try:
                # Disable servos
                self.kit.servo[self.pan_channel].angle = None
                self.kit.servo[self.tilt_channel].angle = None
            except:
                pass
