
/// <reference types="vite/client" />

// Define global types for browser speech recognition
interface Window {
  SpeechRecognition?: typeof SpeechRecognition;
  webkitSpeechRecognition?: typeof SpeechRecognition;
}

// Define global variable for speech recognition
declare var webkitSpeechRecognition: any;
declare var SpeechRecognition: any;
