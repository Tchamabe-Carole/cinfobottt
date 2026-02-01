
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';

interface MapLocation {
  id: string;
  name: string;
  x: number;
  y: number;
  floor: number;
  category: string;
}

interface HolographicMapProps {
  onLocationSelect: (location: string) => void;
  selectedLocation?: string;
  className?: string;
  adjustable?: boolean;
}

const HolographicMap: React.FC<HolographicMapProps> = ({ 
  onLocationSelect,
  selectedLocation,
  className = '',
  adjustable = true
}) => {
  const [rotationX, setRotationX] = useState(20);
  const [rotationY, setRotationY] = useState(30);
  const [scale, setScale] = useState(1);
  const [floor, setFloor] = useState(1);
  const [mapStyle, setMapStyle] = useState<'holographic' | 'standard'>('holographic');
  const [locations] = useState<MapLocation[]>([
    { id: 'reception', name: 'Reception', x: 50, y: 20, floor: 1, category: 'common' },
    { id: 'office1', name: 'Office 1', x: 30, y: 50, floor: 3, category: 'office' },
    { id: 'office2', name: 'Office 2', x: 30, y: 70, floor: 3, category: 'office' },
    { id: 'cafeteria', name: 'Cafeteria', x: 70, y: 50, floor: 1, category: 'common' },
    { id: 'meetingroom', name: 'Meeting Room', x: 50, y: 60, floor: 2, category: 'meeting' },
    { id: 'classroom1', name: 'Classroom 1', x: 30, y: 30, floor: 2, category: 'classroom' },
    { id: 'classroom2', name: 'Classroom 2', x: 70, y: 30, floor: 2, category: 'classroom' },
    { id: 'restroom1', name: 'Restroom', x: 50, y: 40, floor: 1, category: 'facility' },
    { id: 'restroom2', name: 'Restroom', x: 50, y: 40, floor: 2, category: 'facility' },
    { id: 'restroom3', name: 'Restroom', x: 50, y: 40, floor: 3, category: 'facility' },
    { id: 'emergency', name: 'Emergency', x: 10, y: 10, floor: 1, category: 'emergency' },
    { id: 'exit1', name: 'Exit', x: 90, y: 10, floor: 1, category: 'exit' },
    { id: 'exit2', name: 'Exit', x: 10, y: 90, floor: 1, category: 'exit' },
    { id: 'exit3', name: 'Exit', x: 90, y: 90, floor: 1, category: 'exit' },
    { id: 'library', name: 'Library', x: 70, y: 70, floor: 2, category: 'common' },
  ]);
  
  // Simulating holographic animation
  useEffect(() => {
    if (mapStyle === 'holographic') {
      const interval = setInterval(() => {
        setRotationY(prev => (prev + 0.5) % 360);
      }, 100);
      
      return () => clearInterval(interval);
    }
  }, [mapStyle]);

  // Get the color for a location point based on its category
  const getLocationColor = (category: string) => {
    switch (category) {
      case 'emergency': return 'bg-red-500';
      case 'exit': return 'bg-green-500';
      case 'office': return 'bg-blue-500';
      case 'classroom': return 'bg-amber-500';
      case 'meeting': return 'bg-purple-500';
      case 'facility': return 'bg-gray-500';
      default: return 'bg-bot-primary';
    }
  };
  
  return (
    <div className={`relative ${className}`}>
      {/* Map container */}
      <div 
        className={`w-full h-64 md:h-96 relative ${
          mapStyle === 'holographic' 
            ? 'bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/40 rounded-3xl overflow-hidden' 
            : 'bg-white/90 border-2 rounded-lg'
        }`}
        style={{
          perspective: '800px',
          transformStyle: 'preserve-3d'
        }}
      >
        {/* Building model */}
        <div
          className="absolute inset-[10%] bg-white/10 rounded-lg border border-white/20"
          style={{
            transform: `rotateX(${rotationX}deg) rotateY(${rotationY}deg) scale(${scale})`,
            transformStyle: 'preserve-3d',
            transition: 'transform 0.3s ease'
          }}
        >
          {/* Floor base */}
          <div className={`absolute inset-0 
            ${mapStyle === 'holographic' ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 backdrop-blur-sm' : 'bg-gray-100/90'}
            border ${mapStyle === 'holographic' ? 'border-white/20' : 'border-gray-300'} rounded-lg`}>
            
            {/* Grid lines */}
            <div className="absolute inset-0 grid grid-cols-10 grid-rows-10">
              {Array.from({ length: 9 }).map((_, i) => (
                <React.Fragment key={`grid-${i}`}>
                  <div className={`absolute left-0 right-0 h-px top-[${(i + 1) * 10}%] ${mapStyle === 'holographic' ? 'bg-white/20' : 'bg-gray-300/50'}`} />
                  <div className={`absolute top-0 bottom-0 w-px left-[${(i + 1) * 10}%] ${mapStyle === 'holographic' ? 'bg-white/20' : 'bg-gray-300/50'}`} />
                </React.Fragment>
              ))}
            </div>
            
            {/* Room markers */}
            {locations
              .filter(loc => loc.floor === floor)
              .map(location => (
                <div 
                  key={location.id}
                  className={`absolute w-3 h-3 rounded-full ${getLocationColor(location.category)} cursor-pointer
                    ${selectedLocation === location.id ? 'ring-4 ring-white animate-pulse z-10' : ''}
                    ${mapStyle === 'holographic' ? 'shadow-glow' : ''}
                  `}
                  style={{ 
                    left: `${location.x}%`, 
                    top: `${location.y}%`,
                    transform: 'translate(-50%, -50%)'
                  }}
                  onClick={() => onLocationSelect(location.id)}
                >
                  <div className={`absolute w-20 text-xs font-medium text-center -mt-5 ml-1
                    ${mapStyle === 'holographic' ? 'text-white' : 'text-gray-800'}`}
                    style={{ transform: 'translateX(-50%)' }}
                  >
                    {location.name}
                  </div>
                </div>
            ))}
            
            {/* Show floor number */}
            <div className={`absolute bottom-2 right-2 rounded-full w-6 h-6 flex items-center justify-center 
              ${mapStyle === 'holographic' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-800'} text-xs font-bold`}>
              {floor}
            </div>
          </div>
        </div>
        
        {/* Floating particles effect for holographic map */}
        {mapStyle === 'holographic' && (
          <>
            {[...Array(15)].map((_, i) => (
              <div 
                key={i}
                className="absolute w-1 h-1 bg-white/70 rounded-full animate-float"
                style={{ 
                  top: `${Math.random() * 100}%`,
                  left: `${Math.random() * 100}%`,
                  animationDuration: `${Math.random() * 3 + 2}s`,
                  animationDelay: `${Math.random() * 2}s`
                }}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-t from-blue-900/30 to-transparent pointer-events-none"></div>
          </>
        )}
      </div>
      
      {/* Map control panel */}
      {adjustable && (
        <div className={`mt-4 p-3 rounded-lg ${mapStyle === 'holographic' ? 'bg-gray-800/70' : 'bg-gray-100'}`}>
          <div className="flex justify-between items-center mb-3">
            <h4 className={`text-sm font-medium ${mapStyle === 'holographic' ? 'text-white' : 'text-gray-800'}`}>Map Controls</h4>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => setMapStyle(prev => prev === 'holographic' ? 'standard' : 'holographic')}
              className="text-xs h-7"
            >
              {mapStyle === 'holographic' ? 'Standard View' : 'Holographic View'}
            </Button>
          </div>
          
          <div className="grid grid-cols-2 gap-2 mb-3">
            <div>
              <label className={`block text-xs mb-1 ${mapStyle === 'holographic' ? 'text-gray-300' : 'text-gray-600'}`}>
                Floor
              </label>
              <div className="flex gap-1">
                {[1, 2, 3].map(f => (
                  <Button
                    key={f}
                    variant={floor === f ? "default" : "outline"}
                    size="sm"
                    className="flex-1 h-7 text-xs"
                    onClick={() => setFloor(f)}
                  >
                    {f}
                  </Button>
                ))}
              </div>
            </div>
            
            <div>
              <label className={`block text-xs mb-1 ${mapStyle === 'holographic' ? 'text-gray-300' : 'text-gray-600'}`}>
                Zoom
              </label>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-7"
                  onClick={() => setScale(prev => Math.max(0.5, prev - 0.1))}
                >
                  -
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-7"
                  onClick={() => setScale(1)} // Reset
                >
                  Reset
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 h-7"
                  onClick={() => setScale(prev => Math.min(1.5, prev + 0.1))}
                >
                  +
                </Button>
              </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={`block text-xs mb-1 ${mapStyle === 'holographic' ? 'text-gray-300' : 'text-gray-600'}`}>
                X Rotation
              </label>
              <input
                type="range"
                min="0"
                max="45"
                value={rotationX}
                onChange={(e) => setRotationX(parseInt(e.target.value))}
                className="w-full"
              />
            </div>
            
            <div>
              <label className={`block text-xs mb-1 ${mapStyle === 'holographic' ? 'text-gray-300' : 'text-gray-600'}`}>
                Y Rotation
              </label>
              <input
                type="range"
                min="0"
                max="360"
                value={rotationY}
                onChange={(e) => setRotationY(parseInt(e.target.value))}
                className="w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HolographicMap;
