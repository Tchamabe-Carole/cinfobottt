
#!/usr/bin/env python3
"""
Test script for VL53L0X/VL53L1X proximity sensor
Run this to verify your sensor is working correctly
"""

import time
import logging
from modules.proximity_sensor import ProximitySensor

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] [%(name)s] %(message)s'
)

class MockConfigManager:
    """Mock config manager for testing"""
    pass

def proximity_callback(person_detected, distance):
    """Callback function for proximity events"""
    status = "DETECTED" if person_detected else "LEFT"
    print(f"🚶 Person {status} - Distance: {distance:.1f}cm")

def main():
    print("🤖 CinfoBot Proximity Sensor Test")
    print("=" * 40)
    
    # Create config manager mock
    config_manager = MockConfigManager()
    
    # Initialize proximity sensor
    print("Initializing proximity sensor...")
    proximity = ProximitySensor(config_manager)
    
    # Check if sensor was initialized
    status = proximity.get_status()
    if not status['sensor_available']:
        print("❌ Proximity sensor not available!")
        print("\nTroubleshooting:")
        print("1. Check I2C connection (SDA/SCL pins)")
        print("2. Verify sensor power (3.3V)")
        print("3. Install required library:")
        print("   pip install adafruit-circuitpython-vl53l0x")
        print("   pip install adafruit-circuitpython-vl53l1x")
        return
    
    print(f"✅ {status['sensor_type']} sensor initialized successfully!")
    
    # Set callback
    proximity.proximity_callback = proximity_callback
    
    # Start monitoring
    print("\nStarting proximity monitoring...")
    if not proximity.start_monitoring():
        print("❌ Failed to start monitoring")
        return
    
    print("✅ Monitoring started")
    print(f"📏 Detection distance: {status['detection_distance']}cm")
    print("\n🔍 Move your hand near the sensor to test detection...")
    print("Press Ctrl+C to stop\n")
    
    try:
        # Main test loop
        last_distance = None
        while True:
            current_distance = proximity.get_distance()
            person_detected = proximity.is_person_detected()
            
            # Only print if distance changed significantly
            if current_distance and (not last_distance or abs(current_distance - last_distance) > 5):
                status_icon = "👋" if person_detected else "📏"
                print(f"{status_icon} Distance: {current_distance:.1f}cm")
                last_distance = current_distance
            
            time.sleep(0.5)
            
    except KeyboardInterrupt:
        print("\n\n🛑 Stopping test...")
    
    finally:
        proximity.stop_monitoring()
        print("✅ Test completed")

if __name__ == "__main__":
    main()
