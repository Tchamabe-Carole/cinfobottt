#!/usr/bin/env python3

import logging
import time
import threading
from datetime import datetime

try:
    import adafruit_dht
    import board
    DHT_AVAILABLE = True
    DHT_MODERN = True
    print("Modern DHT library loaded successfully")
except ImportError:
    try:
        import Adafruit_DHT
        DHT_AVAILABLE = True
        DHT_MODERN = False
        print("Legacy DHT library loaded")
    except ImportError:
        print("ERROR: DHT libraries not available. Install with: pip install adafruit-circuitpython-dht")
        DHT_AVAILABLE = False

class DHT11Module:
    """DHT11 Temperature and Humidity sensor module"""
    
    def __init__(self, config_manager):
        self.logger = logging.getLogger(__name__)
        self.config = config_manager
        self.pin = self.config.get('sensors.dht11.pin', 4)
        self.enabled = self.config.get('sensors.dht11.enabled', True)
        
        self.last_reading = {'temperature': None, 'humidity': None, 'timestamp': None}
        self.reading_interval = 2.0  # seconds
        self.is_running = False
        self.read_thread = None
        self.temperature = None
        self.humidity = None
        self.last_reading_time = 0
        self.sensor_active = False
        self.sensor = None
        
        if DHT_AVAILABLE:
            try:
                if DHT_MODERN:
                    pin_obj = getattr(board, f'D{self.pin}')
                    self.sensor = adafruit_dht.DHT11(pin_obj)
                else:
                    self.sensor = Adafruit_DHT.DHT11
                self.sensor_active = True
                self.logger.info(f"DHT11 sensor initialized on GPIO pin {self.pin}")
            except Exception as e:
                self.logger.error(f"Error initializing DHT sensor: {e}")
                self.logger.info("Check DHT11 wiring and GPIO pin configuration")
                self.sensor_active = False
        else:
            self.logger.warning("Adafruit_DHT library not available - DHT11 disabled")
            self.enabled = False
        
        if self.enabled:
            self.start_continuous_reading()
    
    def read_sensor(self):
        """Read temperature and humidity from DHT11 sensor"""
        if not self.enabled or not DHT_AVAILABLE:
            return None
            
        try:
            if self.sensor and DHT_AVAILABLE:
                if DHT_MODERN:
                    try:
                        temperature = self.sensor.temperature
                        humidity = self.sensor.humidity
                        if temperature is not None and humidity is not None:
                            self.temperature = temperature
                            self.humidity = humidity
                            self.last_reading_time = time.time()
                            reading = {
                                'temperature': round(temperature, 1),
                                'humidity': round(humidity, 1),
                                'timestamp': time.time()
                            }
                            self.last_reading = reading
                            self.logger.debug(f"DHT11 Reading - Temp: {temperature:.1f}°C, Humidity: {humidity:.1f}%")
                            return reading
                        else:
                            self.logger.warning("DHT11 reading failed - no data")
                            return None
                    except RuntimeError as e:
                        if "Checksum did not validate" not in str(e):
                            self.logger.warning(f"DHT reading error: {e}")
                else:
                    humidity, temperature = Adafruit_DHT.read_retry(self.sensor, self.pin)
                    if humidity is not None and temperature is not None:
                        self.temperature = temperature
                        self.humidity = humidity
                        self.last_reading_time = time.time()
                        reading = {
                            'temperature': round(temperature, 1),
                            'humidity': round(humidity, 1),
                            'timestamp': time.time()
                        }
                        self.last_reading = reading
                        self.logger.debug(f"DHT11 Reading - Temp: {temperature:.1f}°C, Humidity: {humidity:.1f}%")
                        return reading
                    else:
                        self.logger.warning("DHT11 reading failed - no data")
                        return None
                
        except Exception as e:
            self.logger.error(f"Error reading DHT11 sensor: {e}")
            return None
    
    def get_last_reading(self):
        """Get the last successful sensor reading"""
        return self.last_reading.copy()
    
    def start_continuous_reading(self):
        """Start continuous sensor reading in background thread"""
        if not self.enabled or self.is_running:
            return False
            
        self.is_running = True
        self.read_thread = threading.Thread(target=self._continuous_read_loop)
        self.read_thread.daemon = True
        self.read_thread.start()
        self.logger.info("DHT11 continuous reading started")
        return True
    
    def stop_continuous_reading(self):
        """Stop continuous sensor reading"""
        self.is_running = False
        if self.read_thread and self.read_thread.is_alive():
            self.read_thread.join(timeout=5)
        if self.sensor and DHT_MODERN:
            try:
                self.sensor.exit()
            except:
                pass
        self.logger.info("DHT11 continuous reading stopped")
    
    def _continuous_read_loop(self):
        """Background thread loop for continuous reading"""
        consecutive_errors = 0
        max_errors = 10
        while self.is_running:
            try:
                if self.sensor and DHT_AVAILABLE:
                    if DHT_MODERN:
                        try:
                            temperature = self.sensor.temperature
                            humidity = self.sensor.humidity
                            if temperature is not None and humidity is not None:
                                self.temperature = temperature
                                self.humidity = humidity
                                self.last_reading_time = time.time()
                                consecutive_errors = 0
                                self.logger.debug(f"DHT11 Reading - Temp: {temperature:.1f}°C, Humidity: {humidity:.1f}%")
                            else:
                                consecutive_errors += 1
                        except RuntimeError as e:
                            consecutive_errors += 1
                            if "Checksum did not validate" not in str(e):
                                self.logger.warning(f"DHT reading error: {e}")
                    else:
                        humidity, temperature = Adafruit_DHT.read_retry(self.sensor, self.pin)
                        if humidity is not None and temperature is not None:
                            self.temperature = temperature
                            self.humidity = humidity
                            self.last_reading_time = time.time()
                            consecutive_errors = 0
                            self.logger.debug(f"DHT11 Reading - Temp: {temperature:.1f}°C, Humidity: {humidity:.1f}%")
                        else:
                            consecutive_errors += 1
                if consecutive_errors >= max_errors:
                    self.logger.warning("DHT11: Too many consecutive errors, sensor may be disconnected")
                    consecutive_errors = 0
                time.sleep(2.0)
            except Exception as e:
                self.logger.error(f"DHT sensor thread error: {e}")
                consecutive_errors += 1
                time.sleep(5.0)

    def get_status(self):
        """Get module status information"""
        return {
            'enabled': self.enabled,
            'available': DHT_AVAILABLE,
            'pin': self.pin,
            'last_reading': self.last_reading,
            'is_running': self.is_running
        }
    
    def get_readings(self):
        if self.temperature is None or self.humidity is None:
            return {
                'error': 'No sensor data available',
                'sensor_active': self.sensor_active,
                'timestamp': time.time(),
                'temperature': None,
                'humidity': None,
                'temperature_unit': 'C',
                'humidity_unit': '%',
                'last_reading_time': self.last_reading_time
            }
        return {
            'temperature': round(self.temperature, 1),
            'humidity': round(self.humidity, 1),
            'temperature_unit': 'C',
            'humidity_unit': '%',
            'last_reading_time': self.last_reading_time,
            'sensor_active': self.sensor_active,
            'timestamp': time.time()
        }

    def read_sensor(self):
        return self.get_readings()

    def shutdown(self):
        self.stop()
