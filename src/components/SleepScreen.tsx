
import React from 'react';
import Logo from './Logo';

interface SleepScreenProps {
  currentTime: string;
}

const SleepScreen: React.FC<SleepScreenProps> = ({ currentTime }) => {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-gray-900 to-black text-white">
      <div className="text-center p-8 max-w-3xl">
        <div className="mb-6 flex justify-center">
          <Logo size="lg" showText={true} />
        </div>
        
        <h1 className="text-5xl font-bold mb-2 text-white">{currentTime}</h1>
        
        <div className="mt-12 mx-auto max-w-lg px-4">
          <h2 className="text-2xl font-semibold mb-4 text-white">Welcome to CinfoBot</h2>
          <p className="mb-6 text-lg text-white">
            An intelligent guidance and assistance system that can be customized 
            for any institution. CinfoBot provides attendance management, 
            directions, emergency services, and personalized assistance.
          </p>
          <div className="text-sm text-blue-200">
            Approach the screen to activate
          </div>
        </div>
        
        {/* Animated indicator to approach */}
        <div className="mt-16 flex justify-center">
          <div className="relative w-16 h-16">
            <div className="absolute inset-0 border-2 border-blue-400 rounded-full animate-ping opacity-75"></div>
            <div className="absolute inset-3 border-2 border-blue-300 rounded-full animate-ping opacity-50 animation-delay-150"></div>
            <div className="absolute inset-6 border-2 border-blue-200 rounded-full animate-ping opacity-25 animation-delay-300"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SleepScreen;
