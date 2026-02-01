import { useState, useEffect } from 'react';

/**
 * Custom hook that handles proximity detection
 * Connects to the backend API to get sensor data from the Raspberry Pi
 */

interface ProximityStatus {
  person_detected: boolean;
  distance_cm: number;
}



export const useProximityDetection = () => {
  const [state, setState] = useState<{ isNearby: boolean; distance: number }>({ isNearby: false, distance: 819 });
  useEffect(() => {
    const fetchProximity = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/proximity');
        if (!res.ok) throw new Error('API call failed');
        const data: ProximityStatus = await res.json();
        console.log('DEBUG: http://localhost:5000/api/proximity response:', data);
        setState({
          isNearby: Boolean(data && data.person_detected),
          distance: typeof data.distance_cm === 'number' ? data.distance_cm : 819
        });
        // Unified log format for all readings
        if (data.distance_cm === 819) {
          console.log('Proximity Reading - Invalid reading: 819cm, person detected: false');
        } else {
          console.log(`Proximity Reading - Distance: ${data.distance_cm}cm, person detected: ${!!data.person_detected}`);
        }
      } catch (e) {
        setState({ isNearby: false, distance: 819 });
        console.log('Proximity Reading - Invalid reading: 819cm, person detected: false');
      }
    };
    fetchProximity();
    const interval = setInterval(fetchProximity, 2000);
    return () => clearInterval(interval);
  }, []);
  return state;
};
