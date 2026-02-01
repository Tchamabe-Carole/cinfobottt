
export interface SensorData {
  temperature: number | null;
  humidity: number | null;
  timestamp: string | null;
}

export interface WeatherData {
  temperature: number;
  humidity: number;
  location: string;
  description: string;
}

class SensorService {
  private static instance: SensorService;
  private baseUrl = 'http://localhost:5000'; // Your Python API server

  static getInstance(): SensorService {
    if (!SensorService.instance) {
      SensorService.instance = new SensorService();
    }
    return SensorService.instance;
  }

  async getDHT11Data(): Promise<SensorData> {
    try {
      const response = await fetch(`${this.baseUrl}/api/sensors/dht11`);
      if (!response.ok) throw new Error('Failed to fetch sensor data');
      
      const data = await response.json();
      return {
        temperature: data.temperature,
        humidity: data.humidity,
        timestamp: data.timestamp ? new Date(data.timestamp * 1000).toISOString() : null
      };
    } catch (error) {
      console.error('Error fetching DHT11 data:', error);
      return { temperature: null, humidity: null, timestamp: null };
    }
  }

  async getWeatherData(): Promise<WeatherData> {
    try {
      const response = await fetch(`${this.baseUrl}/api/weather`);
      if (!response.ok) throw new Error('Failed to fetch weather data');
      
      const data = await response.json();
      return {
        temperature: data.temperature || 0,
        humidity: data.humidity || 0,
        location: data.location || "Unknown",
        description: data.description || "Unavailable"
      };
    } catch (error) {
      console.error('Error fetching weather data:', error);
      return {
        temperature: 0,
        humidity: 0,
        location: "Unknown",
        description: "Unavailable"
      };
    }
  }
}

export default SensorService;
