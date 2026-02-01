
import React from 'react';
import SpeechRecognition from "@/components/SpeechRecognition";
import VoiceGestureControl from "@/components/VoiceGestureControl";
import { useTranslation } from '@/components/TranslationContext';

interface VoiceTabProps {
  isListening: boolean;
  onSpeechResult: (text: string) => void;
  onGestureDetected: (gesture: string) => void;
  onTabChange: (tab: string) => void;
}

const VoiceTab: React.FC<VoiceTabProps> = ({
  isListening,
  onSpeechResult,
  onGestureDetected,
  onTabChange
}) => {
  const { t, language } = useTranslation();

  return (
    <>
      <h2 className="text-xl font-bold mb-4 text-black">{t('voiceAssistant')}</h2>
      <p className="mb-4 text-black">
        {language === 'en-US' 
          ? 'Ask me about attendance, directions, or general information.' 
          : 'Demandez-moi des informations sur la présence, les directions ou des informations générales.'}
      </p>
      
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
      
      <div className="mt-6">
        <h3 className="font-medium mb-2 text-black">{t('trySaying')}:</h3>
        <ul className="list-disc pl-5 space-y-1">
          <li className="text-black">{language === 'en-US' ? '"I need to sign in for attendance"' : '"J\'ai besoin de m\'enregistrer pour la présence"'}</li>
          <li className="text-black">{language === 'en-US' ? '"Where is the cafeteria?"' : '"Où est la cafétéria?"'}</li>
          <li className="text-black">{language === 'en-US' ? '"What time is it?"' : '"Quelle heure est-il?"'}</li>
          <li className="text-black">{language === 'en-US' ? '"How do I get to the library?"' : '"Comment puis-je me rendre à la bibliothèque?"'}</li>
        </ul>
      </div>
    </>
  );
};

export default VoiceTab;
