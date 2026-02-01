
import React, { useState, useEffect } from 'react';

type AvatarState = 'idle' | 'listening' | 'talking' | 'processing';

interface AvatarProps {
  state: AvatarState;
}

const Avatar: React.FC<AvatarProps> = ({ state }) => {
  const [randomBlink, setRandomBlink] = useState(false);
  const [floatOffset, setFloatOffset] = useState(0);
  
  // Random blinking effect
  useEffect(() => {
    const blinkInterval = setInterval(() => {
      setRandomBlink(true);
      setTimeout(() => setRandomBlink(false), 200);
    }, Math.random() * 3000 + 2000);
    
    return () => clearInterval(blinkInterval);
  }, []);
  
  // Floating animation effect
  useEffect(() => {
    let animationFrame: number;
    let time = 0;
    
    const animate = () => {
      time += 0.02;
      const newOffset = Math.sin(time) * 5;
      setFloatOffset(newOffset);
      animationFrame = requestAnimationFrame(animate);
    };
    
    animationFrame = requestAnimationFrame(animate);
    
    return () => cancelAnimationFrame(animationFrame);
  }, []);

  const renderFace = () => {
    switch (state) {
      case 'listening':
        return (
          <div className="relative">
            <div className="absolute inset-0 bg-blue-400/30 rounded-full animate-pulse"></div>
            <div className="relative z-10 flex flex-col items-center">
              <div className="flex gap-6 mb-4">
                <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
                <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
              </div>
              <div className="w-12 h-2 bg-white rounded-full animate-pulse"></div>
            </div>
          </div>
        );
      
      case 'talking':
        return (
          <div className="flex flex-col items-center">
            <div className="flex gap-6 mb-4">
              <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
              <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
            </div>
            <div className="w-12 h-2 bg-white rounded-full animate-talking"></div>
          </div>
        );
      
      case 'processing':
        return (
          <div className="flex flex-col items-center">
            <div className="flex gap-6 mb-4">
              <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
              <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
            </div>
            <div className="w-10 h-10 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
        );
      
      case 'idle':
      default:
        return (
          <div className="flex flex-col items-center">
            <div className="flex gap-6 mb-4">
              <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
              <div className={`w-8 h-8 rounded-full bg-white ${randomBlink ? 'h-1 mt-4' : ''}`}></div>
            </div>
            <div className="w-12 h-2 bg-white rounded-full"></div>
          </div>
        );
    }
  };

  return (
    <div className="relative flex items-center justify-center" style={{ transform: `translateY(${floatOffset}px)` }}>
      {/* Shadow that moves inversely to create floating illusion */}
      <div 
        className="absolute -bottom-8 w-32 h-6 bg-black/10 rounded-full blur-md"
        style={{ transform: `scale(${1 - Math.abs(floatOffset) / 15})` }}
      ></div>
      
      {/* Main avatar body - updated to match the blue gradient in the image */}
      <div className="w-48 h-48 bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 rounded-full flex items-center justify-center relative overflow-hidden">
        {/* Inner glow */}
        <div className="absolute inset-2 rounded-full bg-gradient-to-br from-white/20 to-transparent"></div>
        
        {/* Face */}
        {renderFace()}
        
        {/* Floating particles */}
        {state === 'idle' && [...Array(5)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white/70 rounded-full"
            style={{
              top: `${Math.random() * 100}%`,
              left: `${Math.random() * 100}%`,
              animation: `float ${2 + Math.random() * 3}s infinite ease-in-out ${Math.random() * 2}s`
            }}
          />
        ))}
      </div>
      
      {/* Voice wave animation when listening */}
      {state === 'listening' && (
        <div className="absolute -bottom-8 left-0 right-0 flex justify-center gap-2">
          {[...Array(5)].map((_, i) => (
            <div 
              key={i} 
              className="bg-blue-400 w-2 rounded-full" 
              style={{ 
                animation: `wave 0.5s ease-in-out ${i * 0.1}s infinite alternate`,
                height: `${Math.random() * 24 + 8}px`
              }}
            ></div>
          ))}
        </div>
      )}
      
      {/* Transparent stand/base - to create floating illusion */}
      <div className="absolute -bottom-6 w-10 h-10 bg-transparent border-l-2 border-r-2 border-blue-500/30"></div>
    </div>
  );
};

export default Avatar;
