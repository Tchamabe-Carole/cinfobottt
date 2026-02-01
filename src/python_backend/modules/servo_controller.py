
#!/usr/bin/env python3

import logging
import time
import threading

try:
    import RPi.GPIO as GPIO
    GPIO_AVAILABLE = True
except ImportError:
    GPIO_AVAILABLE = False

class ServoController:
    """Servo controller for face tracking"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        self.enabled = self.config.get('servo.enabled', True)
        
        # Servo pins (as specified in your requirements)
        self.pan_pin = self.config.get('servo.pan_pin', 17)
        self.tilt_pin = self.config.get('servo.tilt_pin', 18)
        
        # Servo angles
        self.pan_angle = 90  # Center position
        self.tilt_angle = 90  # Center position
        
        # Servo limits
        self.min_angle = 30
        self.max_angle = 150
        
        # PWM objects
        self.pan_servo = None
        self.tilt_servo = None
        
        # Tracking parameters
        self.center_threshold = 50  # pixels
        self.movement_scale = 40    # movement sensitivity
        
        if not GPIO_AVAILABLE:
            self.logger.warning("RPi.GPIO not available - servo control disabled")
            self.enabled = False
        elif self.enabled:
            self.initialize_servos()
    
    def initialize_servos(self):
        """Initialize servo control"""
        if not GPIO_AVAILABLE:
            return False
            
        try:
            GPIO.setmode(GPIO.BCM)
            GPIO.setup(self.pan_pin, GPIO.OUT)
            GPIO.setup(self.tilt_pin, GPIO.OUT)
            
            self.pan_servo = GPIO.PWM(self.pan_pin, 50)  # 50Hz
            self.tilt_servo = GPIO.PWM(self.tilt_pin, 50)
            
            # Start at center position
            self.pan_servo.start(7.5)
            self.tilt_servo.start(7.5)
            
            self.set_servo_angle(self.pan_servo, self.pan_angle)
            self.set_servo_angle(self.tilt_servo, self.tilt_angle)
            
            self.logger.info("Servo controller initialized")
            return True
            
        except Exception as e:
            self.logger.error(f"Error initializing servos: {e}")
            return False
    
    def set_servo_angle(self, servo, angle):
        """Set servo to specific angle"""
        if not self.enabled or not servo:
            return
            
        try:
            duty = 2.5 + (angle / 18.0)
            servo.ChangeDutyCycle(duty)
            time.sleep(0.05)
            servo.ChangeDutyCycle(0)  # Stop signal to prevent jitter
        except Exception as e:
            self.logger.error(f"Error setting servo angle: {e}")
    
    def track_face(self, face_center, frame_size):
        """Track face by adjusting servo positions"""
        if not self.enabled:
            return
            
        face_x, face_y = face_center
        frame_width, frame_height = frame_size
        
        frame_center_x = frame_width // 2
        frame_center_y = frame_height // 2
        
        x_diff = face_x - frame_center_x
        y_diff = face_y - frame_center_y
        
        # Pan adjustment (horizontal)
        if abs(x_diff) > self.center_threshold:
            pan_adjustment = int(x_diff / self.movement_scale)
            new_pan_angle = self.pan_angle - pan_adjustment
            new_pan_angle = max(self.min_angle, min(self.max_angle, new_pan_angle))
            
            if new_pan_angle != self.pan_angle:
                self.pan_angle = new_pan_angle
                self.set_servo_angle(self.pan_servo, self.pan_angle)
                self.logger.debug(f"Pan adjusted to: {self.pan_angle}")
        
        # Tilt adjustment (vertical)
        if abs(y_diff) > self.center_threshold:
            tilt_adjustment = int(y_diff / self.movement_scale)
            new_tilt_angle = self.tilt_angle - tilt_adjustment
            new_tilt_angle = max(self.min_angle, min(self.max_angle, new_tilt_angle))
            
            if new_tilt_angle != self.tilt_angle:
                self.tilt_angle = new_tilt_angle
                self.set_servo_angle(self.tilt_servo, self.tilt_angle)
                self.logger.debug(f"Tilt adjusted to: {self.tilt_angle}")
    
    def center_camera(self):
        """Center the camera to default position"""
        if not self.enabled:
            return
            
        self.pan_angle = 90
        self.tilt_angle = 90
        self.set_servo_angle(self.pan_servo, self.pan_angle)
        self.set_servo_angle(self.tilt_servo, self.tilt_angle)
        self.logger.info("Camera centered")
    
    def get_status(self):
        """Get servo status"""
        return {
            'enabled': self.enabled,
            'available': GPIO_AVAILABLE,
            'pan_angle': self.pan_angle,
            'tilt_angle': self.tilt_angle
        }
    
    def stop(self):
        """Stop servo controller"""
        if self.enabled and GPIO_AVAILABLE:
            try:
                if self.pan_servo:
                    self.pan_servo.stop()
                if self.tilt_servo:
                    self.tilt_servo.stop()
                GPIO.cleanup()
            except:
                pass
        self.logger.info("Servo controller stopped")
