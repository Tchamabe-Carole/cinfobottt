
import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  animated?: boolean;
}

const Logo: React.FC<LogoProps> = ({ size = 'md', showText = true, animated = false }) => {
  // Size mapping
  const sizeMap = {
    sm: { container: 'w-8 h-8', text: 'text-lg' },
    md: { container: 'w-12 h-12', text: 'text-2xl' },
    lg: { container: 'w-16 h-16', text: 'text-3xl' }
  };

  return (
    <div className="flex items-center gap-3">
      <div className={`${sizeMap[size].container} rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold ${sizeMap[size].text} ${animated ? 'animate-pulse' : ''}`}>
        C
      </div>
      {showText && (
        <div className="flex flex-col items-start">
          <h1 className="font-bold text-xl leading-tight">CinfoBot</h1>
        </div>
      )}
    </div>
  );
};

export default Logo;
