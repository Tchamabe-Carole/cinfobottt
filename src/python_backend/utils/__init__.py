
# This file marks the directory as a Python package

from .temperature import celsius_to_fahrenheit, fahrenheit_to_celsius, is_fever, get_temperature_status, format_temperature, adjust_for_comfort

__all__ = [
    'celsius_to_fahrenheit', 
    'fahrenheit_to_celsius',
    'is_fever',
    'get_temperature_status',
    'format_temperature',
    'adjust_for_comfort'
]
