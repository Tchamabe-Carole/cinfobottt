
#!/usr/bin/env python3

import os
import sys
import subprocess
import time
import tempfile

def check_and_install_system_dependencies():
    """Check and install system dependencies for Raspberry Pi"""
    print("Checking system dependencies...")
    
    system_deps = [
        'python3-dev',
        'python3-pip',
        'libatlas-base-dev',
        'libjasper-dev',
        'libqtgui4',
        'libqt4-test',
        'libhdf5-dev',
        'libhdf5-serial-dev',
        'libatlas-base-dev',
        'libjasper-dev',
        'libqtgui4',
        'libqt4-test',
        'portaudio19-dev',
        'python3-pyaudio',
        'espeak',
        'espeak-data'
    ]
    
    try:
        # Update package list
        print("Updating package list...")
        subprocess.run(['sudo', 'apt', 'update'], check=True, capture_output=True)
        
        # Install system dependencies
        for dep in system_deps:
            try:
                result = subprocess.run(['dpkg', '-l', dep], capture_output=True, text=True)
                if result.returncode != 0:
                    print(f"Installing {dep}...")
                    subprocess.run(['sudo', 'apt', 'install', '-y', dep], check=True)
            except subprocess.CalledProcessError:
                print(f"Warning: Could not install {dep}")
    
    except subprocess.CalledProcessError as e:
        print(f"Error updating system packages: {e}")

def check_dependencies():
    """Check if required Python dependencies are installed"""
    dependencies = [
        'opencv-python',
        'face-recognition',
        'flask',
        'flask-cors',
        'smbus2',
        'adafruit-circuitpython-dht',
        'pyttsx3',
        'speechrecognition',
        'VL53L0X',
        'adafruit-circuitpython-servokit',
        'RPi.GPIO'
    ]
    
    missing = []
    for dep in dependencies:
        try:
            module_name = dep.replace('-', '_').lower()
            if module_name == 'opencv_python':
                module_name = 'cv2'
            elif module_name == 'speechrecognition':
                module_name = 'speech_recognition'
            elif module_name == 'rpi.gpio':
                module_name = 'RPi.GPIO'
            
            __import__(module_name)
            print(f"✓ {dep}")
        except ImportError:
            missing.append(dep)
            print(f"✗ {dep} - MISSING")
    
    if missing:
        print(f"\nInstalling {len(missing)} missing dependencies...")
        
        # Install requirements from file
        requirements_file = os.path.join(os.path.dirname(__file__), 'requirements.txt')
        if os.path.exists(requirements_file):
            try:
                subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-r', requirements_file])
            except subprocess.CalledProcessError:
                print("Failed to install from requirements.txt, trying individual packages...")
                
                for dep in missing:
                    try:
                        print(f"Installing {dep}...")
                        subprocess.check_call([sys.executable, '-m', 'pip', 'install', dep])
                    except subprocess.CalledProcessError:
                        print(f"Failed to install {dep}")
        else:
            # Install individual packages
            for dep in missing:
                try:
                    print(f"Installing {dep}...")
                    subprocess.check_call([sys.executable, '-m', 'pip', 'install', dep])
                except subprocess.CalledProcessError:
                    print(f"Failed to install {dep}")
    
    return len(missing) == 0

def setup_i2c():
    """Check and setup I2C"""
    try:
        # Check if I2C is enabled
        result = subprocess.run(['ls', '/dev/i2c*'], capture_output=True, text=True)
        if result.returncode != 0:
            print("I2C not detected. Enabling I2C...")
            
            # Enable I2C
            try:
                subprocess.run(['sudo', 'raspi-config', 'nonint', 'do_i2c', '0'], check=True)
                print("I2C enabled. System reboot may be required.")
            except subprocess.CalledProcessError:
                print("Failed to enable I2C automatically. Please enable manually:")
                print("1. Run: sudo raspi-config")
                print("2. Go to Interface Options -> I2C -> Enable")
                print("3. Reboot your Raspberry Pi")
                return False
        else:
            print("✓ I2C detected and available")
            
            # Set I2C permissions
            i2c_devices = result.stdout.strip().split('\n')
            for device in i2c_devices:
                if device:
                    try:
                        subprocess.run(['sudo', 'chmod', 'a+rw', device], check=True)
                        print(f"✓ Set permissions for {device}")
                    except subprocess.CalledProcessError:
                        print(f"Warning: Could not set permissions for {device}")
            
            return True
    except Exception as e:
        print(f"Error checking I2C: {e}")
        return False

def setup_camera():
    """Check camera setup"""
    try:
        # Enable camera if not already enabled
        result = subprocess.run(['vcgencmd', 'get_camera'], capture_output=True, text=True)
        if 'detected=1' not in result.stdout:
            print("Camera not detected. Enabling camera...")
            try:
                subprocess.run(['sudo', 'raspi-config', 'nonint', 'do_camera', '0'], check=True)
                print("Camera enabled. System reboot may be required.")
            except subprocess.CalledProcessError:
                print("Failed to enable camera automatically.")
        else:
            print("✓ Camera detected and enabled")
            
        return True
    except Exception as e:
        print(f"Error checking camera: {e}")
        return False

def setup_audio():
    """Setup audio for headset"""
    try:
        # Check if audio devices are available
        result = subprocess.run(['aplay', '-l'], capture_output=True, text=True)
        if result.returncode == 0:
            print("✓ Audio output devices available")
        
        result = subprocess.run(['arecord', '-l'], capture_output=True, text=True)
        if result.returncode == 0:
            print("✓ Audio input devices available")
            
        return True
    except Exception as e:
        print(f"Error checking audio: {e}")
        return False

def main():
    print("=" * 70)
    print("CinfoBot Real Hardware System Startup")
    print("=" * 70)
    
    # Check if running on Raspberry Pi
    try:
        with open('/proc/cpuinfo', 'r') as f:
            cpuinfo = f.read()
            if 'Raspberry Pi' not in cpuinfo:
                print("WARNING: Not running on Raspberry Pi - hardware features may not work")
            else:
                print("✓ Running on Raspberry Pi")
    except:
        print("WARNING: Could not detect system type")
    
    # Install system dependencies
    check_and_install_system_dependencies()
    
    # Check Python dependencies
    print("\nChecking Python dependencies...")
    if not check_dependencies():
        print("Some dependencies failed to install. System may not work properly.")
    
    # Setup hardware interfaces
    print("\nSetting up hardware interfaces...")
    setup_i2c()
    setup_camera()
    setup_audio()
    
    # Test camera
    print("\nTesting camera...")
    try:
        import cv2
        cap = cv2.VideoCapture(0)
        if cap.isOpened():
            ret, frame = cap.read()
            if ret:
                print("✓ Camera working - frame captured successfully")
            else:
                print("✗ Camera opened but failed to capture frame")
            cap.release()
        else:
            print("✗ Camera not accessible")
    except Exception as e:
        print(f"Camera test error: {e}")
    
    # Start the main system
    print("\n" + "=" * 70)
    print("Starting CinfoBot Real Hardware System...")
    print("=" * 70)
    
    try:
        # Import and start the main system
        from main import main as start_main
        start_main()
    except KeyboardInterrupt:
        print("\nShutdown requested by user")
    except Exception as e:
        print(f"System error: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()
