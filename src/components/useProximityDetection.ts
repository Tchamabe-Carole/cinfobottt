import { useState, useEffect } from 'react';

export function useProximityDetection() {
  const [isUserNearby, setIsUserNearby] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string|null>(null);

  useEffect(() => {
    const fetchProximity = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch('http://localhost:5000/api/proximity');
        if (response.ok) {
          const data = await response.json();
          // Accept both person_detected and detected keys, and ignore invalid values (like 819)
          const detected = (typeof data.person_detected === 'boolean')
            ? data.person_detected
            : (typeof data.detected === 'boolean' ? data.detected : false);
          setIsUserNearby(detected);
        } else {
          setError('Failed to fetch proximity data');
          setIsUserNearby(false);
        }
      } catch (e) {
        setError('Failed to fetch proximity data');
        setIsUserNearby(false);
      }
      setLoading(false);
    };
    fetchProximity();
    const interval = setInterval(fetchProximity, 2000); // 2s for responsiveness
    return () => clearInterval(interval);
  }, []);

  return isUserNearby;
}
