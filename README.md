
# 🤖 CinfoBot - Enhanced Intelligent Kiosk System

Complete automated guidance and assistance kiosk with face recognition, voice commands, servo camera tracking, holographic display, and admin dashboard.

## ✨ Features

- **👤 Advanced Face Recognition**: Automatic person detection with moving face tracking
- **🎯 Servo Camera Control**: Pan/tilt camera tracking using Tower Pro SG90 servos
- **🗣️ Voice Commands**: Vosk speech recognition with pyttsx3 text-to-speech
- **✨ Holographic Display**: WiFi control of LIBODD 42cm 3D holographic fan
- **📡 Proximity Detection**: VL53L0X sensor for approach detection
- **🌐 Multilingual Support**: English/French with Google Translate
- **👨‍💼 Admin Dashboard**: Complete system control and monitoring
- **📊 Attendance Tracking**: Automatic attendance logging with CSV export
- **🚨 Emergency System**: Instant alerts with notification system
- **📱 Responsive UI**: Modern React frontend with dark/light themes

## 🔧 Hardware Requirements

### Required Components:
- Raspberry Pi 4 (4GB+ RAM recommended)
- Camera Module (Raspberry Pi Camera or USB camera)
- VL53L0X/VL53L1X proximity sensor
- 2x Tower Pro SG90 servo motors
- KY-037 microphone (or Bluetooth audio device)
- LIBODD 42cm WiFi 3D holographic fan
- PCA9685 servo driver board (optional but recommended)

### Connections:
```
VL53L0X Sensor:
- VCC → 3.3V
- GND → Ground
- SDA → GPIO 2 (Pin 3)
- SCL → GPIO 3 (Pin 5)

Servo Motors:
- Pan Servo → GPIO 18 (or PCA9685 channel 0)
- Tilt Servo → GPIO 19 (or PCA9685 channel 1)
- Power → 5V (external power recommended)

Camera:
- Camera ribbon cable to camera port
```

## 🚀 Quick Setup (Raspberry Pi)

### 1. Automated Setup:
```bash
# Download and run setup script
curl -sSL https://raw.githubusercontent.com/your-repo/cinfobot/main/setup_raspberry_pi.sh | bash

# Or manual download:
wget https://raw.githubusercontent.com/your-repo/cinfobot/main/setup_raspberry_pi.sh
chmod +x setup_raspberry_pi.sh
./setup_raspberry_pi.sh
```

### 2. Configure Firebase (Optional but Recommended):
```bash
# Download your Firebase service account key
# Place it in /home/pi/cinfobot/serviceAccountKey.json

# Update config.yaml with your Firebase details:
nano config.yaml
```

### 3. Configure Network:
```yaml
# Update hologram fan IP in config.yaml
hologram_fan_ip: "192.168.1.XXX"  # Your fan's IP address
```

### 4. Start the System:
```bash
# Start immediately:
./start_cinfobot.sh

# Or enable auto-start:
sudo systemctl start cinfobot
sudo systemctl enable cinfobot
```

## 🎯 System Workflow

### 1. **Idle State**:
- Advertisements display on screen and hologram
- System waits for proximity detection

### 2. **Person Approaches**:
- Proximity sensor detects person (< 40cm)
- Screen wakes up, advertisements stop
- Camera centers and starts face tracking

### 3. **Face Recognition**:
- **Known Person**: "Good morning, [Name]! How can I help you?"
- **Unknown Person**: "Good morning! What is your name?"
- **No Face**: "Please look at the camera"

### 4. **New Person Registration**:
- Person provides name via voice or chooses "rather not say"
- System captures multiple face images for training
- Automatic face encoding and database storage
- Attendance logged immediately

### 5. **Voice Command Session**:
- Person can ask for directions to locations
- Emergency assistance requests
- General information queries

### 6. **Direction Assistance**:
- Spoken directions through speakers
- Visual directions on screen
- 3D holographic map display on fan
- Location tracking in database

### 7. **Person Leaves**:
- Proximity sensor detects departure
- System returns to idle after 5 seconds
- Advertisement cycle resumes

## 🎛️ Admin Dashboard

Access the admin dashboard at: `http://your-pi-ip:5000/admin`

### Features:
- **📊 Real-time Statistics**: Visitor counts, system uptime
- **📺 Advertisement Management**: Add, edit, activate/deactivate ads
- **✨ Hologram Control**: Manual control of 3D display content
- **🚨 Emergency Monitoring**: View and resolve emergency alerts
- **📈 Attendance Reports**: Download CSV reports
- **⚙️ System Status**: Hardware monitoring and health checks

### Default Admin Password:
```
Password: cinfobot_admin_2024
```

## 📱 API Endpoints

### Public Endpoints:
- `GET /api/health` - System health check
- `GET /api/time` - Current server time
- `GET /api/proximity-status` - Proximity sensor status
- `POST /api/attendance` - Log attendance
- `POST /api/recognize` - Face recognition
- `POST /api/speech/recognize` - Speech recognition
- `POST /api/speech/synthesize` - Text-to-speech

### Admin Endpoints (require session):
- `POST /api/admin/login` - Admin authentication
- `GET /api/admin/dashboard` - Dashboard data
- `GET /api/admin/reports/attendance` - Attendance reports
- `POST /api/admin/advertisements` - Add advertisement
- `POST /api/admin/hologram` - Control hologram
- `POST /api/admin/emergency/{id}/resolve` - Resolve emergency

## 🔊 Audio Setup

### Bluetooth Audio (AirPods, etc.):
```bash
# Pair your Bluetooth device:
bluetoothctl
scan on
pair XX:XX:XX:XX:XX:XX
connect XX:XX:XX:XX:XX:XX
trust XX:XX:XX:XX:XX:XX

# Set as default audio output:
pactl set-default-sink bluez_sink.XX_XX_XX_XX_XX_XX.a2dp_sink
```

### Test Audio:
```bash
# Test text-to-speech:
echo "Hello, this is a test" | espeak

# Test microphone:
arecord -d 5 test.wav && aplay test.wav
```

## 🌐 Network Configuration

### WiFi Setup:
```bash
sudo raspi-config
# Choose "Network Options" > "Wi-Fi"
```

### Hologram Fan Setup:
1. Connect fan to same WiFi network
2. Find fan's IP address using router admin or:
```bash
nmap -sn 192.168.1.0/24 | grep -i "hologram\|libodd"
```
3. Update `config.yaml` with correct IP address

## 📊 Monitoring & Logs

### View System Logs:
```bash
# Real-time logs:
sudo journalctl -u cinfobot -f

# Recent logs:
sudo journalctl -u cinfobot --since "1 hour ago"
```

### System Status:
```bash
# Service status:
sudo systemctl status cinfobot

# Hardware test:
python -c "from python_backend.modules.proximity_sensor import ProximitySensorModule; print('Testing...')"
```

## 🔧 Troubleshooting

### Common Issues:

#### Camera Not Working:
```bash
# Enable camera:
sudo raspi-config # Interface Options > Camera

# Test camera:
raspistill -o test.jpg
```

#### Servo Not Moving:
```bash
# Check I2C:
sudo i2cdetect -y 1

# Test servo:
python -c "
from adafruit_servokit import ServoKit
kit = ServoKit(channels=16)
kit.servo[0].angle = 90
"
```

#### Proximity Sensor Issues:
```bash
# Check I2C connection:
sudo i2cdetect -y 1
# Should show device at address 0x29
```

#### Audio Problems:
```bash
# List audio devices:
aplay -l

# Check PulseAudio:
pulseaudio --check -v
```

#### Hologram Fan Not Connecting:
```bash
# Test network connection:
ping [fan-ip-address]

# Check fan API:
curl http://[fan-ip-address]/api/status
```

## 📁 Project Structure

```
cinfobot/
├── src/
│   ├── components/          # React UI components
│   ├── pages/              # React pages
│   └── python_backend/     # Python backend
│       ├── modules/        # Hardware modules
│       ├── utils/          # Utilities
│       └── data/           # Data storage
├── config.yaml            # Configuration
├── setup_raspberry_pi.sh   # Setup script
└── README.md              # This file
```

## 🔒 Security Notes

- Change default admin password in `config.yaml`
- Enable firewall for production use:
```bash
sudo ufw enable
sudo ufw allow 5000/tcp  # Web interface
sudo ufw allow ssh
```
- Use HTTPS in production environments
- Regularly backup face data and attendance records

## 🚀 Deployment & Containerization

### Docker Deployment (Coming Soon):
```bash
# Build container:
docker build -t cinfobot .

# Run container:
docker run -d --privileged --device /dev/gpiomem -p 5000:5000 cinfobot
```

## 📞 Support

For issues and support:
1. Check the troubleshooting section
2. Review system logs
3. Test individual hardware components
4. Contact system administrator

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

**Made with ❤️ for intelligent automation**




cd ~/Cinfo_Bot/cinfobot--main
python -m src.python_backend.enhanced_main --debug

cd ~/Cinfo_Bot/cinfobot--main
python -m src.python_backend.api_server

cd ~/Cinfo_Bot/cinfobot--main
npm run dev


cd ~/Cinfo_Bot/cinfobot--main
source ../cinfobot_env/bin/activate
python -m src.python_backend.api_server