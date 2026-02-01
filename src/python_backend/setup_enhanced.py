
#!/usr/bin/env python3

"""
Enhanced CinfoBot Setup Script
-----------------------------
This script sets up the enhanced CinfoBot system on Raspberry Pi.
"""

import os
import sys
import subprocess
import json
import shutil
from pathlib import Path

def run_command(command, description):
    """Run a system command and handle errors"""
    print(f"Running: {description}")
    try:
        result = subprocess.run(command, shell=True, check=True, capture_output=True, text=True)
        print(f"✓ {description} completed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print(f"✗ {description} failed: {e}")
        print(f"Error output: {e.stderr}")
        return False

def install_system_dependencies():
    """Install system-level dependencies"""
    print("\n=== Installing System Dependencies ===")
    
    commands = [
        ("sudo apt update", "Updating package lists"),
        ("sudo apt install -y python3-pip python3-venv", "Installing Python tools"),
        ("sudo apt install -y cmake build-essential", "Installing build tools"),
        ("sudo apt install -y libatlas-base-dev libhdf5-dev libhdf5-serial-dev", "Installing math libraries"),
        ("sudo apt install -y libjasper-dev libqtgui4 libqt4-test", "Installing image libraries"),
        ("sudo apt install -y portaudio19-dev python3-pyaudio", "Installing audio libraries"),
        ("sudo apt install -y i2c-tools", "Installing I2C tools"),
        ("sudo raspi-config nonint do_i2c 0", "Enabling I2C interface"),
        ("sudo raspi-config nonint do_camera 0", "Enabling camera interface"),
    ]
    
    for command, description in commands:
        if not run_command(command, description):
            print(f"Warning: {description} failed, continuing anyway...")

def setup_python_environment():
    """Set up Python virtual environment"""
    print("\n=== Setting Up Python Environment ===")
    
    venv_path = "/opt/cinfobot/venv"
    
    commands = [
        (f"sudo mkdir -p /opt/cinfobot", "Creating CinfoBot directory"),
        (f"sudo python3 -m venv {venv_path}", "Creating virtual environment"),
        (f"sudo chown -R pi:pi /opt/cinfobot", "Setting permissions"),
    ]
    
    for command, description in commands:
        if not run_command(command, description):
            return False
    
    return True

def install_python_dependencies():
    """Install Python dependencies"""
    print("\n=== Installing Python Dependencies ===")
    
    venv_pip = "/opt/cinfobot/venv/bin/pip"
    
    commands = [
        (f"{venv_pip} install --upgrade pip", "Upgrading pip"),
        (f"{venv_pip} install wheel setuptools", "Installing build tools"),
        (f"{venv_pip} install -r requirements_enhanced.txt", "Installing CinfoBot dependencies"),
    ]
    
    for command, description in commands:
        if not run_command(command, description):
            print(f"Warning: {description} failed")
            return False
    
    return True

def download_vosk_models():
    """Download Vosk speech recognition models"""
    print("\n=== Downloading Speech Recognition Models ===")
    
    models_dir = "/opt/vosk-models"
    
    commands = [
        (f"sudo mkdir -p {models_dir}", "Creating models directory"),
        (f"cd {models_dir} && sudo wget https://alphacephei.com/vosk/models/vosk-model-en-us-0.22.zip", "Downloading English model"),
        (f"cd {models_dir} && sudo unzip vosk-model-en-us-0.22.zip", "Extracting English model"),
        (f"cd {models_dir} && sudo wget https://alphacephei.com/vosk/models/vosk-model-fr-0.22.zip", "Downloading French model"),
        (f"cd {models_dir} && sudo unzip vosk-model-fr-0.22.zip", "Extracting French model"),
        (f"sudo chown -R pi:pi {models_dir}", "Setting model permissions"),
    ]
    
    for command, description in commands:
        if not run_command(command, description):
            print(f"Warning: {description} failed")

def create_config_file():
    """Create configuration file"""
    print("\n=== Creating Configuration File ===")
    
    config = {
        "version": "2.0.0",
        "building_name": "ICT University",
        "default_language": "en-US",
        "api_port": 5000,
        "api_host": "0.0.0.0",
        
        # Camera settings
        "camera_index": 0,
        
        # Servo settings
        "servo_pan_pin": 18,
        "servo_tilt_pin": 19,
        
        # Proximity sensor settings
        "proximity_threshold": 500,
        "proximity_update_interval": 0.1,
        
        # Speech settings
        "vosk_model_path": "/opt/vosk-models/vosk-model-en-us-0.22",
        "speech_rate": 150,
        "speech_volume": 0.8,
        
        # Admin settings
        "admin_password": "cinfobot_admin_2024",
        
        # Firebase settings (to be filled by user)
        "firebase": {
            "service_account_path": "/opt/cinfobot/firebase-key.json",
            "storage_bucket": "cinfobot-default.appspot.com"
        }
    }
    
    config_path = "/opt/cinfobot/config.json"
    
    try:
        with open(config_path, 'w') as f:
            json.dump(config, f, indent=2)
        print(f"✓ Configuration file created at {config_path}")
        return True
    except Exception as e:
        print(f"✗ Failed to create config file: {e}")
        return False

def copy_project_files():
    """Copy project files to installation directory"""
    print("\n=== Copying Project Files ===")
    
    source_dir = os.path.dirname(os.path.abspath(__file__))
    dest_dir = "/opt/cinfobot"
    
    try:
        # Copy Python backend
        shutil.copytree(source_dir, f"{dest_dir}/python_backend", dirs_exist_ok=True)
        
        # Copy React frontend build (if exists)
        frontend_build = os.path.join(source_dir, "..", "..", "build")
        if os.path.exists(frontend_build):
            shutil.copytree(frontend_build, f"{dest_dir}/build", dirs_exist_ok=True)
        
        print("✓ Project files copied successfully")
        return True
    except Exception as e:
        print(f"✗ Failed to copy project files: {e}")
        return False

def create_systemd_service():
    """Create systemd service for auto-start"""
    print("\n=== Creating Systemd Service ===")
    
    service_content = """[Unit]
Description=Enhanced CinfoBot Service
After=network.target sound.target

[Service]
Type=simple
User=pi
WorkingDirectory=/opt/cinfobot
Environment=PYTHONPATH=/opt/cinfobot
ExecStart=/opt/cinfobot/venv/bin/python /opt/cinfobot/python_backend/enhanced_main.py --config /opt/cinfobot/config.json
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
"""
    
    service_path = "/etc/systemd/system/enhanced-cinfobot.service"
    
    try:
        with open(service_path, 'w') as f:
            f.write(service_content)
        
        run_command("sudo systemctl daemon-reload", "Reloading systemd")
        run_command("sudo systemctl enable enhanced-cinfobot.service", "Enabling service")
        
        print("✓ Systemd service created and enabled")
        return True
    except Exception as e:
        print(f"✗ Failed to create systemd service: {e}")
        return False

def setup_firebase_instructions():
    """Provide Firebase setup instructions"""
    print("\n=== Firebase Setup Instructions ===")
    print("""
To complete the Firebase setup:

1. Go to https://console.firebase.google.com/
2. Create a new project or use existing one
3. Enable Firestore Database
4. Enable Storage
5. Go to Project Settings > Service Accounts
6. Generate a new private key (JSON)
7. Save the JSON file as: /opt/cinfobot/firebase-key.json
8. Update the storage bucket name in /opt/cinfobot/config.json

Example Firebase config structure:
{
  "firebase": {
    "service_account_path": "/opt/cinfobot/firebase-key.json",
    "storage_bucket": "your-project-id.appspot.com"
  }
}
""")

def main():
    """Main setup function"""
    print("Enhanced CinfoBot Setup Script")
    print("=" * 50)
    
    if os.geteuid() != 0:
        print("Warning: Some operations require sudo privileges")
    
    # Check if running on Raspberry Pi
    try:
        with open('/proc/cpuinfo', 'r') as f:
            if 'Raspberry Pi' not in f.read():
                print("Warning: Not running on Raspberry Pi, some features may not work")
    except:
        pass
    
    steps = [
        ("Installing system dependencies", install_system_dependencies),
        ("Setting up Python environment", setup_python_environment),
        ("Installing Python dependencies", install_python_dependencies),
        ("Downloading speech models", download_vosk_models),
        ("Creating configuration file", create_config_file),
        ("Copying project files", copy_project_files),
        ("Creating systemd service", create_systemd_service),
    ]
    
    success_count = 0
    for description, func in steps:
        print(f"\n{description}...")
        if func():
            success_count += 1
        else:
            print(f"Failed: {description}")
    
    print(f"\n=== Setup Complete ===")
    print(f"Successfully completed {success_count}/{len(steps)} steps")
    
    if success_count == len(steps):
        print("✓ Enhanced CinfoBot setup completed successfully!")
        print("\nTo start the service:")
        print("sudo systemctl start enhanced-cinfobot.service")
        print("\nTo view logs:")
        print("sudo journalctl -u enhanced-cinfobot.service -f")
        print("\nWeb interface will be available at: http://[your-pi-ip]:5000")
    else:
        print("⚠ Setup completed with some errors. Please check the logs above.")
    
    setup_firebase_instructions()

if __name__ == "__main__":
    main()
