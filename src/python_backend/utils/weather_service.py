#!/usr/bin/env python3

import logging
import requests

class WeatherService:
    """Weather service using OpenWeather API"""
    
    def __init__(self):
        self.logger = logging.getLogger(__name__)
        self.api_key = "9032c753e699681fddc41cae34bd0225"
        self.base_url = "http://api.openweathermap.org/data/2.5/weather"
        self.default_location = "Yaounde"
        
        self.logger.info("Weather service initialized")
    
    def get_weather(self, location=None):
        """Get current weather data from OpenWeather"""
        if not location:
            location = self.default_location
        
        try:
            params = {
                'q': location,
                'appid': self.api_key,
                'units': 'metric'  # to get temperature in Celsius
            }
            response = requests.get(self.base_url, params=params, timeout=10)
            if response.status_code == 200:
                data = response.json()
                weather_data = self.parse_openweather_data(data)
                self.logger.info(f"Weather data retrieved for {location}")
                return weather_data
            else:
                self.logger.warning(f"OpenWeather API returned status {response.status_code}")
        except Exception as e:
            self.logger.error(f"Error fetching weather data: {e}")
        
        return self.get_fallback_weather(location)
    
    def parse_openweather_data(self, data):
        """Parse OpenWeather JSON response"""
        try:
            return {
                'location': data['name'],
                'temperature': data['main']['temp'],
                'humidity': data['main']['humidity'],
                'description': data['weather'][0]['description'],
                'wind_speed': data['wind']['speed'],
                'timestamp': data.get('dt', ''),
                'source': 'OpenWeather'
            }
        except Exception as e:
            self.logger.error(f"Error parsing OpenWeather data: {e}")
            return None
    
    def get_fallback_weather(self, location):
        """Return fallback weather data"""
        return {
            'location': location,
            'temperature': 20.0,
            'humidity': 60.0,
            'description': 'Clear',
            'wind_speed': 5.0,
            'timestamp': 'unavailable',
            'source': 'fallback'
        }

    def get_forecast(self, location=None, days=3):
        """Get weather forecast (not implemented with OpenWeather free tier)"""
        current = self.get_weather(location)
        return [current] if current else []
