
# CinfoBot Raspberry Pi Installation Guide

## Prerequisites
- Raspberry Pi 4 (4GB RAM recommended)
- MicroSD card (32GB or larger)
- DHT11 temperature/humidity sensor
- Camera module or USB camera
- Servo motors for camera movement
- Projector or display for hologram
- Speakers for audio output
- Microphone for voice input

## Step 1: Prepare Raspberry Pi OS

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install required system packages
sudo apt install -y python3-pip nodejs npm git
```

## Step 2: Clone and Setup Project

```bash
# Clone the project
git clone <your-repository-url>
cd cinfobot

# Install frontend dependencies
npm install

# Install Python backend dependencies
cd src/python_backend
pip3 install -r requirements.txt
```

## Step 3: Hardware Setup

### DHT11 Sensor Connection:
- VCC → 3.3V (Pin 1)
- GND → Ground (Pin 6)
- DATA → GPIO 4 (Pin 7)

### Camera Module:
```bash
# Enable camera interface
sudo raspi-config
# Navigate to Interface Options > Camera > Enable
```

### Servo Motors:
- Servo 1 (Pan) → GPIO 18 (Pin 12)
- Servo 2 (Tilt) → GPIO 19 (Pin 35)
- Power → 5V (Pin 2)
- Ground → Ground (Pin 39)

## Step 4: Configure Backend Services

```bash
# Create systemd service
sudo cp cinfobot.service /etc/systemd/system/
sudo systemctl enable cinfobot
sudo systemctl start cinfobot
```

## Step 5: Start Services

```bash
# Start Python backend
cd src/python_backend
python3 enhanced_main.py

# In another terminal, start frontend
npm run dev
```

## Expected Output at Each Phase:

### Phase 1 - System Check:
```
✓ Raspberry Pi OS detected
✓ Python 3.9+ installed
✓ Node.js 16+ installed
✓ Hardware interfaces enabled
```

### Phase 2 - Hardware Detection:
```
✓ DHT11 sensor found on GPIO 4
✓ Camera module detected
✓ Servo controllers initialized
✓ Audio devices configured
```

### Phase 3 - Service Startup:
```
✓ Database initialized
✓ Face recognition model loaded
✓ Speech recognition active
✓ Web server running on http://localhost:3000
✓ API server running on http://localhost:8000
```

### Phase 4 - Feature Testing:
```
✓ Temperature reading: 23.5°C, Humidity: 65%
✓ Voice recognition active
✓ Camera feed operational
✓ Gesture detection ready
✓ Hologram projection ready
```

## Admin Dashboard Access:
Open browser and navigate to: `http://[PI_IP_ADDRESS]:8000/admin`

## Database Information:
- **Type**: SQLite3 (file-based, no server needed)
- **Location**: `src/python_backend/data/cinfobot.db`
- **Tables**: users, attendance, gestures, announcements
- **Backup**: Automatic daily backups to `data/backups/`

## Video Storage for Holograms:
**Location**: Store videos in `src/python_backend/holograms/`
- Create folders: `reception/`, `cafeteria/`, `library/`, etc.
- Supported formats: MP4, AVI, MOV
- Recommended resolution: 1920x1080
- File naming: `direction_map.mp4`

## Free APIs Used:
1. **Weather**: wttr.in (completely free, no API key)
2. **Translation**: MyMemory API (free tier: 1000 requests/day)
3. **Speech**: Web Speech API (browser-based, free)
4. **Text-to-Speech**: Browser SpeechSynthesis API (free)

## Gesture Feature Explanation:
The gesture recognition system uses:
1. **Camera Input**: Captures video frames
2. **Hand Detection**: Identifies hand positions and shapes
3. **Pattern Recognition**: Matches gestures to predefined patterns
4. **Confidence Scoring**: Validates detection accuracy (70%+ threshold)
5. **Response Generation**: Triggers appropriate voice responses

**Supported Gestures**:
- Wave: General greeting
- Thumbs Up: Acknowledgment
- Peace Sign: Friendly interaction
- OK Hand: Confirmation
- Pointing: Direction requests

## Troubleshooting:

### DHT11 Not Reading:
```bash
# Check GPIO permissions
sudo usermod -a -G gpio $USER
# Restart service
sudo systemctl restart cinfobot
```

### Camera Not Working:
```bash
# Check camera status
vcgencmd get_camera
# Should return: supported=1 detected=1
```

### Audio Issues:
```bash
# List audio devices
aplay -l
# Set default device in ~/.asoundrc
```

## Performance Optimization:
- Enable GPU split: `sudo raspi-config` → Advanced → Memory Split → 128
- Disable unnecessary services: `sudo systemctl disable bluetooth`
- Use fast SD card (Class 10 or better)

## Container Deployment (Docker):
```bash
# Build container
docker build -t cinfobot .

# Run container
docker run -d \
  --device /dev/gpiomem \
  --device /dev/video0 \
  -p 3000:3000 \
  -p 8000:8000 \
  -v /opt/cinfobot/data:/app/data \
  cinfobot
```

## Security Notes:
- Change default passwords
- Enable firewall: `sudo ufw enable`
- Regular updates: `sudo apt update && sudo apt upgrade`
- Backup data directory regularly

All systems use **FREE APIs only** - no subscription costs!
