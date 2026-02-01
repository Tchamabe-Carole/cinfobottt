
import React from 'react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from './TranslationContext';

interface ControlPanelProps {
  isListening: boolean;
  voiceEnabled: boolean;
  selectedLanguage: string;
  onLanguageChange: (lang: string) => void;
  onVoiceToggle: () => void;
  onListeningToggle: () => void;
  onEmergency: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({
  isListening,
  voiceEnabled,
  selectedLanguage,
  onLanguageChange,
  onVoiceToggle,
  onListeningToggle,
  onEmergency
}) => {
  const { t } = useTranslation();
  
  const languages = [
    { code: "en-US", name: "English" },
    { code: "fr-FR", name: "Français" }
  ];
  
  return (
    <div className="mt-6 w-full space-y-2">
      {/* Language selector */}
      <div className="flex items-center justify-between mb-2 p-2 bg-gray-100 rounded-md">
        <span className="font-medium">{t('selectLanguage')}</span>
        <Select value={selectedLanguage} onValueChange={onLanguageChange}>
          <SelectTrigger className="w-32 h-8">
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent>
            {languages.map((lang) => (
              <SelectItem key={lang.code} value={lang.code}>
                {lang.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {/* Voice toggle */}
      <div className="flex items-center justify-between mb-2 p-2 bg-gray-100 rounded-md">
        <span className="font-medium">{t('voiceOutput')}</span>
        <div className="flex items-center">
          {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <Switch 
            checked={voiceEnabled}
            onCheckedChange={onVoiceToggle}
            className="ml-2"
          />
        </div>
      </div>
      
      <Button 
        className="w-full bg-bot-primary hover:bg-bot-primary/90"
        onClick={onListeningToggle}
      >
        {isListening ? t('stopListening') : t('activateVoiceAssistant')}
      </Button>
      
      <Button 
        variant="destructive"
        className="w-full"
        onClick={onEmergency}
      >
        {t('emergencyAssistance')}
      </Button>
    </div>
  );
};

export default ControlPanel;
