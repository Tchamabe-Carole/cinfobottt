export const SensorService = {
  async getDht11() {
    const response = await fetch('http://localhost:5000/api/sensors/dht11');
    if (!response.ok) throw new Error('Failed to fetch DHT11 data');
    return await response.json();
  },
  async getProximity() {
    const response = await fetch('http://localhost:5000/api/proximity');
    if (!response.ok) throw new Error('Failed to fetch proximity data');
    return await response.json();
  },
  async getWeather() {
    const response = await fetch('http://localhost:5000/api/weather');
    if (!response.ok) throw new Error('Failed to fetch weather data');
    return await response.json();
  }
};
