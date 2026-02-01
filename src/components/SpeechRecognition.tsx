
import React, { useState, useEffect, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import TextToSpeech from '@/services/TextToSpeech';
import TaskManager from '@/services/TaskManager';
import { toast } from '@/hooks/use-toast';

// Define Speech Recognition interface for TypeScript
interface SpeechRecognitionInterface extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onstart: (event: Event) => void;
  onresult: (event: SpeechRecognitionEvent) => void;
  onend: (event: Event) => void;
  onerror: (event: SpeechRecognitionErrorEvent) => void;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionInterface;
}

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item(index: number): SpeechRecognitionResult;
  0: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item(index: number): SpeechRecognitionAlternative;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message: string;
}

interface LanguageOption {
  code: string;
  name: string;
}

interface SpeechRecognitionProps {
  onSpeechResult: (text: string) => void;
  isListening: boolean;
  onListeningChange: (isListening: boolean) => void;
  onTabChange?: (tab: string) => void;
}

const SpeechRecognition: React.FC<SpeechRecognitionProps> = ({ 
  onSpeechResult, 
  isListening, 
  onListeningChange,
  onTabChange
}) => {
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [selectedLanguage, setSelectedLanguage] = useState("en-US");
  const recognitionRef = useRef<SpeechRecognitionInterface | null>(null);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  
  // Available languages - limited to English and French only as requested
  const languages: LanguageOption[] = [
    { code: "en-US", name: "English" },
    { code: "fr-FR", name: "Français" }
  ];
  
  // Update TaskManager language when speech recognition language changes
  useEffect(() => {
    TaskManager.setLanguage(selectedLanguage);
  }, [selectedLanguage]);
  
  // Properly clean up recognition when component unmounts or listening stops
  const cleanupRecognition = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
        recognitionRef.current = null;
      } catch (e) {
        console.error("Error cleaning up recognition:", e);
      }
    }
  };
  
  // Initialize recognition
  useEffect(() => {
    return () => {
      cleanupRecognition();
    };
  }, []);
  
  useEffect(() => {
    // Get the appropriate SpeechRecognition constructor
    const SpeechRecognitionConstructor = (window as any).SpeechRecognition || 
                                       (window as any).webkitSpeechRecognition ||
                                       null;
                                       
    if (!SpeechRecognitionConstructor) {
      setError("Speech recognition not supported in this browser");
      return;
    }
    
    if (isListening && !recognitionRef.current) {
      // Create new recognition instance
      try {
        recognitionRef.current = new SpeechRecognitionConstructor();
        const recognition = recognitionRef.current;
        
        // Configure for better accuracy
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.lang = selectedLanguage;
        recognition.maxAlternatives = 3;
        
        recognition.onstart = () => {
          setError("");
          setTranscript("");
          console.log("Speech recognition started");
        };
        
        recognition.onresult = (event: SpeechRecognitionEvent) => {
          const current = event.resultIndex;
          const result = event.results[current];
          const transcriptText = result[0].transcript;
          const currentConfidence = result[0].confidence;
          
          setTranscript(transcriptText);
          setConfidence(currentConfidence);
          
          if (result.isFinal && transcriptText && confidence > 0.5) {
            onSpeechResult(transcriptText);
          }
        };
        
        recognition.onend = () => {
          recognitionRef.current = null;
          
          // Only restart if still should be listening and no manual stop
          if (isListening && !error) {
            setTimeout(() => {
              if (isListening) { // Double check before restarting
                handleStartListening();
              }
            }, 500);
          }
        };
        
        recognition.onerror = (event: any) => {
          console.error("Speech recognition error:", event.error);
          
          if (event.error === 'no-speech') {
            setError("No speech detected. Click to try again.");
            onListeningChange(false);
          } else if (event.error === 'aborted') {
            // Expected when we manually stop
            cleanupRecognition();
          } else {
            setError(`Speech recognition error: ${event.error}`);
            onListeningChange(false);
          }
          
          cleanupRecognition();
        };
        
        recognition.start();
      } catch (e) {
        console.error("Recognition initialization error:", e);
        setError("Could not start speech recognition");
        onListeningChange(false);
      }
    } else if (!isListening && recognitionRef.current) {
      cleanupRecognition();
    }
  }, [isListening, onSpeechResult, onListeningChange, selectedLanguage, confidence, error]);
  
  const handleStartListening = () => {
    setTranscript("");
    setError("");
    onListeningChange(true);
  };
  
  const handleStopListening = () => {
    cleanupRecognition();
    onListeningChange(false);
    setTranscript("");
    setError("");
  };
  
  const handleLanguageChange = (value: string) => {
    if (isListening) {
      cleanupRecognition();
      onListeningChange(false);
    }
    
    setSelectedLanguage(value);
    // TextToSpeech.setLanguage(value); // No setLanguage method in TTS
    TaskManager.setLanguage(value);
  };
  
  const toggleVoice = () => {
    const newState = !isVoiceEnabled;
    setIsVoiceEnabled(newState);
    TextToSpeech.toggleEnabled(newState);
    if (!newState) {
      TextToSpeech.stop();
    }
  };
  
  return (
    <Card className="overflow-hidden shadow-lg border-2 bg-white dark:bg-gray-800">
      <div className="p-4">
        <div className="flex justify-between items-center mb-2">
          <h3 className="text-lg font-bold text-black dark:text-white">Voice Recognition</h3>
          
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={toggleVoice}
              className="h-8"
            >
              {isVoiceEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            </Button>
            
            <div className="w-40">
              <Select value={selectedLanguage} onValueChange={handleLanguageChange}>
                <SelectTrigger className="h-8">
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
          </div>
        </div>
        
        {error && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded">
            <p className="text-black dark:text-white">{error}</p>
            <Button 
              variant="outline" 
              size="sm" 
              className="mt-2 w-full"
              onClick={handleStartListening}
            >
              Try Again
            </Button>
          </div>
        )}
        
        <div className={`p-4 rounded-lg min-h-[100px] ${isListening ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-500 animate-pulse' : 'bg-gray-100 dark:bg-gray-700'}`}>
          {transcript ? (
            <p className="text-sm text-black dark:text-white">{transcript}</p>
          ) : (
            <p className="text-sm text-black dark:text-white">
              {isListening ? "Listening..." : "Press the button to speak"}
            </p>
          )}
          
          {isListening && (
            <div className="flex justify-center mt-4 gap-2">
              {[...Array(5)].map((_, i) => (
                <div 
                  key={i} 
                  className="bg-blue-500 w-2 rounded-full voice-wave" 
                  style={{ 
                    animationDelay: `${i * 0.1}s`,
                    height: `${Math.random() * 24 + 8}px`
                  }}
                ></div>
              ))}
            </div>
          )}
        </div>
        
        <div className="mt-4">
          <Button
            onClick={isListening ? handleStopListening : handleStartListening}
            className={`w-full ${isListening ? 'bg-red-500 hover:bg-red-600' : 'bg-blue-500 hover:bg-blue-600'} gap-2`}
            size="sm"
          >
            {isListening ? <MicOff size={16} /> : <Mic size={16} />}
            {isListening ? (selectedLanguage.startsWith('fr') ? "Arrêter l'écoute" : "Stop Listening") : 
                          (selectedLanguage.startsWith('fr') ? "Activer les commandes vocales" : "Activate Voice Commands")}
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default SpeechRecognition;
