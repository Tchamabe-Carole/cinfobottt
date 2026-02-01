
# This file marks the directory as a Python package

# Import all modules to make them accessible when importing the package
from .camera import CameraModule
from .speech import SpeechModule
from .sensors import SensorModule
from .database import DatabaseModule
from .hologram import HologramModule

__all__ = [
    'CameraModule',
    'SpeechModule',
    'SensorModule',
    'DatabaseModule',
    'HologramModule'
]
