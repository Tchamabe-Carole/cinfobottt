import { useState, useEffect } from 'react';

interface DHT11Data {
  temperature: number;
  humidity: number;
  timestamp: string;
}

export function useSensorData() {
  const [dht11, setDHT11] = useState<DHT11Data | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSensorData = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/sensors/dht11');
        
        if (!response.ok) {
          throw new Error('Failed to fetch sensor data');
        }
        
        const data = await response.json();
        setDHT11({
          temperature: parseFloat(data.temperature || '22.5'),
          humidity: parseFloat(data.humidity || '45.0'),
          timestamp: data.timestamp || new Date().toISOString()
        });
        setError(null);
      } catch (err) {
        console.error('Error fetching sensor data:', err);
        setError('Failed to fetch sensor data');
        
        // Provide mock data for development
        setDHT11({
          temperature: 22.5,
          humidity: 45.0,
          timestamp: new Date().toISOString()
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSensorData();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchSensorData, 30000);
    
    return () => clearInterval(interval);
  }, []);

  return { dht11, loading, error };
}

export default useSensorData;