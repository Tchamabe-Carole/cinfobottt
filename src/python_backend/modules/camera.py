#!/usr/bin/env python3

import logging
import time
import threading

class CameraModule:
    """Camera module for capturing images and video"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        self.enabled = self.config.get('camera.enabled', True)
        self.capture_interval = self.config.get('camera.capture_interval', 5.0)  # seconds
        self.is_running = False
        self.capture_thread = None
        self.facial_recognition = None  # For set_modules compatibility
        self.servo_controller = None    # For set_modules compatibility
        self.recognition_callback = None # For set_recognition_callback compatibility
        
        if self.enabled:
            self.logger.info("Camera module initialized")
            self.start_continuous_capture()
        else:
            self.logger.warning("Camera module is disabled in the configuration")
    
    def capture_image(self):
        """Capture a single image"""
        if not self.enabled:
            return None
            
        try:
            # Placeholder for camera image capture logic
            image_path = "/path/to/captured/image.jpg"
            self.logger.info(f"Image captured: {image_path}")
            return image_path
        except Exception as e:
            self.logger.error(f"Error capturing image: {e}")
            return None
    
    def start_continuous_capture(self):
        """Start continuous image capture in background thread"""
        if not self.enabled or self.is_running:
            return False
            
        self.is_running = True
        self.capture_thread = threading.Thread(target=self._continuous_capture_loop)
        self.capture_thread.daemon = True
        self.capture_thread.start()
        self.logger.info("Continuous image capture started")
        return True
    
    def stop_continuous_capture(self):
        """Stop continuous image capture"""
        self.is_running = False
        if self.capture_thread and self.capture_thread.is_alive():
            self.capture_thread.join(timeout=5)
        self.logger.info("Continuous image capture stopped")
    
    def _continuous_capture_loop(self):
        """Background thread loop for continuous image capture"""
        while self.is_running:
            self.capture_image()
            time.sleep(self.capture_interval)
    
    def get_status(self):
        """Get module status information"""
        return {
            'enabled': self.enabled,
            'last_capture': None,  # Placeholder for last capture info
            'is_running': self.is_running
        }
    
    def stop(self):
        """Stop camera module"""
        self.stop_continuous_capture()
        self.logger.info("Camera module stopped")
    
    def set_modules(self, facial_recognition, servo_controller):
        """Set external modules for facial recognition and servo control"""
        self.facial_recognition = facial_recognition
        self.servo_controller = servo_controller
    
    def set_recognition_callback(self, callback):
        """Set callback for facial recognition events"""
        self.recognition_callback = callback
    
    def start_recognition(self):
        """Placeholder for starting face recognition (for compatibility)"""
        self.logger.info("start_recognition called on CameraModule (no-op placeholder)")
        # If you want to trigger something, add logic here
        return True
