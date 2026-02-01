import React from 'react';
import { useTheme } from '@/components/ThemeProvider';
import { ThemeToggle } from '@/components/ThemeToggle';
import Logo from '@/components/Logo';
import TemperatureDisplay from '@/components/TemperatureDisplay';

interface StatusHeaderProps {
  currentTime: string;
  buildingName?: string;
}

const StatusHeader: React.FC<StatusHeaderProps> = ({ currentTime, buildingName = "Building" }) => {
  const { theme } = useTheme();
  return (
    <header className="p-4 shadow-md bg-background dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div className="container mx-auto flex justify-between items-center">
        {/* Logo and Building Name */}
        <div className="flex items-center gap-4">
          <Logo animated size="md" />
          <div className="h-8 w-px bg-gray-300 dark:bg-gray-700" />
          <h1 className="text-lg font-medium text-gray-800 dark:text-gray-200">{buildingName}</h1>
        </div>
        {/* Time and Temperature */}
        <div className="flex items-center gap-6">
          <div className="text-center hidden sm:block">
            <p className="text-xs text-gray-500 dark:text-gray-400">Local Time</p>
            <p className="text-lg font-mono">{currentTime}</p>
          </div>
          <TemperatureDisplay />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};

export default StatusHeader;
