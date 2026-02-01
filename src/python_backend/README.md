
# CinfoBot Python Backend

This directory contains the Python backend code for the CinfoBot project to run on a Raspberry Pi 5.

## Directory Structure

```
/python_backend/
├── main.py                     # Main entry point for the application
├── web_server.py               # Flask web server to connect with React frontend
├── requirements.txt            # Python dependencies
├── modules/
│   ├── __init__.py
│   ├── camera.py               # Camera and face recognition functionality
│   ├── speech.py               # Voice recognition and TTS
│   ├── sensors.py              # Temperature and proximity sensors
│   ├── hologram.py             # Holographic display control
│   └── database.py             # Local database for user info and attendance
└── utils/
    ├── __init__.py
    ├── config.py               # Configuration manager
    └── logger.py               # Logging utilities
```

## Setup Instructions for Raspberry Pi 5

### Hardware Requirements
- Raspberry Pi 5 (4GB or 8GB RAM recommended)
- Camera module or USB webcam
- USB microphone
- Speakers
- Optional: Temperature sensors (DHT22, etc.)
- Optional: Holographic fan/display
- Optional: Touch display

### Installation

1. Install system dependencies:

```bash
sudo apt update
sudo apt install -y python3-pip python3-venv libatlas-base-dev \
    libhdf5-dev libhdf5-serial-dev libopenjp2-7-dev libtiff-dev \
    libjpeg-dev libavcodec-dev libavformat-dev libswscale-dev \
    portaudio19-dev espeak
```

2. Create a Python virtual environment:

```bash
python3 -m venv venv
source venv/bin/activate
```

3. Install Python dependencies:

```bash
pip install -r requirements.txt
```

4. Run the application:

```bash
python main.py
```

## Connecting Frontend and Backend

The React frontend communicates with the Python backend through a REST API served by Flask. 
The backend exposes endpoints for:

- Face recognition
- Speech recognition
- Temperature data
- Attendance management
- Emergency alerts

## GitHub Integration

To push this project to GitHub:

1. Create a new GitHub repository
2. Initialize git in the project folder:

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/cinfobot.git
git push -u origin main
```

## Development Notes

- The frontend React application connects to the Python backend through REST API calls
- Face recognition uses OpenCV and face_recognition libraries
- Speech recognition uses Google's Speech Recognition API or Vosk for offline recognition
- Database uses SQLite for local storage or can be configured for cloud storage



cd ~/Cinfo_Bot/cinfobot--main
python -m src.python_backend.enhanced_main --debug

cd ~/Cinfo_Bot/cinfobot--main
python -m src.python_backend.api_server

cd ~/Cinfo_Bot/cinfobot--main
npm run dev


cd ~/Cinfo_Bot/cinfobot--main
source ../cinfobot_env/bin/activate
python -m src.python_backend.api_server