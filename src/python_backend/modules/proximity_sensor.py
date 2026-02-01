
#!/usr/bin/env python3

import time
import logging
from threading import Thread, Event
import board
import busio

# Try to import VL53L0X library
try:
    import adafruit_vl53l0x
    VL53L0X_AVAILABLE = True
except ImportError:
    print("VL53L0X library not available. Install with: pip install adafruit-circuitpython-vl53l0x")
    VL53L0X_AVAILABLE = False

# Try to import VL53L1X library as alternative
try:
    import adafruit_vl53l1x
    VL53L1X_AVAILABLE = True
except ImportError:
    print("VL53L1X library not available. Install with: pip install adafruit-circuitpython-vl53l1x")
    VL53L1X_AVAILABLE = False

class ProximitySensor:
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.logger = logging.getLogger(__name__)
        
        # Sensor configuration
        self.detection_distance = 200  # cm (2 meters)
        self.invalid_distance = 819    # cm (invalid reading value)
        self.sampling_rate = 0.1  # seconds between readings
        self.stable_readings = 3  # number of consistent readings needed
        
        # State management
        self.sensor = None
        self.sensor_type = None
        self.is_running = False
        self.stop_event = Event()
        self.thread = None
        
        # Detection state
        self.current_distance = None
        self.person_detected = False
        self.reading_buffer = []
        self.last_state_change = 0
        self.debounce_time = 1.0  # seconds
        
        # Callback for proximity events
        self.proximity_callback = None
        
        self.initialize_sensor()
        self.start_monitoring()
    
    def initialize_sensor(self):
        """Initialize the VL53L0X or VL53L1X sensor"""
        try:
            # Create I2C interface
            i2c = busio.I2C(board.SCL, board.SDA)
            
            # Try VL53L0X first
            if VL53L0X_AVAILABLE:
                try:
                    self.sensor = adafruit_vl53l0x.VL53L0X(i2c)
                    self.sensor_type = "VL53L0X"
                    
                    # Configure sensor settings
                    self.sensor.measurement_timing_budget = 33000  # 33ms timing budget
                    
                    self.logger.info(f"VL53L0X sensor initialized successfully")
                    return True
                except Exception as e:
                    self.logger.warning(f"Failed to initialize VL53L0X: {e}")
            
            # Try VL53L1X as fallback
            if VL53L1X_AVAILABLE:
                try:
                    self.sensor = adafruit_vl53l1x.VL53L1X(i2c)
                    self.sensor_type = "VL53L1X"
                    
                    # Configure sensor settings
                    self.sensor.distance_mode = 1  # Short distance mode
                    self.sensor.timing_budget = 100  # 100ms timing budget
                    
                    self.logger.info(f"VL53L1X sensor initialized successfully")
                    return True
                except Exception as e:
                    self.logger.warning(f"Failed to initialize VL53L1X: {e}")
            
            # If we get here, no sensor could be initialized
            self.logger.error("No proximity sensor could be initialized")
            return False
            
        except Exception as e:
            self.logger.error(f"Error initializing proximity sensor: {e}")
            return False
    
    def start_monitoring(self):
        """Start proximity monitoring in a separate thread"""
        if not self.sensor:
            self.logger.error("Cannot start monitoring - sensor not initialized")
            return False
        
        if self.is_running:
            self.logger.warning("Proximity monitoring already running")
            return True
        
        self.is_running = True
        self.stop_event.clear()
        self.thread = Thread(target=self._monitoring_loop, daemon=True)
        self.thread.start()
        
        self.logger.info(f"Proximity monitoring started with {self.sensor_type}")
        return True
    
    def stop_monitoring(self):
        """Stop proximity monitoring"""
        if not self.is_running:
            return
        
        self.is_running = False
        self.stop_event.set()
        
        if self.thread and self.thread.is_alive():
            self.thread.join(timeout=2.0)
        
        self.logger.info("Proximity monitoring stopped")
    
    def _monitoring_loop(self):
        """Main monitoring loop running in separate thread"""
        consecutive_errors = 0
        max_errors = 10
        
        while self.is_running and not self.stop_event.is_set():
            try:
                # Read distance from sensor
                if self.sensor_type == "VL53L0X":
                    distance_mm = self.sensor.range
                    distance_cm = distance_mm / 10
                elif self.sensor_type == "VL53L1X":
                    distance_mm = self.sensor.distance
                    distance_cm = distance_mm / 10
                else:
                    raise Exception("Unknown sensor type")

                # Check for valid reading
                if distance_cm > 0 and distance_cm < 400:  # Valid range 0-4m
                    self.current_distance = distance_cm
                    detected = distance_cm < self.detection_distance
                    self.logger.info(f"Proximity Reading - Distance: {distance_cm:.1f}cm, person detected: {detected}")
                    self._process_reading(distance_cm)
                    consecutive_errors = 0
                else:
                    # Invalid reading, set to 819cm
                    self.current_distance = self.invalid_distance
                    self.logger.info(f"Proximity Reading - Invalid reading: {self.invalid_distance}cm, person detected: False")
                    if self.person_detected:
                        self.person_detected = False
                        self.last_state_change = time.time()
            except Exception as e:
                consecutive_errors += 1
                self.logger.error(f"Error reading proximity sensor: {e}")
                if consecutive_errors >= max_errors:
                    self.logger.error("Too many consecutive errors, stopping monitoring")
                    break
            # Wait before next reading
            time.sleep(self.sampling_rate)
        self.is_running = False
    
    def _process_reading(self, distance):
        """Process distance reading and detect presence changes"""
        current_time = time.time()
        
        # Add to reading buffer
        self.reading_buffer.append(distance <= self.detection_distance)
        
        # Keep buffer size manageable
        if len(self.reading_buffer) > self.stable_readings * 2:
            self.reading_buffer = self.reading_buffer[-self.stable_readings:]
        
        # Need enough readings for stable detection
        if len(self.reading_buffer) < self.stable_readings:
            return
        
        # Check if last N readings are consistent
        recent_readings = self.reading_buffer[-self.stable_readings:]
        person_present = all(recent_readings) or sum(recent_readings) >= (self.stable_readings - 1)
        
        # Debounce state changes
        if current_time - self.last_state_change < self.debounce_time:
            return
        
        # Check for state change
        if person_present != self.person_detected:
            self.person_detected = person_present
            self.last_state_change = current_time
            
            # Log state change
            status = "detected" if person_present else "left"
            self.logger.info(f"Person {status} at {distance:.1f}cm")
            
            # Trigger callback if available
            if self.proximity_callback:
                try:
                    self.proximity_callback(person_present, distance)
                except Exception as e:
                    self.logger.error(f"Error in proximity callback: {e}")
    
    def get_distance(self):
        """Get current distance reading (cm), returns 819 if invalid"""
        return self.current_distance if self.current_distance is not None else self.invalid_distance

    def is_person_detected(self):
        """Check if person is currently detected (distance < 200cm)"""
        return self.current_distance is not None and self.current_distance < self.detection_distance

    def get_status(self):
        """Get detailed sensor status for API"""
        distance = self.get_distance()
        detected = self.is_person_detected()
        return {
            'sensor_type': self.sensor_type,
            'is_running': self.is_running,
            'person_detected': detected,
            'distance_cm': distance,
            'detection_distance': self.detection_distance,
            'sensor_available': self.sensor is not None
        }
    
    def set_detection_distance(self, distance_cm):
        """Set detection distance in centimeters"""
        if 10 <= distance_cm <= 400:
            self.detection_distance = distance_cm
            self.logger.info(f"Detection distance set to {distance_cm}cm")
        else:
            self.logger.warning(f"Invalid detection distance: {distance_cm}cm")
    
    def calibrate(self):
        """Perform sensor calibration"""
        if not self.sensor:
            return False
        
        try:
            self.logger.info("Starting proximity sensor calibration...")
            
            # Take several readings for calibration
            readings = []
            for i in range(10):
                if self.sensor_type == "VL53L0X":
                    distance = self.sensor.range / 10  # Convert mm to cm
                elif self.sensor_type == "VL53L1X":
                    distance = self.sensor.distance / 10  # Convert mm to cm
                
                if distance > 0:
                    readings.append(distance)
                time.sleep(0.1)
            
            if readings:
                avg_distance = sum(readings) / len(readings)
                self.logger.info(f"Calibration complete. Average distance: {avg_distance:.1f}cm")
                return True
            else:
                self.logger.error("Calibration failed - no valid readings")
                return False
                
        except Exception as e:
            self.logger.error(f"Calibration error: {e}")
            return False

    def __del__(self):
        """Cleanup when object is destroyed"""
        self.stop_monitoring()
