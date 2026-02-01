
import React from 'react';
import { Button } from "@/components/ui/button";
import SpeechRecognition from "@/components/SpeechRecognition";
import VoiceGestureControl from "@/components/VoiceGestureControl";
import { useTranslation } from '@/components/TranslationContext';

interface GuidanceTabProps {
  isListening: boolean;
  onSpeechResult: (text: string) => void;
  onGestureDetected: (gesture: string) => void;
  onLocationSelect: (location: string) => void;
  onTabChange: (tab: string) => void;
}

const GuidanceTab: React.FC<GuidanceTabProps> = ({
  isListening,
  onSpeechResult,
  onGestureDetected,
  onLocationSelect,
  onTabChange
}) => {
  const { t, language } = useTranslation();

  const locations = language === 'en-US' ? 
    ['Reception', 'Cafeteria', 'Meeting Room', 'Restroom', 'Exit', 'Office', 'Classroom',
     'Library', 'Laboratory', 'Auditorium'] :
    ['Réception', 'Cafétéria', 'Salle de Réunion', 'Toilettes', 'Sortie', 'Bureau', 'Salle de Classe',
     'Bibliothèque', 'Laboratoire', 'Auditorium'];

  return (
    <div className="space-y-4 p-4">
      <h3 className="text-xl font-bold text-black">{t('whereToGo')}</h3>
      
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
        {locations.map(location => (
          <Button 
            key={location}
            variant="outline"
            className="h-16 text-black border-gray-300"
            onClick={() => onLocationSelect(location)}
          >
            <span className="text-black">{location}</span>
          </Button>
        ))}
      </div>
      
      <div className="mt-6">
        <h4 className="font-medium mb-2 text-black">{t('trySaying')}:</h4>
        <div className="grid md:grid-cols-2 gap-4">
          <SpeechRecognition 
            onSpeechResult={onSpeechResult}
            isListening={isListening}
            onListeningChange={() => {}}
            onTabChange={onTabChange}
          />
          <VoiceGestureControl 
            onGestureDetected={onGestureDetected}
            isListening={isListening}
          />
        </div>
      </div>
    </div>
  );
};

export default GuidanceTab;
