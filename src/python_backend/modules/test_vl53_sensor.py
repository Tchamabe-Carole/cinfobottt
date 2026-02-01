import time
import board
import busio

# Try VL53L0X first
try:
    import adafruit_vl53l0x
    SENSOR_TYPE = "VL53L0X"
except ImportError:
    adafruit_vl53l0x = None
    SENSOR_TYPE = None

# Try VL53L1X if VL53L0X not available
if not SENSOR_TYPE:
    try:
        import adafruit_vl53l1x
        SENSOR_TYPE = "VL53L1X"
    except ImportError:
        adafruit_vl53l1x = None
        SENSOR_TYPE = None

if not SENSOR_TYPE:
    print("Neither VL53L0X nor VL53L1X library is installed. Please install one.")
    exit(1)

# Initialize I2C
print("Initializing I2C bus...")
i2c = busio.I2C(board.SCL, board.SDA)

try:
    if SENSOR_TYPE == "VL53L0X":
        print("Testing VL53L0X sensor...")
        sensor = adafruit_vl53l0x.VL53L0X(i2c)
        while True:
            try:
                dist = sensor.range
                print(f"Distance: {dist} mm")
            except Exception as e:
                print(f"[ERROR] Failed to read VL53L0X: {e}")
            time.sleep(0.5)
    elif SENSOR_TYPE == "VL53L1X":
        print("Testing VL53L1X sensor...")
        sensor = adafruit_vl53l1x.VL53L1X(i2c)
        while True:
            try:
                dist = sensor.distance
                print(f"Distance: {dist} mm")
            except Exception as e:
                print(f"[ERROR] Failed to read VL53L1X: {e}")
            time.sleep(0.5)
    else:
        print("No supported sensor found.")
        exit(1)
except Exception as main_e:
    print(f"[FATAL ERROR] Could not initialize or read sensor: {main_e}")
