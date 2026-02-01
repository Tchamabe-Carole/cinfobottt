
import { useState, useEffect } from 'react';

interface SensorData {
  temperature: number;
  humidity: number;
  temperature_unit: string;
  humidity_unit: string;
  last_reading_time: number;
  sensor_active: boolean;
}

interface ProximityData {
  distance_mm: number;
  person_detected: boolean;
  threshold_mm: number;
  last_detection_time: number;
  sensor_active: boolean;
}

export const useSensorData = () => {
  const [dht11Data, setDht11Data] = useState<SensorData | null>(null);
  const [proximityData, setProximityData] = useState<ProximityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSensorData = async () => {
      try {
        setError(null);
        
        // Fetch DHT11 data
        try {
          const dht11Response = await fetch('/api/sensors/dht11');
          if (dht11Response.ok) {
            const dht11Result = await dht11Response.json();
            setDht11Data(dht11Result);
            console.log('DHT11 data updated:', dht11Result);
          } else {
            console.warn('DHT11 sensor not available:', dht11Response.status);
          }
        } catch (dht11Error) {
          console.warn('DHT11 fetch error:', dht11Error);
        }

        // Fetch proximity data
        try {
          const proximityResponse = await fetch('/api/proximity-status');
          if (proximityResponse.ok) {
            const proximityResult = await proximityResponse.json();
            setProximityData(proximityResult);
            console.log('Proximity data updated:', proximityResult);
          } else {
            console.warn('Proximity sensor not available:', proximityResponse.status);
          }
        } catch (proximityError) {
          console.warn('Proximity fetch error:', proximityError);
        }
        
      } catch (error) {
        console.error('Error fetching sensor data:', error);
        setError(error instanceof Error ? error.message : 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    // Initial fetch
    fetchSensorData();
    
    // Poll every 5 seconds
    const interval = setInterval(fetchSensorData, 5000);
    
    return () => clearInterval(interval);
  }, []);

  return {
    dht11Data,
    proximityData,
    loading,
    error
  };
};
