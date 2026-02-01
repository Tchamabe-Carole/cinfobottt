import React, { useState, useEffect, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Avatar from "@/components/Avatar";
import FaceRecognition from "@/components/FaceRecognition";
import SpeechRecognition from "@/components/SpeechRecognition";
import TaskManager, { Task, Person } from "@/services/TaskManager";
import TextToSpeech from "@/services/TextToSpeech";
import EmergencyAlert from "@/components/EmergencyAlert";
import TemperatureDisplay from "@/components/TemperatureDisplay";
import AnnouncementDisplay from "@/components/AnnouncementDisplay";
import AdvertisementDisplay from "@/components/AdvertisementDisplay";
import ControlPanel from "@/components/ControlPanel";
import StatusHeader from "@/components/StatusHeader";
import SleepScreen from "@/components/SleepScreen";
import Logo from "@/components/Logo";
import Footer from "@/components/Footer";
import SystemLogs from "@/components/SystemLogs";
import { useProximityDetection } from '@/hooks/useProximityDetection';
import { useTranslation } from '@/components/TranslationContext';
import { Clock, Download, User, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import FaceManagement from '@/components/FaceManagement';

// Constants - Updated per requirements
const ANNOUNCEMENT_ROTATION_TIME = 15000; // 15 seconds per advertisement
const SCREEN_SLEEP_TIMEOUT = 30 * 1000; // 30 seconds in milliseconds
const SCREEN_OFF_TIMEOUT = 2 * 60 * 1000; // 2 minutes for screen to turn off completely
const ADMIN_EMAIL = "cmartine04@gmail.com";
const EMERGENCY_PHONE = "+237653922517"; // Emergency phone number as requested


const Index = () => {
  const { t, language, setLanguage } = useTranslation();
  const [avatarState, setAvatarState] = useState<'idle' | 'listening' | 'talking' | 'processing'>('idle');
  // Initial welcome message for guidance tab
  const initialWelcome = "Welcome to ICT University, how can I help you today?";
  const [message, setMessage] = useState<string>(initialWelcome);
  const [isListening, setIsListening] = useState(false);
  const [currentTask, setCurrentTask] = useState<Task>('idle');
  const [faceRecognitionActive, setFaceRecognitionActive] = useState(false);
  const [personName, setPersonName] = useState<string | null>(null);
  const [personType, setPersonType] = useState<'employee' | 'visitor' | null>(null);
  const [showNameInput, setShowNameInput] = useState(false);
  const [pendingFaceImage, setPendingFaceImage] = useState<string | null>(null);
  const [logs, setLogs] = useState<Array<{type: string, text: string, timestamp: string}>>(() => {
    const stored = localStorage.getItem('system_logs');
    if (stored) return JSON.parse(stored);
    return [
      { type: 'system', text: 'CinfoBot system initialized', timestamp: new Date().toLocaleTimeString() },
      { type: 'system', text: 'Voice recognition ready', timestamp: new Date().toLocaleTimeString() },
      { type: 'system', text: 'Face recognition ready', timestamp: new Date().toLocaleTimeString() }
    ];
  });
  const [activeTab, setActiveTab] = useState("voice");
  const [showEmergencyAlert, setShowEmergencyAlert] = useState(false);
  const [screenSleepMode, setScreenSleepMode] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>(new Date().toLocaleTimeString());
  const [userJustArrived, setUserJustArrived] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("en-US");
  const [showAnnouncementScreen, setShowAnnouncementScreen] = useState(false);
  const [showAdvertisementScreen, setShowAdvertisementScreen] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [showFaceManagement, setShowFaceManagement] = useState(false);
  
  const tabsRef = useRef<HTMLDivElement>(null);
  
  // Track if the user has interacted (for TTS/STT privacy)
  const [hasUserInteracted, setHasUserInteracted] = useState(false);

  // Use the proximity detection hook (always returns { isNearby, distance })
  // Defensive: always expect object, fallback if not
  const proximityRaw = useProximityDetection() ?? { isNearby: false, distance: 819 };
  const proximity = typeof proximityRaw === 'object' && 'isNearby' in proximityRaw && 'distance' in proximityRaw
    ? proximityRaw
    : { isNearby: false, distance: 819 };
  const isUserNearby = proximity.isNearby;
  const proximityDistance = proximity.distance;
  
  // Building name from TaskManager
  const buildingName = TaskManager.getBuildingName();
  
  // Track last interaction time
  const [lastInteraction, setLastInteraction] = useState(Date.now());

  // Update lastInteraction on user activity
  useEffect(() => {
    const updateInteraction = () => setLastInteraction(Date.now());
    window.addEventListener('mousemove', updateInteraction);
    window.addEventListener('keydown', updateInteraction);
    window.addEventListener('touchstart', updateInteraction);
    window.addEventListener('click', updateInteraction);
    return () => {
      window.removeEventListener('mousemove', updateInteraction);
      window.removeEventListener('keydown', updateInteraction);
      window.removeEventListener('touchstart', updateInteraction);
      window.removeEventListener('click', updateInteraction);
    };
  }, []);

  // Update current time every second
  useEffect(() => {
    const timeInterval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString());
    }, 1000);
    
    return () => clearInterval(timeInterval);
  }, []);
  
  // Handle language change
  //useEffect(() => {
   // TaskManager.setLanguage(selectedLanguage);
   //
   //  setLanguage(selectedLanguage);
    // Update welcome m
    //essage when language changes
    //setMessage(t('welcome'));
   /// addLog('system', `Language changed to ${selectedLanguage}`);
  //}, [selectedLanguage, t, setLanguage]);
  
  // Update useEffect for proximity detection
  useEffect(() => {
    console.log(`Proximity state changed: isUserNearby=${isUserNearby}, screenSleepMode=${screenSleepMode}`);
    if (isUserNearby) {
      // User is nearby, wake up the screen
      if (screenSleepMode) {
        setScreenSleepMode(false);
        setShowAnnouncementScreen(false);
        setShowAdvertisementScreen(false);
        setUserJustArrived(true);
        // Always use the required welcome message
        const welcomeMsg = "Welcome to ICT University, how can I help you today?";
        setMessage(welcomeMsg);
        if (voiceEnabled) {
          speakMessage(welcomeMsg, true);
        }
        addLog('system', 'User proximity detected - system waking up');
        setTimeout(() => setUserJustArrived(false), 5000);
      }
    } else {
      // User not nearby, start sleep timer
      const sleepTimer = setTimeout(() => {
        if (!isUserNearby) { // Double check user is still not nearby
          setScreenSleepMode(true);
          setUserJustArrived(false);
          // Show advertisements or announcements after brief delay
          setTimeout(() => {
            const shouldShowAds = Math.random() > 0.5;
            setShowAnnouncementScreen(!shouldShowAds);
            setShowAdvertisementScreen(shouldShowAds);
            addLog('system', `Entering sleep mode with ${shouldShowAds ? 'advertisements' : 'announcements'}`);
          }, 500);
        }
      }, SCREEN_SLEEP_TIMEOUT);
      return () => clearTimeout(sleepTimer);
    }
  }, [isUserNearby, screenSleepMode, voiceEnabled, t, personName, language]);

  // Only wake up from sleep if proximity is detected
  useEffect(() => {
    if (isUserNearby && screenSleepMode) {
      setScreenSleepMode(false);
      setShowAnnouncementScreen(false);
      setShowAdvertisementScreen(false);
      setUserJustArrived(true);
      const welcomeMsg = "Welcome to ICT University, how can I help you today?";
      setMessage(welcomeMsg);
      if (voiceEnabled) {
        speakMessage(welcomeMsg, true);
      }
      addLog('system', 'User proximity detected - system waking up');
      setTimeout(() => setUserJustArrived(false), 5000);
    }
  }, [isUserNearby, screenSleepMode]);

  // Track last interaction time only when awake
  useEffect(() => {
    if (!screenSleepMode) {
      const updateInteraction = () => setLastInteraction(Date.now());
      window.addEventListener('mousemove', updateInteraction);
      window.addEventListener('keydown', updateInteraction);
      window.addEventListener('touchstart', updateInteraction);
      window.addEventListener('click', updateInteraction);
      return () => {
        window.removeEventListener('mousemove', updateInteraction);
        window.removeEventListener('keydown', updateInteraction);
        window.removeEventListener('touchstart', updateInteraction);
        window.removeEventListener('click', updateInteraction);
      };
    }
  }, [screenSleepMode]);

  // Auto-sleep after 15 seconds of no interaction (when awake)
  useEffect(() => {
    if (!screenSleepMode) {
      const autoSleepTimer = setTimeout(() => {
        if (Date.now() - lastInteraction > 15000) {
          setScreenSleepMode(true);
          setShowAnnouncementScreen(false);
          setShowAdvertisementScreen(false);
          setUserJustArrived(false);
          setTimeout(() => {
            const shouldShowAds = Math.random() > 0.5;
            setShowAnnouncementScreen(!shouldShowAds);
            setShowAdvertisementScreen(shouldShowAds);
            addLog('system', `Entering sleep mode with ${shouldShowAds ? 'advertisements' : 'announcements'}`);
          }, 5000);
        }
      }, 15000);
      return () => clearTimeout(autoSleepTimer);
    }
  }, [screenSleepMode, lastInteraction]);

  // Helper function to get greeting based on time of day
  const getTimeBasedGreeting = (): string => {
    const hour = new Date().getHours();
    
    if (hour < 12) {
      return language === 'en-US' ? "Good morning! " : "Bonjour! ";
    } else if (hour < 18) {
      return language === 'en-US' ? "Good afternoon! " : "Bon après-midi! ";
    } else {
      return language === 'en-US' ? "Good evening! " : "Bonsoir! ";
    }
  };
  
  // Handle text-to-speech - speak only when necessary, and only when explicitly called
  const speakMessage = async (text: string, forceBackend: boolean = false) => {
    // Skip speech if voice is disabled or in sleep mode
    if (!voiceEnabled || screenSleepMode) return;
    if (!text.trim()) return;
    setAvatarState('talking');
    try {
      if (forceBackend) {
        await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text })
        });
      } else {
        await TextToSpeech.speak(text);
      }
    } catch (error) {
      console.error("TTS error:", error);
    } finally {
      setAvatarState('idle');
    }
  };

  // Instantly stop TTS when voice is muted
  useEffect(() => {
    if (!voiceEnabled) {
      TextToSpeech.stop();
    }
  }, [voiceEnabled]);

  // Remove automatic speaking of every message change to avoid echo/loop

  // Toggle voice output
  const toggleVoice = () => {
    const newState = !voiceEnabled;
    setVoiceEnabled(newState);
    TextToSpeech.toggleEnabled(newState);
    addLog('system', newState ? 'Voice output enabled' : 'Voice output disabled');
  };
  
  // Add log entry
  const addLog = (type: string, text: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prevLogs => {
      const newLogs = [
        { type, text, timestamp },
        ...prevLogs.slice(0, 99)
      ];
      localStorage.setItem('system_logs', JSON.stringify(newLogs));
      return newLogs;
    });
  };

  // Handle speech recognition result (attendance & directions logic, no echo, no fallback)
  const handleSpeechResult = (text: string) => {
    if (!text) return;
    addLog('user', text);
    setAvatarState('processing');

    // Lowercase and normalize input for matching
    const normalized = text.trim().toLowerCase();

    // Attendance trigger words
    const attendanceTriggers = [
      'attendance', 'sign in', 'sign for attendance', 'register attendance', 'mark attendance',
      'i want to sign in', 'i want to sign for attendance', 'i want to mark attendance',
      'take my attendance', 'register me for attendance', 'attandace', 'attendence'
    ];
    // Direction trigger words (map to location keys)
    const directionKeywords = [
      { key: 'cafeteria', triggers: ['canteen', 'cafeteria', 'food', 'where is the canteen', 'where is the cafeteria'] },
      { key: 'auditorium', triggers: ['auditorium', 'where is the auditorium'] },
      { key: 'office', triggers: ['office', 'where is the office'] },
      { key: 'reception', triggers: ['reception', 'where is the reception', 'front desk'] },
      { key: 'meeting room', triggers: ['meeting room', 'where is the meeting room', 'conference room'] },
      { key: 'restroom', triggers: ['restroom', 'toilet', 'bathroom', 'where is the restroom', 'where is the toilet'] },
      { key: 'exit', triggers: ['exit', 'where is the exit', 'way out'] },
      { key: 'classroom', triggers: ['classroom', 'where is the classroom'] },
      { key: 'library', triggers: ['library', 'where is the library'] },
      { key: 'laboratory', triggers: ['laboratory', 'lab', 'where is the laboratory', 'where is the lab'] },
    ];

    // Check for attendance intent
    if (attendanceTriggers.some(trigger => normalized.includes(trigger))) {
      setCurrentTask('attendance');
      setMessage('Look into the camera for facial recognition.');
      addLog('bot', 'Look into the camera for facial recognition.');
      setFaceRecognitionActive(true);
      handleTabChange('attendance');
      speakMessage('Look into the camera for facial recognition.');
      setAvatarState('idle');
      return;
    }

    // Check for direction intent
    for (const dir of directionKeywords) {
      if (dir.triggers.some(trigger => normalized.includes(trigger))) {
        setCurrentTask('guidance');
        handleTabChange('guidance');
        // Use DETAILED_DIRECTIONS for the response
        const directionText = DETAILED_DIRECTIONS[dir.key] ? DETAILED_DIRECTIONS[dir.key](personName || "") : `Sorry, I don't have directions for ${dir.key}.`;
        setMessage(directionText);
        addLog('bot', directionText);
        speakMessage(directionText);
        setAvatarState('idle');
        // DO NOT reset to welcome message after giving directions!
        return;
      }
    }

    // Check if this is a name response during face registration
    if (isNewUser && text.trim().length > 0) {
      const nameFromSpeech = text.trim()
        .replace(/^((my name is)|(i am)|(je m'appelle)|(je suis)|(c'est))\s+/i, '')
        .replace(/[^\w\s]/gi, '')
        .trim();
      if (nameFromSpeech) {
        setPersonName(nameFromSpeech);
        handleNewUserRegistration(nameFromSpeech);
        return;
      }
    }

    // Fallback: process with TaskManager (for other commands)
    setTimeout(() => {
      const { task, response } = TaskManager.processVoiceCommand(text);
      setCurrentTask(task);
      setMessage(response);
      addLog('bot', response);
      if (task === 'attendance') {
        setFaceRecognitionActive(true);
        handleTabChange('attendance');
      }
      if (task === 'guidance') {
        handleTabChange('guidance');
      }
      if (task === 'emergency') {
        setShowEmergencyAlert(true);
      }
      speakMessage(response);
      setAvatarState('idle');
    }, 1000);
  };

  // Handle emergency alert
  const sendEmergencyAlert = () => {
    setShowEmergencyAlert(true);
    addLog('system', 'Emergency alert triggered');
    
    // In a real implementation, you would send an alert to security personnel
    // For now, we'll just show the emergency UI
  };

  // Handle person detection from face recognition (attendance flow)
  const handlePersonDetected = async (name: string, userData: any = null, personType: 'employee' | 'visitor' = 'visitor') => {
    setPersonType(personType);
    // Always check if there are faces in the database
    let faces = [];
    try {
      const resp = await fetch('/api/face/database');
      faces = (await resp.json()).faces || [];
    } catch {}
    if (!faces.length) {
      // No faces in DB: train this face immediately
      setPendingFaceImage(userData?.image || null);
      setShowNameInput(true);
      setMessage('No faces registered yet. Please enter your name to register and mark attendance.');
      speakMessage('No faces registered yet. Please enter your name to register and mark attendance.');
      return;
    }
    if (name && name !== "Unknown") {
      // Recognized face: mark attendance
      await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      setPersonName(name);
      // --- Personalised greeting for returning visitors ---
      const greeting = getTimeBasedGreeting();
      const welcomeMsg = `${greeting}${name}, welcome back to ICT University! Your attendance has been taken. Redirecting you to directions. Where would you like to go?`;
      setMessage(welcomeMsg);
      speakMessage(welcomeMsg);
      addLog('system', `Attendance marked for: ${name}`);
      setTimeout(() => {
        handleTabChange('guidance');
        setMessage('Where would you like to go?');
      }, 2500);
    } else {
      // Unknown face: prompt for name
      setPendingFaceImage(userData?.image || null);
      setShowNameInput(true);
      setMessage("I don't recognize you. Please enter your name to register and mark attendance.");
      speakMessage("I don't recognize you. Please enter your name to register and mark attendance.");
    }
  };

  // Handle new user registration
  const handleNewUserRegistration = async (name: string) => {
    setIsNewUser(false);
    setShowNameInput(false);
    try {
      // Register the face with the backend
      await fetch('/api/face/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, image: pendingFaceImage })
      });
      await fetch('/api/attendance/mark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      setPersonName(name);
      const confirmMessage = `Thank you, ${name}. Your face has been registered and attendance marked. Redirecting you to directions. Where would you like to go?`;
      setMessage(confirmMessage);
      speakMessage(confirmMessage);
      addLog('system', `New user registered and attendance marked: ${name}`);
      setTimeout(() => {
        handleTabChange('guidance');
        setMessage('Where would you like to go?');
      }, 2500);
    } catch (e) {
      setMessage('Face registration failed. Please try again.');
      speakMessage('Face registration failed. Please try again.');
      addLog('error', 'Face registration failed');
    }
  };

  // Handle tab change
  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    addLog('system', `Tab changed to: ${tab}`);
    
    // If switching to attendance tab, activate face recognition
    if (tab === 'attendance') {
      setFaceRecognitionActive(true);
    } else {
      setFaceRecognitionActive(false);
    }
  };

  // Handle location selection in guidance tab (keep text on screen, no fallback)
  const handleLocationSelect = (location: string) => {
    // Use TaskManager's getLocationDirections for consistent logic
    const response = TaskManager.getLocationDirections(location, language);
    setMessage(response);
    addLog('system', `Directions provided for: ${location}`);
    speakMessage(response);
    // Do NOT reset to welcome message after giving directions
  };
  // Remove initial auto-speak to avoid double speaking

  // --- TTS: Make voice nice, swift, and soft spoken (if possible) ---
  // This depends on pico2wave backend. Ensure /api/speech/synthesize uses --wave="/tmp/out.wav" --lang=en-GB --pitch=40 --speed=140 or similar for softer, swifter voice.
  // If not possible in frontend, document for backend.

  // Handle attendance download
  const handleDownloadAttendance = (type: 'employees' | 'visitors') => {
    // In a real implementation, you would generate and download a CSV file
    // For now, we'll just log the action
    
    addLog('system', `Attendance download requested for: ${type}`);
    
    const message = language === 'en-US' ? 
      `Downloading ${type} attendance records...` : 
      `Téléchargement des registres de présence des ${type === 'employees' ? 'employés' : 'visiteurs'}...`;
    
    setMessage(message);
  };

  // Dummy initializeAudio function to avoid errors
  const initializeAudio = () => {
    // You can add audio context initialization here if needed
  };

  // Add this mapping for detailed directions
  const DETAILED_DIRECTIONS: Record<string, (name: string) => string> = {
    reception: (name) => `Hi${name ? ' ' + name : ''}! To reach the Reception, walk straight ahead from the entrance. The Reception desk will be on your right, just past the main lobby. If you need any help, the staff at the desk will be happy to assist you.`,
    cafeteria: (name) => `Hello${name ? ' ' + name : ''}! For the Cafeteria, go down the main hallway, take the first left, and follow the signs. You'll smell the delicious food before you see it! Enjoy your meal!`,
    "meeting room": (name) => `Hi${name ? ' ' + name : ''}! To get to the Meeting Room, head straight from the entrance, take the elevator to the second floor, and turn right. The Meeting Room is the third door on your left.`,
    restroom: (name) => `Hi${name ? ' ' + name : ''}! The Restrooms are located at the end of the main hallway on each floor. Just follow the signs with the restroom symbol.`,
    exit: (name) => `Hi${name ? ' ' + name : ''}! To exit, walk back towards the main entrance. The exit doors are clearly marked and located next to the Reception. Have a great day!`,
    office: (name) => `Hello${name ? ' ' + name : ''}! For the Office, go up the stairs to the first floor, turn left, and it's the second door on your right. If you need assistance, the office staff will be happy to help you!`,
    classroom: (name) => `Hi${name ? ' ' + name : ''}! Classrooms are on the first and second floors. Check the room number on your schedule and follow the signs in the hallway.`,
    library: (name) => `Hello${name ? ' ' + name : ''}! The Library is on the second floor. Take the elevator or stairs, turn right, and you'll see the Library entrance with large glass doors.`,
    laboratory: (name) => `Hi${name ? ' ' + name : ''}! The Laboratory is on the ground floor, past the Cafeteria. Look for the sign that says 'Lab' above the door.`,
    auditorium: (name) => `Hello${name ? ' ' + name : ''}! The Auditorium is at the end of the main corridor on the ground floor. Follow the signs, and you'll find the big double doors leading to the Auditorium.`,
  };

  const renderGuidanceContent = () => {
    const locations = language === 'en-US'
      ? ['Reception', 'Cafeteria', 'Meeting Room', 'Restroom', 'Exit', 'Office', 'Classroom', 'Library', 'Laboratory', 'Auditorium']
      : ['Réception', 'Cafétéria', 'Salle de Réunion', 'Toilettes', 'Sortie', 'Bureau', 'Salle de Classe', 'Bibliothèque', 'Laboratoire', 'Auditorium'];
    return (
      <div className="space-y-4 p-4">
        <h3 className="text-xl font-bold">{t('whereToGo')}</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
          {locations.map(location => (
            <Button
              key={location}
              variant="outline"
              className="h-16"
              onClick={async () => {
                initializeAudio();
                // Normalize location key for mapping
                const locKey = location.toLowerCase().replace(/ /g, "_").replace(/[^a-z_]/g, "");
                // Use English keys for mapping
                const englishKey = Object.keys(DETAILED_DIRECTIONS).find(k => k.replace(/_/g, " ") === location.toLowerCase()) || locKey;
                const directionText = DETAILED_DIRECTIONS[englishKey] ? DETAILED_DIRECTIONS[englishKey](personName || "") : `Sorry, I don't have directions for ${location}.`;
                setMessage(directionText);
                addLog('system', `Requested directions to ${location}`);
                if (voiceEnabled && hasUserInteracted) {
                  speakMessage(directionText);
                }
              }}
            >
              {location}
            </Button>
          ))}
        </div>
        <div className="mt-6">
          <h4 className="font-medium mb-2">{t('trySaying')}:</h4>
          <SpeechRecognition
            onSpeechResult={handleSpeechResult}
            isListening={isListening}
            onListeningChange={setIsListening}
            onTabChange={handleTabChange}
          />
        </div>
      </div>
    );
  };

  // If in sleep mode, show sleep screen, then after 10s show advertisements or announcements
  const [sleepAdTimerActive, setSleepAdTimerActive] = useState(false);
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (screenSleepMode && !showAnnouncementScreen && !showAdvertisementScreen) {
      setSleepAdTimerActive(true);
      timer = setTimeout(() => {
        const shouldShowAds = Math.random() > 0.5;
        setShowAnnouncementScreen(!shouldShowAds);
        setShowAdvertisementScreen(shouldShowAds);
        setSleepAdTimerActive(false);
      }, 10000); // 10 seconds
    } else {
      setSleepAdTimerActive(false);
    }
    return () => { if (timer) clearTimeout(timer); };
  }, [screenSleepMode, showAnnouncementScreen, showAdvertisementScreen]);

  if (screenSleepMode && !showAnnouncementScreen && !showAdvertisementScreen) {
    return (
      <SleepScreen currentTime={currentTime} />
    );
  }
  if (screenSleepMode && showAdvertisementScreen) {
    return <AdvertisementDisplay isActive={true} rotationInterval={10000} />;
  }
  if (screenSleepMode && showAnnouncementScreen) {
    return <AnnouncementDisplay isActive={true} rotationInterval={10000} />;
  }

  // Main UI
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Status Header with time and temperature */}
      <StatusHeader currentTime={currentTime} buildingName={buildingName} />
      
      {/* Main Content */}
      <div className="container mx-auto p-4">
        {/* Just arrived banner */}
        {userJustArrived && (
          <div className="bg-blue-500 text-white p-4 rounded-lg mb-6 animate-fade-in">
            <p className="text-center text-lg font-medium">
              Welcome to ICT University, how can I help you today?
            </p>
          </div>
        )}
        
        {/* Emergency Alert Modal */}
        {showEmergencyAlert && (
          <EmergencyAlert 
            onClose={() => setShowEmergencyAlert(false)}
            contactEmail={ADMIN_EMAIL}
            contactPhone={EMERGENCY_PHONE}
          />
        )}
        
        {/* Main Interface Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Avatar and Control Panel */}
          <div className="md:col-span-1">
            <Card className="p-6 flex flex-col items-center shadow-lg border-2 h-full bg-white dark:bg-gray-800 dark:border-gray-700">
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
                onLanguageChange={setSelectedLanguage}
                onVoiceToggle={toggleVoice}
                onListeningToggle={() => setIsListening(!isListening)}
                onEmergency={sendEmergencyAlert}
              />
            </Card>
          </div>
          
          {/* Tabs Content */}
          <div className="md:col-span-2" ref={tabsRef}>
            <Tabs 
              value={activeTab}
              className="w-full"
              onValueChange={handleTabChange}
            >
              <TabsList className="grid grid-cols-3 mb-4">
                <TabsTrigger value="voice" className="text-black">{t('voiceMode')}</TabsTrigger>
                <TabsTrigger value="attendance" className="text-black">{t('attendance')}</TabsTrigger>
                <TabsTrigger value="guidance" className="text-black">{t('directions')}</TabsTrigger>
              </TabsList>
              
              <Card className="border-2 shadow-lg bg-white dark:bg-gray-800">
                <TabsContent value="voice" className="p-4">
                  <div className="mb-4">
                    <h2 className="text-2xl font-bold mb-2">Voice Assistant</h2>
                    <p className="mb-2">Ask me about attendance, directions, or general information.</p>
                    <div className="mb-2">
                      <span className="font-semibold">Voice Recognition</span>
                      <span className="ml-2">Press the button to speak</span>
                    </div>
                    <div className="mb-2">
                      <span className="font-semibold">Language:</span>
                      <span className="ml-2">{selectedLanguage === 'en-US' ? 'English (US)' : 'Français'}</span>
                    </div>
                    <Button className="mb-2" onClick={() => setIsListening(true)}>
                      Activate Voice Commands
                    </Button>
                    <div className="mt-2">
                      <span className="font-semibold">Try saying:</span>
                      <ul className="list-disc list-inside ml-4">
                        <li>"I need to sign in for attendance"</li>
                        <li>"Where is the cafeteria?"</li>
                        <li>"What time is it?"</li>
                        <li>"How do I get to the library?"</li>
                      </ul>
                    </div>
                  </div>
                  <SpeechRecognition
                    isListening={isListening}
                    onSpeechResult={handleSpeechResult}
                    onListeningChange={setIsListening}
                  />
                </TabsContent>
                
                <TabsContent value="attendance" className="p-4">
                  <h2 className="text-2xl font-bold mb-2">Attendance System</h2>
                  <p className="mb-2">Please look at the camera so I can record your attendance.</p>
                  <FaceRecognition
                    active={faceRecognitionActive}
                    onPersonDetected={handlePersonDetected}
                  />
                  {showNameInput && (
                    <div className="mt-4 flex flex-col items-center">
                      <label htmlFor="name" className="mb-2 font-semibold">Your Name</label>
                      <input
                        id="name"
                        type="text"
                        className="border rounded px-3 py-2 mb-2"
                        placeholder="Enter your name here"
                        onKeyDown={e => {
                          if (e.key === 'Enter') handleNewUserRegistration((e.target as HTMLInputElement).value);
                        }}
                      />
                      <Button onClick={() => {
                        const input = document.getElementById('name') as HTMLInputElement;
                        if (input && input.value) handleNewUserRegistration(input.value);
                      }}>Confirm Attendance</Button>
                    </div>
                  )}
                  <div className="mt-4 flex justify-center gap-4">
                    <Button 
                      onClick={() => handleDownloadAttendance('employees')}
                      className="flex items-center gap-2"
                    >
                      <Users size={16} />
                      {t('downloadEmployeeAttendance')}
                    </Button>
                    <Button 
                      onClick={() => handleDownloadAttendance('visitors')}
                      className="flex items-center gap-2"
                    >
                      <User size={16} />
                      {t('downloadVisitorAttendance')}
                    </Button>
                  </div>
                </TabsContent>
                
                <TabsContent value="guidance" className="p-4">
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium">{t('whereToGo') || 'Where would you like to go?'}</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                      {['Reception', 'Cafeteria', 'Meeting Room', 'Restroom', 'Exit', 'Office', 'Classroom', 'Library', 'Laboratory', 'Auditorium'].map(location => (
                        <button
                          key={location}
                          className="h-16 rounded-lg border border-gray-300 bg-white text-black font-semibold shadow hover:bg-blue-50 transition-colors text-center flex items-center justify-center cursor-pointer"
                          onClick={() => handleLocationSelect(location)}
                        >
                          {location}
                        </button>
                      ))}
                    </div>
                    <div className="p-4 border rounded-lg bg-gray-50 dark:bg-gray-700">
                      <p>{message}</p>
                    </div>
                  </div>
                </TabsContent>
              </Card>
            </Tabs>
          </div>
        </div>
        
        {/* Face Management - Admin only */}
        {showFaceManagement && <FaceManagement />}
        
        {/* System Logs */}
        <SystemLogs logs={logs.map(l => ({
          ...l,
          type: ['error', 'system', 'user', 'bot'].includes(l.type) ? l.type as 'error' | 'system' | 'user' | 'bot' : 'system'
        }))} />
      </div>
    </div>
  );
};

export default Index;