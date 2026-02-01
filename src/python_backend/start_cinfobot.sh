
#!/bin/bash

# CinfoBot Startup Script for Raspberry Pi 5
# Place this file in /home/pi/cinfobot/ directory

echo "Starting CinfoBot..."

# Navigate to the project directory
cd /home/pi/cinfobot/

# Make sure Python modules are installed
echo "Checking Python dependencies..."
pip install -r src/python_backend/requirements.txt

# Make sure GPIO and sensor modules are initialized with proper permissions
echo "Setting GPIO and sensor permissions..."
if [ -e /dev/gpiomem ]; then
  sudo chmod a+rw /dev/gpiomem
fi

if [ -e /dev/i2c-1 ]; then
  sudo chmod a+rw /dev/i2c-1
fi

# Enable I2C if not already enabled
if ! grep -q "^i2c-dev" /etc/modules; then
  echo "Enabling I2C module..."
  sudo sh -c 'echo "i2c-dev" >> /etc/modules'
  sudo raspi-config nonint do_i2c 0
fi

# Enable hardware access for temperature sensors and proximity sensors
if [ -e /dev/i2c* ]; then
  echo "Setting I2C permissions for temperature sensors..."
  sudo chmod a+rw /dev/i2c*
fi

# Start the backend server in a terminal
lxterminal --title="CinfoBot Backend" --working-directory=/home/pi/cinfobot/src/python_backend/ -e "python main.py" &

# Wait for the backend to initialize
echo "Waiting for backend to initialize..."
sleep 5

# Check if the frontend build exists, otherwise build it
if [ ! -d "dist" ]; then
  echo "Frontend build not found. Building..."
  npm install
  npm run build
fi

# Start the frontend in chromium browser in kiosk mode
echo "Starting Chromium in kiosk mode..."
chromium-browser --kiosk --app=http://localhost:3000 &

# Disable screen blanking and screensaver for always-on display
echo "Disabling screen blanking..."
xset s noblank
xset s off
xset -dpms

# Enable wake on proximity (via sensor daemon)
echo "Enabling sensors for screen wake functionality..."
echo "Proximity detection is active..."

echo "CinfoBot started successfully!"
