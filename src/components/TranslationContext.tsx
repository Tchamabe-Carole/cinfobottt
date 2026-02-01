
import React, { createContext, useContext, useState } from 'react';

// Define all translation keys that will be used in the app
export type TranslationKeys = 
  'welcome' | 'howCanIHelpYou' | 'lookAtCamera' | 'whereToGo' | 'employeeAttendanceRecorded' | 
  'visitorAttendanceRecorded' | 'trySaying' | 'confirmAttendance' | 'yourName' | 'enterYourName' | 
  'processing' | 'confirmName' | 'lookDirectlyAtCamera' | 'whatIsYourName' | 'voiceMode' | 
  'attendance' | 'directions' | 'voiceAssistant' | 'attendanceSystem' | 'downloadEmployeeAttendance' |
  'downloadVisitorAttendance' | 'systemLog' | 'noActivity' | 'approachToActivate' | 'announcements' |
  'advertisements' | 'selectLanguage' | 'voiceOutput' | 'stopListening' | 'activateVoiceAssistant' |
  'emergencyAssistance' | 'roomTemperature' | 'externalTemperature' | 'humidity' | 'lastUpdated';

// Define translations for each supported language
const translations: Record<string, Record<TranslationKeys, string>> = {
  'en-US': {
    welcome: '',
    howCanIHelpYou: 'How can I help you today?',
    lookAtCamera: 'Please look at the camera for face recognition.',
    whereToGo: 'Where would you like to go?',
    employeeAttendanceRecorded: 'Hello {{name}}! Your attendance has been recorded.',
    visitorAttendanceRecorded: 'Welcome {{name}}! Your visit has been recorded.',
    trySaying: 'Try saying',
    confirmAttendance: 'Confirm Attendance',
    yourName: 'Your Name',
    enterYourName: 'Enter your name',
    processing: 'Processing...',
    confirmName: 'Confirm Name',
    lookDirectlyAtCamera: 'Please look directly at the camera for best results',
    whatIsYourName: 'What is your name?',
    voiceMode: 'Voice Mode',
    attendance: 'Attendance',
    directions: 'Directions',
    voiceAssistant: 'Voice Assistant',
    attendanceSystem: 'Attendance System',
    downloadEmployeeAttendance: 'Download Employee Data',
    downloadVisitorAttendance: 'Download Visitor Data',
    systemLog: 'System Log',
    noActivity: 'No activity recorded yet',
    approachToActivate: 'Approach to activate',
    announcements: 'Announcements',
    advertisements: 'Advertisements',
    selectLanguage: 'Select Language',
    voiceOutput: 'Voice Output',
    stopListening: 'Stop Listening',
    activateVoiceAssistant: 'Activate Voice Assistant',
    emergencyAssistance: 'Emergency Assistance',
    roomTemperature: 'Room Temperature',
    externalTemperature: 'External Temperature',
    humidity: 'Humidity',
    lastUpdated: 'Last Updated'
  },
  'fr-FR': {
    welcome: 'Bienvenue à CinfoBot! Comment puis-je vous aider aujourd\'hui?',
    howCanIHelpYou: 'Comment puis-je vous aider aujourd\'hui?',
    lookAtCamera: 'Veuillez regarder la caméra pour la reconnaissance faciale.',
    whereToGo: 'Où voulez-vous aller?',
    employeeAttendanceRecorded: 'Bonjour {{name}}! Votre présence a été enregistrée.',
    visitorAttendanceRecorded: 'Bienvenue {{name}}! Votre visite a été enregistrée.',
    trySaying: 'Essayez de dire',
    confirmAttendance: 'Confirmer la Présence',
    yourName: 'Votre Nom',
    enterYourName: 'Entrez votre nom',
    processing: 'Traitement...',
    confirmName: 'Confirmer le Nom',
    lookDirectlyAtCamera: 'Veuillez regarder directement la caméra pour de meilleurs résultats',
    whatIsYourName: 'Quel est votre nom?',
    voiceMode: 'Mode Vocal',
    attendance: 'Présence',
    directions: 'Directions',
    voiceAssistant: 'Assistant Vocal',
    attendanceSystem: 'Système de Présence',
    downloadEmployeeAttendance: 'Télécharger Données Employés',
    downloadVisitorAttendance: 'Télécharger Données Visiteurs',
    systemLog: 'Journal du Système',
    noActivity: 'Aucune activité enregistrée pour le moment',
    approachToActivate: 'Approchez pour activer',
    announcements: 'Annonces',
    advertisements: 'Publicités',
    selectLanguage: 'Sélectionner la Langue',
    voiceOutput: 'Sortie Vocale',
    stopListening: 'Arrêter l\'Écoute',
    activateVoiceAssistant: 'Activer l\'Assistant Vocal',
    emergencyAssistance: 'Assistance d\'Urgence',
    roomTemperature: 'Température Ambiante',
    externalTemperature: 'Température Externe',
    humidity: 'Humidité',
    lastUpdated: 'Dernière Mise à Jour'
  }
};

interface TranslationContextType {
  t: (key: TranslationKeys, params?: Record<string, string>) => string;
  language: string;
  setLanguage: (language: string) => void;
}

const TranslationContext = createContext<TranslationContextType>({
  t: () => '',
  language: 'en-US',
  setLanguage: () => {}
});

export const TranslationProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [language, setLanguage] = useState<string>('en-US');

  const t = (key: TranslationKeys, params?: Record<string, string>) => {
    let text = translations[language]?.[key] || translations['en-US'][key] || key;
    
    if (params) {
      Object.keys(params).forEach(param => {
        text = text.replace(`{{${param}}}`, params[param]);
      });
    }
    
    return text;
  };

  return (
    <TranslationContext.Provider value={{ t, language, setLanguage }}>
      {children}
    </TranslationContext.Provider>
  );
};

export const useTranslation = () => useContext(TranslationContext);
