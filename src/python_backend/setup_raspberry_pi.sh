
#!/bin/bash

# CinfoBot Raspberry Pi Setup Script
# This script installs all dependencies and configures the system

echo "🤖 CinfoBot Raspberry Pi Setup Starting..."

# Update system
echo "📦 Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Install Python dependencies
echo "🐍 Installing Python dependencies..."
sudo apt install -y python3-pip python3-venv python3-dev
sudo apt install -y portaudio19-dev python3-pyaudio
sudo apt install -y cmake build-essential pkg-config
sudo apt install -y libopencv-dev python3-opencv
sudo apt install -y i2c-tools

# Install system dependencies for audio
echo "🔊 Setting up audio..."
sudo apt install -y alsa-utils pulseaudio pulseaudio-utils
sudo usermod -a -G audio $USER

# Enable I2C for proximity sensor
echo "📡 Enabling I2C for proximity sensor..."
sudo raspi-config nonint do_i2c 0

# Enable Camera
echo "📷 Enabling camera..."
sudo raspi-config nonint do_camera 0

# Create project directory
echo "📁 Setting up project directory..."
cd /home/pi
mkdir -p cinfobot
cd cinfobot

# Create Python virtual environment
echo "🔧 Creating Python virtual environment..."
python3 -m venv cinfobot_env
source cinfobot_env/bin/activate

# Install Python packages
echo "📚 Installing Python packages..."
pip install --upgrade pip

# Install core packages
pip install flask flask-cors
pip install numpy pandas pillow
pip install opencv-python face-recognition dlib
pip install vosk pyttsx3 PyAudio
pip install googletrans==4.0.0
pip install RPi.GPIO adafruit-blinka
pip install adafruit-circuitpython-dht
pip install adafruit-circuitpython-vl53l0x
pip install adafruit-servokit
pip install firebase-admin
pip install python-dotenv schedule pyyaml
pip install requests

# Download lightweight Vosk model
echo "🗣️  Downloading Vosk speech model..."
mkdir -p models
cd models
wget -q https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip
unzip -q vosk-model-small-en-us-0.15.zip
rm vosk-model-small-en-us-0.15.zip
cd ..

# Create configuration file
echo "⚙️  Creating configuration..."
cat > config.yaml << EOL
# CinfoBot Configuration
building_name: "ICT University"
api_port: 5000
camera_index: 0
default_language: "en-US"

# Hardware Configuration
proximity_threshold: 400  # mm
proximity_update_interval: 0.1
servo_pan_pin: 18
servo_tilt_pin: 19

# Hologram Fan Configuration (adjust IP address)
hologram_fan_ip: "192.168.1.100"
hologram_fan_port: 80

# Firebase Configuration (add your credentials)
firebase:
  service_account_path: "path/to/serviceAccountKey.json"
  storage_bucket: "your-project.appspot.com"

# Admin Configuration
admin_password: "cinfobot_admin_2024"

# Emergency Contact
emergency_phone: "653922517"
emergency_email: "your-email@example.com"
EOL

# Create systemd service
echo "🚀 Creating system service..."
sudo tee /etc/systemd/system/cinfobot.service > /dev/null << EOL
[Unit]
Description=CinfoBot Intelligent Kiosk System
After=network.target

[Service]
Type=simple
User=pi
WorkingDirectory=/home/pi/cinfobot
Environment=PATH=/home/pi/cinfobot/cinfobot_env/bin
ExecStart=/home/pi/cinfobot/cinfobot_env/bin/python enhanced_main.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOL

# Set permissions
sudo systemctl daemon-reload
sudo systemctl enable cinfobot.service

# Create data directories
echo "📂 Creating data directories..."
mkdir -p data/faces
mkdir -p data/holograms
mkdir -p data/logs
mkdir -p data/backups

# Set up audio for Bluetooth
echo "🎧 Configuring Bluetooth audio..."
sudo apt install -y bluetooth bluez bluez-tools pulseaudio-module-bluetooth
sudo systemctl enable bluetooth
sudo usermod -a -G bluetooth $USER

# Configure audio output
cat >> ~/.asoundrc << EOL
pcm.!default {
    type pulse
}
ctl.!default {
    type pulse
}
EOL

# Create startup script
cat > start_cinfobot.sh << EOL
#!/bin/bash
cd /home/pi/cinfobot
source cinfobot_env/bin/activate
python enhanced_main.py
EOL

chmod +x start_cinfobot.sh

# Create admin access script
cat > admin_login.py << EOL
#!/usr/bin/env python3
import webbrowser
import time

print("🔐 Opening CinfoBot Admin Dashboard...")
time.sleep(2)
webbrowser.open('http://localhost:5000/admin')
EOL

chmod +x admin_login.py

echo "✅ CinfoBot setup complete!"
echo ""
echo "📋 Next steps:"
echo "1. Copy your project files to /home/pi/cinfobot/"
echo "2. Configure Firebase credentials in config.yaml"
echo "3. Update hologram fan IP address in config.yaml"
echo "4. Connect your hardware:"
echo "   - VL53L0X proximity sensor to I2C (SDA=GPIO2, SCL=GPIO3)"
echo "   - Servo motors to GPIO 18 & 19"
echo "   - Camera to camera port"
echo "5. Pair your Bluetooth audio device"
echo "6. Start the service: sudo systemctl start cinfobot"
echo "7. Access admin panel: python admin_login.py"
echo ""
echo "🔄 To start automatically on boot:"
echo "sudo systemctl enable cinfobot"
echo ""
echo "📱 Admin Dashboard will be available at:"
echo "http://$(hostname -I | awk '{print $1}'):5000/admin"
EOL

chmod +x setup_raspberry_pi.sh
