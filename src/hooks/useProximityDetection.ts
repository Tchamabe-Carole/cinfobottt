import { useState, useEffect } from 'react';

interface ProximityStatus {
  person_detected: boolean;
  distance_cm: number;
}

/**
 * useProximityDetection
 * Returns: { isNearby: boolean, distance: number }
 * - isNearby: true if a person is detected by the sensor
 * - distance: distance in cm (819 means invalid/no reading)
 *
 * This hook always returns an object with both properties, never undefined/null/boolean.
 */
export const useProximityDetection = () => {
  const [state, setState] = useState<{ isNearby: boolean; distance: number }>({ isNearby: false, distance: 819 });

  useEffect(() => {
    let isMounted = true;
    const fetchProximity = async () => {
      try {
        const res = await fetch('http://localhost:5000/api/proximity');
        if (!res.ok) throw new Error('API call failed');
        const data = await res.json();
        if (!isMounted) return;
        setState({
          isNearby: Boolean(data && data.person_detected),
          distance: typeof data.distance_cm === 'number' ? data.distance_cm : 819
        });
      } catch (e) {
        if (!isMounted) return;
        setState({ isNearby: false, distance: 819 });
      }
    };
    fetchProximity();
    const interval = setInterval(fetchProximity, 2000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return state;
};