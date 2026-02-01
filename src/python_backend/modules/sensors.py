
#!/usr/bin/env python3

import time
import random
import threading

# Try to import Raspberry Pi specific modules
try:
    import RPi.GPIO as GPIO
    from smbus2 import SMBus
    RPi_available = True
except ImportError:
    print("Warning: Raspberry Pi GPIO modules not available, using mock implementation")
    RPi_available = False

# Try to import temperature sensor module
try:
    import adafruit_dht
    import board
    DHT_available = True
except ImportError:
    print("Warning: DHT sensor module not available, using mock implementation")
    DHT_available = False

class SensorModule:
    def __init__(self, config, db):
        """Initialize the sensor module for temperature and proximity sensing"""
        self.config = config
        self.db = db
        self.running = False
        self.thread = None
        
        # Temperature sensors
        self.room_temperature = 22.0  # Default room temperature in Celsius
        self.external_temperature = 18.0  # Default external temperature in Celsius
        self.humidity = 50.0  # Default humidity percentage
        
        # Proximity sensor
        self.proximity_pin = self.config.get('proximity_pin', 23)
        self.last_presence_time = 0
        self.presence_detected = False
        
        # DHT sensor setup (if available)
        self.dht_sensor = None
        if DHT_available:
            dht_pin = self.config.get('dht_pin', board.D4)
            dht_type = self.config.get('dht_type', 22)  # DHT22 by default
            
            if dht_type == 11:
                self.dht_sensor = adafruit_dht.DHT11(dht_pin)
            else:
                self.dht_sensor = adafruit_dht.DHT22(dht_pin)
        
        # GPIO setup (if available)
        if RPi_available:
            GPIO.setmode(GPIO.BCM)
            GPIO.setup(self.proximity_pin, GPIO.IN)
            # Add event detection for the proximity sensor
            GPIO.add_event_detect(self.proximity_pin, GPIO.BOTH, callback=self._proximity_callback)
    
    def start(self):
        """Start the sensor monitoring thread"""
        if self.running:
            return
            
        self.running = True
        self.thread = threading.Thread(target=self._sensor_thread)
        self.thread.daemon = True
        self.thread.start()
    
    def stop(self):
        """Stop the sensor monitoring thread"""
        self.running = False
        if self.thread:
            self.thread.join(timeout=1.0)
    
    def _proximity_callback(self, channel):
        """Callback for proximity sensor changes"""
        if not RPi_available:
            return
            
        # Read the current state of the proximity sensor
        current_state = GPIO.input(self.proximity_pin)
        
        if current_state == GPIO.HIGH:  # Object detected
            self.presence_detected = True
            self.last_presence_time = time.time()
            print("Proximity sensor: Object detected")
        else:  # No object detected
            self.presence_detected = False
            print("Proximity sensor: No object detected")
    
    def _sensor_thread(self):
        """Background thread for monitoring sensors"""
        update_interval = self.config.get('sensor_update_interval', 2.0)
        
        while self.running:
            try:
                # Update temperature readings
                self._update_temperature()
                
                # In simulation mode, update the proximity sensor randomly
                if not RPi_available and random.random() < 0.05:  # 5% chance per update
                    self.presence_detected = not self.presence_detected
                    if self.presence_detected:
                        self.last_presence_time = time.time()
                        print("Simulated proximity: Object detected")
                    else:
                        print("Simulated proximity: No object detected")
                
                # Log sensor data periodically
                self.db.log_sensor_data({
                    'room_temperature': self.room_temperature,
                    'external_temperature': self.external_temperature,
                    'humidity': self.humidity,
                    'presence_detected': self.presence_detected
                })
                
                # Wait for the next update
                time.sleep(update_interval)
                
            except Exception as e:
                print(f"Sensor thread error: {str(e)}")
                time.sleep(1.0)
    
    def _update_temperature(self):
        """Update temperature and humidity readings"""
        if DHT_available and self.dht_sensor:
            try:
                # Read from the DHT sensor
                self.humidity = self.dht_sensor.humidity
                self.room_temperature = self.dht_sensor.temperature
                print(f"DHT Reading - Temp: {self.room_temperature:.1f}°C, Humidity: {self.humidity:.1f}%")
            except Exception as e:
                print(f"Error reading from DHT sensor: {str(e)}")
                # Small random variations for simulation
                self._simulate_temperature_changes()
        else:
            # Simulate temperature readings
            self._simulate_temperature_changes()
    
    def _simulate_temperature_changes(self):
        """Simulate small changes in temperature and humidity for testing"""
        # Add small random variations to simulate real changes
        self.room_temperature += random.uniform(-0.2, 0.2)
        self.external_temperature += random.uniform(-0.3, 0.3)
        self.humidity += random.uniform(-1.0, 1.0)
        
        # Keep values in realistic ranges
        self.room_temperature = max(15.0, min(30.0, self.room_temperature))
        self.external_temperature = max(5.0, min(35.0, self.external_temperature))
        self.humidity = max(30.0, min(90.0, self.humidity))
    
    def get_temperature_data(self):
        """Get the current temperature and humidity readings"""
        return {
            'room_temperature': round(self.room_temperature, 1),
            'external_temperature': round(self.external_temperature, 1),
            'humidity': round(self.humidity, 1),
            'timestamp': time.strftime('%Y-%m-%d %H:%M:%S')
        }
    
    def is_presence_detected(self):
        """Check if the proximity sensor detects presence"""
        # If using real sensors, return the actual value
        if RPi_available:
            return self.presence_detected
        
        # For simulation, return True if presence was detected within the last 10 seconds
        if self.presence_detected:
            return True
        elif time.time() - self.last_presence_time < 10:
            return True
        else:
            return False
    
    def shutdown(self):
        """Clean shutdown of the sensor module"""
        self.stop()
        
        if DHT_available and self.dht_sensor:
            self.dht_sensor.exit()
        
        if RPi_available:
            GPIO.cleanup()
