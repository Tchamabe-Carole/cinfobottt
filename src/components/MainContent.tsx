import React, { useRef } from 'react';
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Avatar from "@/components/Avatar";
import ControlPanel from "@/components/ControlPanel";
import VoiceTab from "@/components/VoiceTab";
import AttendanceTab from "@/components/AttendanceTab";
import GuidanceTab from "@/components/GuidanceTab";
import { useTranslation } from '@/components/TranslationContext';
import TemperatureDisplay from './TemperatureDisplay';
import { useSensorData } from './useSensorData';
import { useProximityDetection } from './useProximityDetection';

interface MainContentProps {
  avatarState: 'idle' | 'listening' | 'talking' | 'processing';
  message: string;
  activeTab: string;
  isListening: boolean;
  voiceEnabled: boolean;
  selectedLanguage: string;
  faceRecognitionActive: boolean;
  personName: string | null;
  personType: 'employee' | 'visitor' | null;
  onTabChange: (tab: string) => void;
  onSpeechResult: (text: string) => void;
  onGestureDetected: (gesture: string) => void;
  onPersonDetected: (name: string) => void;
  onLanguageChange: (language: string) => void;
  onVoiceToggle: () => void;
  onListeningToggle: () => void;
  onEmergency: () => void;
  onLocationSelect: (location: string) => void;
  onDownloadAttendance: (type: 'employees' | 'visitors') => void;
}

const MainContent: React.FC<MainContentProps> = ({
  avatarState,
  message,
  activeTab,
  isListening,
  voiceEnabled,
  selectedLanguage,
  faceRecognitionActive,
  personName,
  personType,
  onTabChange,
  onSpeechResult,
  onGestureDetected,
  onPersonDetected,
  onLanguageChange,
  onVoiceToggle,
  onListeningToggle,
  onEmergency,
  onLocationSelect,
  onDownloadAttendance
}) => {
  const { t } = useTranslation();
  const tabsRef = useRef<HTMLDivElement>(null);
  const { dht11, weather, loading: dhtLoading, error: dhtError } = useSensorData();
  // Use the proximity detection hook (always returns { isNearby, distance })
  // Defensive: fallback to default object if the hook ever returns a boolean (old cache)
  const proximityRaw = useProximityDetection() ?? { isNearby: false, distance: 819 };
  const proximity = typeof proximityRaw === 'object' && proximityRaw !== null && 'isNearby' in proximityRaw && 'distance' in proximityRaw
    ? proximityRaw
    : { isNearby: false, distance: 819 };
  const isUserNearby = proximity.isNearby;
  const proximityDistance = proximity.distance;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-1">
        <Card className="p-6 flex flex-col items-center shadow-lg border-2 h-full bg-white">
          <div className="mb-6 relative">
            <Avatar state={avatarState} />
            
            <div className="absolute -bottom-4 left-1/2 transform -translate-x-1/2 w-32 h-4 bg-gradient-to-r from-blue-500/30 via-blue-400/30 to-blue-600/30 rounded-full blur-xl"></div>
          </div>
          
          <div className="w-full p-4 rounded-lg bg-gradient-to-r from-blue-600 to-blue-700 text-white mt-4">
            <p className="text-center text-white">{message}</p>
          </div>
          
          <ControlPanel 
            isListening={isListening}
            voiceEnabled={voiceEnabled}
            selectedLanguage={selectedLanguage}
            onLanguageChange={onLanguageChange}
            onVoiceToggle={onVoiceToggle}
            onListeningToggle={onListeningToggle}
            onEmergency={onEmergency}
          />
        </Card>
      </div>
      
      <div className="md:col-span-2" ref={tabsRef}>
        <Tabs 
          value={activeTab}
          className="w-full"
          onValueChange={onTabChange}
        >
          <TabsList className="grid grid-cols-3 mb-4">
            <TabsTrigger value="voice" className="text-black">{t('voiceMode')}</TabsTrigger>
            <TabsTrigger value="attendance" className="text-black">{t('attendance')}</TabsTrigger>
            <TabsTrigger value="guidance" className="text-black">{t('directions')}</TabsTrigger>
          </TabsList>
          
          <Card className="border-2 shadow-lg bg-white">
            <TabsContent value="voice" className="p-4">
              <VoiceTab
                isListening={isListening}
                onSpeechResult={onSpeechResult}
                onGestureDetected={onGestureDetected}
                onTabChange={onTabChange}
              />
            </TabsContent>
            
            <TabsContent value="attendance" className="p-4">
              <AttendanceTab
                faceRecognitionActive={faceRecognitionActive}
                personName={personName}
                personType={personType}
                onPersonDetected={onPersonDetected}
              />
            </TabsContent>
            
            <TabsContent value="guidance" className="p-0">
              <GuidanceTab
                isListening={isListening}
                onSpeechResult={onSpeechResult}
                onGestureDetected={onGestureDetected}
                onLocationSelect={onLocationSelect}
                onTabChange={onTabChange}
              />
            </TabsContent>
          </Card>
        </Tabs>
      </div>

      <div className="mt-6">
        <h3 className="text-lg font-semibold mb-2">Proximity Sensor</h3>
        <p>Person Detected: {isUserNearby ? 'Yes' : 'No'}</p>
      </div>
      <div className="mt-6">
        <h3 className="text-lg font-semibold mb-2">Room Sensor</h3>
        {dhtLoading ? (
          <p>Loading sensor data...</p>
        ) : dhtError ? (
          <p className="text-red-600">{dhtError}</p>
        ) : (
          <div>
            {dht11 && (
              <>
                <p>Temperature (Room): {dht11.temperature}°C</p>
                <p>Humidity: {dht11.humidity}%</p>
              </>
            )}
            {weather && weather.temperature !== null && (
              <>
                <p>Temperature (Outside): {weather.temperature}°C</p>
                {weather.description && <p>Condition: {weather.description}</p>}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MainContent;
