import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Thermometer, ThermometerSun, ThermometerSnowflake } from 'lucide-react';
import { useTranslation } from './TranslationContext';

const TemperatureDisplay: React.FC = () => {
  const { t, language } = useTranslation();
  const [roomTemperature, setRoomTemperature] = useState<number | null>(null);
  const [externalTemperature, setExternalTemperature] = useState<number | null>(null);
  const [humidity, setHumidity] = useState<number | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [showDetails, setShowDetails] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string>('');
  
  // Get temperature data from backend API
  useEffect(() => {
    const updateTemperatures = async () => {
      try {
        // Fetch room temperature and humidity from DHT11 sensor
        const dht11Response = await fetch('http://localhost:5000/api/sensors/dht11');
        let roomData = null;
        if (dht11Response.ok) {
          roomData = await dht11Response.json();
          if (roomData.temperature !== undefined) {
            setRoomTemperature(parseFloat(roomData.temperature));
          }
          if (roomData.humidity !== undefined) {
            setHumidity(parseFloat(roomData.humidity));
          }
        }
        
        // Fetch external temperature from weather API
        const weatherResponse = await fetch('http://localhost:5000/api/weather');
        let weatherData = null;
        if (weatherResponse.ok) {
          weatherData = await weatherResponse.json();
          if (weatherData.temperature !== undefined) {
            setExternalTemperature(parseFloat(weatherData.temperature));
          }
        }
        
        if (roomData || weatherData) {
          setLastUpdated(new Date().toLocaleTimeString());
          setError('');
          
          if (!isConnected) {
            console.log('Successfully connected to temperature sensor APIs');
            setIsConnected(true);
          }
        } else {
          throw new Error('No temperature data available');
        }
      } catch (error) {
        console.error('Error fetching temperature data:', error);
        setError('Unable to connect to temperature sensors');
        if (isConnected) {
          console.log('Lost connection to temperature sensor APIs');
          setIsConnected(false);
        }
      }
    };

    // Initial update
    updateTemperatures();
    
    // Update temperatures every 10 seconds
    const interval = setInterval(updateTemperatures, 10000);
    
    return () => clearInterval(interval);
  }, [isConnected]);
  
  // Icon based on temperature
  const getTempIcon = () => {
    if (roomTemperature === null) return <Thermometer size={16} />;
    if (roomTemperature > 25) return <ThermometerSun size={16} className="text-orange-500" />;
    if (roomTemperature < 18) return <ThermometerSnowflake size={16} className="text-blue-500" />;
    return <Thermometer size={16} className="text-green-500" />;
  };
  
  const displayTemp = error ? '--' : (roomTemperature !== null ? `${roomTemperature.toFixed(1)}°C` : '--');
  
  return (
    <div className="relative">
      <button
        className="flex items-center px-3 py-1 bg-white/20 dark:bg-gray-700/50 rounded-md text-gray-800 dark:text-white hover:bg-white/30 dark:hover:bg-gray-700/70 transition-colors"
        onClick={() => setShowDetails(!showDetails)}
      >
        {getTempIcon()}
        <span className="ml-2">{displayTemp}</span>
      </button>
      
      {showDetails && (
        <Card className="absolute top-full right-0 mt-2 p-3 w-64 z-30 shadow-lg border-2 bg-white dark:bg-gray-800">
          {error ? (
            <div className="text-red-500 text-sm text-center">
              {error}
            </div>
          ) : (
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="font-medium">{t('roomTemperature') || 'Room Temperature'}</span>
                <span className="text-green-600">{roomTemperature !== null ? `${roomTemperature.toFixed(1)}°C` : '--'}</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="font-medium">{t('externalTemperature') || 'External Temperature'}</span>
                <span className={externalTemperature && externalTemperature > 25 ? 'text-orange-500' : externalTemperature && externalTemperature < 15 ? 'text-blue-500' : 'text-green-500'}>
                  {externalTemperature !== null ? `${externalTemperature.toFixed(1)}°C` : '--'}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="font-medium">{t('humidity') || 'Humidity'}</span>
                <span className="text-blue-600">
                  {humidity !== null ? `${humidity.toFixed(1)}%` : '--'}
                </span>
              </div>
              
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-1 pt-1 border-t border-gray-100 dark:border-gray-700">
                {isConnected ? (
                  `${t('lastUpdated') || 'Last updated'} ${lastUpdated || (language === 'en-US' ? 'just now' : 'à l\'instant')}`
                ) : (
                  language === 'en-US' ? 'Sensor offline' : 'Capteur hors ligne'
                )}
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default TemperatureDisplay;

