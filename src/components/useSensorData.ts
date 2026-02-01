import { useState, useEffect } from 'react';

export function useSensorData() {
  const [dht11, setDht11] = useState<{temperature: number|null, humidity: number|null, timestamp: string|null}>({temperature: null, humidity: null, timestamp: null});
  const [weather, setWeather] = useState<{temperature: number|null, humidity: number|null, description: string|null, city: string|null}>({temperature: null, humidity: null, description: null, city: null});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    const fetchDht11 = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('http://localhost:5000/api/sensors/dht11');
        if (response.ok) {
          const data = await response.json();
          setDht11({
            temperature: data.temperature,
            humidity: data.humidity,
            timestamp: data.timestamp
          });
        } else {
          setError('Failed to fetch DHT11 data');
        }
      } catch (e) {
        setError('Failed to fetch DHT11 data');
      }
      setLoading(false);
    };
    const fetchWeather = async () => {
      try {
        const response = await fetch('http://localhost:5000/api/weather');
        if (response.ok) {
          const data = await response.json();
          setWeather({
            temperature: data.temperature,
            humidity: data.humidity,
            description: data.description,
            city: data.city
          });
        }
      } catch (e) {
        // Optionally handle weather fetch error
      }
    };
    fetchDht11();
    fetchWeather();
    const interval = setInterval(() => {
      fetchDht11();
      fetchWeather();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  return { dht11, weather, loading, error };
}
