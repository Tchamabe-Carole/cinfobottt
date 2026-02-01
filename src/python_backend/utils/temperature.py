
#!/usr/bin/env python3

"""
Temperature utility functions for CinfoBot
"""

def celsius_to_fahrenheit(celsius):
    """Convert Celsius to Fahrenheit"""
    return (celsius * 9/5) + 32

def fahrenheit_to_celsius(fahrenheit):
    """Convert Fahrenheit to Celsius"""
    return (fahrenheit - 32) * 5/9

def is_fever(temperature_celsius):
    """Check if the temperature indicates a fever (above 37.5°C)"""
    return temperature_celsius > 37.5

def get_temperature_status(temperature_celsius):
    """Get a status description based on temperature"""
    if temperature_celsius < 35.0:
        return "Low", "text-blue-600"
    elif temperature_celsius < 37.0:
        return "Normal", "text-green-600"
    elif temperature_celsius < 38.0:
        return "Elevated", "text-yellow-600"
    elif temperature_celsius < 39.0:
        return "Fever", "text-orange-600"
    else:
        return "High Fever", "text-red-600"

def format_temperature(temperature, unit='C', precision=1):
    """Format temperature with the given precision and unit"""
    return f"{temperature:.{precision}f}°{unit}"

def adjust_for_comfort(room_temp_celsius, external_temp_celsius):
    """
    Calculate ideal room temperature adjustment based on external temperature
    Returns recommended temperature and adjustment message
    """
    if external_temp_celsius > 30:
        ideal_temp = 23.0
        if room_temp_celsius > 24.0:
            return ideal_temp, "Consider lowering room temperature for comfort"
    elif external_temp_celsius < 10:
        ideal_temp = 22.0
        if room_temp_celsius < 21.0:
            return ideal_temp, "Consider raising room temperature for comfort"
    else:
        # Comfortable external temperature
        ideal_temp = 22.0
        return ideal_temp, "Room temperature is in comfort zone"
    
    return ideal_temp, "Room temperature settings are appropriate"
