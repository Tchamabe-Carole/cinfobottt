import React, { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Check, Camera, User } from 'lucide-react';
import { useTranslation } from './TranslationContext';
import TextToSpeech from '@/services/TextToSpeech';
import { toast } from '@/hooks/use-toast';

interface FaceRecognitionProps {
  active: boolean;
  onPersonDetected: (name: string) => void;
}

const fetchKnownFaces = async () => {
  const res = await fetch('http://localhost:5000/api/face/database');
  if (res.ok) {
    return (await res.json()).faces || [];
  }
  return [];
};

const registerNewFace = async (name: string, imageBlob: Blob) => {
  const formData = new FormData();
  formData.append('name', name);
  formData.append('image', imageBlob);
  const res = await fetch('http://localhost:5000/api/face/register', { method: 'POST', body: formData });
  return res.ok;
};

const markAttendance = async (name: string) => {
  const res = await fetch('http://localhost:5000/api/attendance/mark', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name })
  });
  return res.ok;
};

const FaceRecognition: React.FC<FaceRecognitionProps> = ({ active, onPersonDetected }) => {
  const { t, language } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  const [error, setError] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [cameraPermissionGranted, setCameraPermissionGranted] = useState(false);
  const [faceDetected, setFaceDetected] = useState(false);
  const [isNewUser, setIsNewUser] = useState(false);
  const [faceTrained, setFaceTrained] = useState(false);
  const [knownFaces, setKnownFaces] = useState<string[]>([]);
  
  // Start camera when component becomes active
  useEffect(() => {
    if (active && !cameraActive && cameraPermissionGranted) {
      startCamera();
      
      // Welcome message when face recognition becomes active
      const welcomeMsg = language === 'en-US' 
        ? 'Face recognition activated. Please look at the camera.'
        : 'Reconnaissance faciale activée. Veuillez regarder la caméra.';
      speak(welcomeMsg, language);
    } else if (!active && cameraActive) {
      stopCamera();
    }
    
    return () => {
      if (cameraActive) {
        stopCamera();
      }
    };
  }, [active, cameraPermissionGranted, language]);

  // Request camera permission on mount if active
  useEffect(() => {
    if (active) {
      requestCameraPermission();
    }
  }, [active]);
  
  // Reset states when language changes
  useEffect(() => {
    // Keep camera state but reset user interaction states
    setNameInput('');
    setIsNewUser(false);
  }, [language]);
  
  useEffect(() => {
    fetchKnownFaces().then(setKnownFaces);
  }, []);

  const requestCameraPermission = async () => {
    try {
      await navigator.mediaDevices.getUserMedia({ video: true });
      setCameraPermissionGranted(true);
      setError('');
    } catch (err) {
      console.error('Error checking camera permission:', err);
      setError('Camera permission is required for attendance. Please allow camera access.');
      setCameraPermissionGranted(false);
    }
  };
  
  const startCamera = async () => {
    try {
      const constraints = { 
        video: { 
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 30 }
        },
        audio: false
      };
      
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(e => console.error("Error playing video:", e));
        };
      }
      
      setCameraActive(true);
      setError('');
      
      // Start face detection after camera initializes
      setTimeout(() => {
        performFaceRecognition();
      }, 2000);
      
    } catch (err) {
      console.error('Error accessing camera:', err);
      const errorMsg = language === 'en-US' 
        ? 'Could not access camera. Please check permissions.' 
        : 'Impossible d\'accéder à la caméra. Veuillez vérifier les permissions.';
      setError(errorMsg);
      speak(errorMsg, language);
    }
  };
  
  const performFaceRecognition = async () => {
    setFaceDetected(true);
    setRecognizing(true);
    
    try {
      // Call the backend API to perform face recognition
      const response = await fetch('http://localhost:5000/api/face/recognize', {
        method: 'POST'
      });
      
      if (!response.ok) {
        throw new Error('Face recognition failed');
      }
      
      const result = await response.json();
      
      if (result.faces_found > 0 && result.persons && result.persons.length > 0) {
        const person = result.persons[0];
        
        if (person.name !== 'Unknown' && person.confidence > 0.6) {
          // Known face detected
          setIsNewUser(false);
          captureKnownFace(person.name);
          
          // Provide audio feedback
          const greeting = language === 'en-US' 
            ? `Welcome back, ${person.name}!`
            : `Bon retour, ${person.name}!`;
          speak(greeting, language);
        } else {
          // Unknown face detected
          setIsNewUser(true);
          
          // Provide audio feedback
          const greeting = language === 'en-US'
            ? 'Welcome! Please enter your name to register.'
            : 'Bienvenue! Veuillez entrer votre nom pour vous inscrire.';
          speak(greeting, language);
        }
      } else {
        // No face detected
        setError(language === 'en-US' ? 'No face detected. Please try again.' : 'Aucun visage détecté. Veuillez réessayer.');
        setFaceDetected(false);
      }
    } catch (err) {
      console.error('Face recognition error:', err);
      setError(language === 'en-US' ? 'Face recognition failed. Please try again.' : 'La reconnaissance faciale a échoué. Veuillez réessayer.');
      setFaceDetected(false);
    } finally {
      setRecognizing(false);
    }
  };
  
  // Replace simulation with real face recognition
  const simulateFaceDetection = () => {
    performFaceRecognition();
  };
  
  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };
  
  const retryCamera = () => {
    stopCamera();
    requestCameraPermission();
  };
  
  const captureKnownFace = async (name: string) => {
    if (!name) return;
    setRecognizing(true);
    // Mark attendance in backend
    const attendanceOk = await markAttendance(name);
    setRecognizing(false);
    if (attendanceOk) {
      // Display personalized greeting
      const greeting = language === 'en-US' 
        ? `Welcome back, ${name}! Your attendance has been recorded.`
        : `Bon retour, ${name}! Votre présence a été enregistrée.`;
        
      toast({
        title: greeting,
        description: language === 'en-US' ? "Thank you for checking in" : "Merci de vous être enregistré"
      });
      
      // Speak the greeting
      speak(greeting, language);
      
      // Call the parent component's callback
      onPersonDetected(name);
      
      // Reset states
      setNameInput('');
      setFaceDetected(false);
      setIsNewUser(false);
    } else {
      const errorMsg = language === 'en-US' ? 'Attendance failed. Please try again.' : 'L\'enregistrement a échoué. Veuillez réessayer.';
      setError(errorMsg);
      speak(errorMsg, language);
    }
  };

  const handleNewUser = async () => {
    if (!nameInput.trim()) return;
    setRecognizing(true);
    setFaceTrained(false);
    
    // Provide audio feedback
    const processingMsg = language === 'en-US' 
      ? 'Processing your registration. Please look at the camera.'
      : 'Traitement de votre inscription. Veuillez regarder la caméra.';
    speak(processingMsg, language);
    
    // Capture image from video
    let imageBlob: Blob | null = null;
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        imageBlob = await new Promise(resolve => canvas.toBlob(resolve as any, 'image/jpeg'));
      }
    }
    
    if (!imageBlob) {
      const errorMsg = language === 'en-US' ? 'Could not capture image.' : 'Impossible de capturer l\'image.';
      setError(errorMsg);
      speak(errorMsg, language);
      setRecognizing(false);
      return;
    }
    
    // Register new face in backend
    const regOk = await registerNewFace(nameInput.trim(), imageBlob);
    setRecognizing(false);
    setFaceTrained(regOk);
    
    if (regOk) {
      // Mark attendance for new user
      await markAttendance(nameInput.trim());
      
      // Display welcome message
      const welcomeMsg = language === 'en-US'
        ? `Welcome, ${nameInput}! Your face has been registered.`
        : `Bienvenue, ${nameInput}! Votre visage a été enregistré.`;
        
      toast({
        title: welcomeMsg,
        description: language === 'en-US' ? "You've been added to our system" : "Vous avez été ajouté à notre système"
      });
      
      // Speak welcome message
      speak(welcomeMsg, language);
      
      // Update known faces list
      fetchKnownFaces().then(setKnownFaces);
      
      // Delay a bit before completing the attendance process
      setTimeout(() => {
        onPersonDetected(nameInput.trim());
        
        // Reset states
        setNameInput('');
        setFaceDetected(false);
        setIsNewUser(false);
        setFaceTrained(false);
      }, 1000);
    } else {
      const errorMsg = language === 'en-US' 
        ? 'Face registration failed. Please try again.' 
        : 'L\'enregistrement du visage a échoué. Veuillez réessayer.';
      setError(errorMsg);
      speak(errorMsg, language);
    }
  };
  
  // For speech output, use TextToSpeech service
  const speak = (text: string, lang: string = 'en-US') => {
    // Use our TextToSpeech service (language selection handled elsewhere)
    TextToSpeech.speak(text, lang);
  };
  
  return (
    <Card className="overflow-hidden shadow-lg border-2 bg-white dark:bg-gray-800">
      <div className="p-4">
        <div className="flex flex-col">
          {error && (
            <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 rounded">
              {error}
              {!cameraPermissionGranted && (
                <Button onClick={retryCamera} variant="outline" size="sm" className="mt-2 w-full">
                  {language === 'en-US' ? 'Retry Camera Access' : 'Réessayer l\'accès à la caméra'}
                </Button>
              )}
            </div>
          )}
          
          <div className="relative mb-4">
            <video
              ref={videoRef}
              className={`w-full h-[250px] bg-black rounded-lg object-cover ${!cameraActive && 'hidden'}`}
              autoPlay
              playsInline
              muted
            />
            
            {!cameraActive && (
              <div className="w-full h-[250px] bg-gray-900 rounded-lg flex items-center justify-center">
                <div className="text-white text-center">
                  <p className="mb-2">{language === 'en-US' ? 'Camera inactive' : 'Caméra inactive'}</p>
                  {!cameraPermissionGranted && (
                    <Button onClick={requestCameraPermission} size="sm">
                      <Camera size={16} className="mr-2" />
                      {language === 'en-US' ? 'Enable Camera' : 'Activer la caméra'}
                    </Button>
                  )}
                </div>
              </div>
            )}
            
            {/* Face detection overlay */}
            {cameraActive && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className={`border-2 border-dashed rounded-xl w-40 h-48 ${faceDetected ? 'border-green-400 animate-pulse' : recognizing ? 'border-green-400 animate-pulse' : 'border-white/40'}`}>
                  {recognizing && (
                    <div className="absolute inset-0 bg-green-500/10 rounded-xl flex items-center justify-center">
                      <p className="text-white text-xs font-medium">{t('processing')}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
          
          {isNewUser ? (
            <div className="mb-4">
              <p className="text-center mb-2 text-sm dark:text-gray-200">{t('whatIsYourName')}</p>
              <div className="mb-4">
                <input 
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white"
                  placeholder={t('enterYourName')}
                  autoFocus
                />
              </div>
              
              <Button
                onClick={handleNewUser}
                disabled={!nameInput.trim() || recognizing}
                className="w-full gap-2"
              >
                {recognizing ? (
                  faceTrained ? t('processing') : language === 'en-US' ? 'Training face...' : 'Entraînement du visage...'
                ) : (
                  <>
                    <User size={16} />
                    {t('confirmName')}
                  </>
                )}
              </Button>
            </div>
          ) : (
            <>
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1 dark:text-gray-200">
                  {t('yourName')}
                </label>
                <input 
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full p-2 border border-gray-300 dark:border-gray-600 rounded-md dark:bg-gray-700 dark:text-white"
                  placeholder={t('enterYourName')}
                />
              </div>
              
              <Button
                onClick={() => captureKnownFace(nameInput)}
                disabled={!cameraActive || recognizing || (!nameInput.trim() && !faceDetected)}
                className="w-full gap-2"
              >
                {recognizing ? (
                  t('processing')
                ) : (
                  <>
                    <Check size={16} />
                    {t('confirmAttendance')}
                  </>
                )}
              </Button>
            </>
          )}
          
          <p className="text-xs text-center mt-2 text-muted-foreground dark:text-gray-400">
            {t('lookDirectlyAtCamera')}
          </p>
        </div>
      </div>
    </Card>
  );
};

export default FaceRecognition;
