import React, { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Camera, User, Users, Check, X, Plus, Eye } from 'lucide-react';
import { useTranslation } from './TranslationContext';
import { toast } from '@/hooks/use-toast';

interface FaceData {
  id: string;
  name: string;
  face_id: string;
  created_at: string;
  visit_count: number;
}

const FaceManagement: React.FC = () => {
  const { t, language } = useTranslation();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [currentMode, setCurrentMode] = useState<'view' | 'add' | 'recognize'>('view');
  const [nameInput, setNameInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [faces, setFaces] = useState<FaceData[]>([]);
  const [recognitionResult, setRecognitionResult] = useState<any>(null);

  useEffect(() => {
    loadFaces();
  }, []);

  // Load faces from the main backend DB (used by admin dashboard)
  const loadFaces = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/face/database');
      if (response.ok) {
        const data = await response.json();
        setFaces(data.faces || []);
      }
    } catch (error) {
      console.error('Error loading faces:', error);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 }
        } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setCameraActive(true);
      }
    } catch (error) {
      console.error('Error starting camera:', error);
      toast({
        title: language === 'en-US' ? 'Camera Error' : 'Erreur Caméra',
        description: language === 'en-US' ? 'Could not access camera' : 'Impossible d\'accéder à la caméra',
        variant: 'destructive'
      });
    }
  };

  const stopCamera = () => {
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
      setCameraActive(false);
    }
  };

  // Helper to capture a frame from the video and return base64
  const getBase64FromVideo = () => {
    if (!videoRef.current) return null;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL('image/jpeg').replace(/^data:image\/jpeg;base64,/, '');
  };

  const addNewFace = async () => {
    if (!nameInput.trim()) {
      toast({
        title: language === 'en-US' ? 'Name Required' : 'Nom Requis',
        description: language === 'en-US' ? 'Please enter a name' : 'Veuillez entrer un nom',
        variant: 'destructive'
      });
      return;
    }

    const imageBase64 = getBase64FromVideo();
    if (!imageBase64) {
      toast({
        title: language === 'en-US' ? 'Camera Error' : 'Erreur Caméra',
        description: language === 'en-US' ? 'Could not capture image from camera' : 'Impossible de capturer l\'image de la caméra',
        variant: 'destructive'
      });
      return;
    }

    setIsProcessing(true);
    try {
      const response = await fetch('http://localhost:5000/api/face/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nameInput.trim(),
          person_type: 'visitor',
          image: imageBase64
        })
      });

      const result = await response.json();

      if (response.ok && result.success) {
        toast({
          title: language === 'en-US' ? 'Face Added Successfully' : 'Visage Ajouté avec Succès',
          description: language === 'en-US' 
            ? `${nameInput} has been added to the database`
            : `${nameInput} a été ajouté à la base de données`
        });
        setNameInput('');
        setCurrentMode('view');
        loadFaces(); // Reload the faces list
      } else {
        throw new Error(result.error || 'Failed to add face');
      }
    } catch (error) {
      console.error('Error adding face:', error);
      toast({
        title: language === 'en-US' ? 'Error' : 'Erreur',
        description: language === 'en-US' 
          ? 'Failed to add face to database'
          : 'Échec de l\'ajout du visage à la base de données',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Recognize face and mark attendance in one step (uniform flow)
  const recognizeFace = async () => {
    setIsProcessing(true);
    setRecognitionResult(null);

    try {
      const imageBase64 = getBase64FromVideo();
      if (!imageBase64) {
        toast({
          title: language === 'en-US' ? 'Camera Error' : 'Erreur Caméra',
          description: language === 'en-US' ? 'Could not capture image from camera' : 'Impossible de capturer l\'image de la caméra',
          variant: 'destructive'
        });
        setIsProcessing(false);
        return;
      }
      const response = await fetch('http://localhost:5000/api/face/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageBase64 })
      });

      const result = await response.json();

      if (response.ok) {
        setRecognitionResult(result);
        if (result.faces_found > 0) {
          const person = result.persons[0];
          if (person.name !== 'Unknown' && person.confidence > 0.6) {
            toast({
              title: language === 'en-US' ? 'Face Recognized' : 'Visage Reconnu',
              description: language === 'en-US' 
                ? `Welcome ${person.name}! Attendance recorded.`
                : `Bienvenue ${person.name}! Présence enregistrée.`
            });
            // Attendance is marked automatically in backend
            loadFaces(); // Refresh list in case visit count changes
          } else {
            toast({
              title: language === 'en-US' ? 'Unknown Face' : 'Visage Inconnu',
              description: language === 'en-US' 
                ? 'This person is not in the database'
                : 'Cette personne n\'est pas dans la base de données'
            });
          }
        } else {
          toast({
            title: language === 'en-US' ? 'No Face Detected' : 'Aucun Visage Détecté',
            description: language === 'en-US' 
              ? 'Please position yourself in front of the camera'
              : 'Veuillez vous positionner devant la caméra'
          });
        }
      }
    } catch (error) {
      console.error('Error recognizing face:', error);
      toast({
        title: language === 'en-US' ? 'Recognition Error' : 'Erreur de Reconnaissance',
        description: language === 'en-US' 
          ? 'Failed to recognize face'
          : 'Échec de la reconnaissance faciale',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const deleteFace = async (faceId: string, name: string) => {
    try {
      const response = await fetch('/api/face/delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ face_id: faceId })
      });

      if (response.ok) {
        toast({
          title: language === 'en-US' ? 'Face Deleted' : 'Visage Supprimé',
          description: language === 'en-US' 
            ? `${name} removed from database`
            : `${name} retiré de la base de données`
        });
        loadFaces();
      }
    } catch (error) {
      console.error('Error deleting face:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Selection */}
      <Card className="p-4">
        <div className="flex gap-2 mb-4">
          <Button
            variant={currentMode === 'view' ? 'default' : 'outline'}
            onClick={() => {
              setCurrentMode('view');
              stopCamera();
            }}
          >
            <Users size={16} className="mr-2" />
            {language === 'en-US' ? 'View Faces' : 'Voir Visages'}
          </Button>
          <Button
            variant={currentMode === 'add' ? 'default' : 'outline'}
            onClick={() => {
              setCurrentMode('add');
              if (!cameraActive) startCamera();
            }}
          >
            <Plus size={16} className="mr-2" />
            {language === 'en-US' ? 'Add Face' : 'Ajouter Visage'}
          </Button>
          <Button
            variant={currentMode === 'recognize' ? 'default' : 'outline'}
            onClick={() => {
              setCurrentMode('recognize');
              if (!cameraActive) startCamera();
            }}
          >
            <Eye size={16} className="mr-2" />
            {language === 'en-US' ? 'Recognize' : 'Reconnaître'}
          </Button>
        </div>

        {/* Camera View */}
        {(currentMode === 'add' || currentMode === 'recognize') && (
          <div className="mb-4">
            <video
              ref={videoRef}
              className="w-full h-64 bg-black rounded-lg object-cover"
              autoPlay
              playsInline
              muted
            />
            
            {!cameraActive && (
              <div className="flex justify-center mt-2">
                <Button onClick={startCamera}>
                  <Camera size={16} className="mr-2" />
                  {language === 'en-US' ? 'Start Camera' : 'Démarrer Caméra'}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Add Face Mode */}
        {currentMode === 'add' && cameraActive && (
          <div className="space-y-4">
            <Input
              type="text"
              placeholder={language === 'en-US' ? 'Enter person\'s name' : 'Entrez le nom de la personne'}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
            <Button 
              onClick={addNewFace} 
              disabled={isProcessing || !nameInput.trim()}
              className="w-full"
            >
              {isProcessing ? (
                language === 'en-US' ? 'Adding Face...' : 'Ajout du Visage...'
              ) : (
                <>
                  <Check size={16} className="mr-2" />
                  {language === 'en-US' ? 'Add Face' : 'Ajouter Visage'}
                </>
              )}
            </Button>
          </div>
        )}

        {/* Recognize Mode */}
        {currentMode === 'recognize' && cameraActive && (
          <div className="space-y-4">
            <Button 
              onClick={recognizeFace} 
              disabled={isProcessing}
              className="w-full"
            >
              {isProcessing ? (
                language === 'en-US' ? 'Recognizing...' : 'Reconnaissance...'
              ) : (
                <>
                  <Eye size={16} className="mr-2" />
                  {language === 'en-US' ? 'Recognize Face' : 'Reconnaître Visage'}
                </>
              )}
            </Button>
            
            {recognitionResult && (
              <Card className="p-3 bg-blue-50 dark:bg-blue-900/20">
                <h4 className="font-medium mb-2">
                  {language === 'en-US' ? 'Recognition Result' : 'Résultat de Reconnaissance'}
                </h4>
                {recognitionResult.faces_found > 0 ? (
                  <div>
                    <p><strong>{language === 'en-US' ? 'Name' : 'Nom'}:</strong> {recognitionResult.persons[0].name}</p>
                    <p><strong>{language === 'en-US' ? 'Confidence' : 'Confiance'}:</strong> {(recognitionResult.persons[0].confidence * 100).toFixed(1)}%</p>
                  </div>
                ) : (
                  <p>{language === 'en-US' ? 'No face detected' : 'Aucun visage détecté'}</p>
                )}
              </Card>
            )}
          </div>
        )}
      </Card>

      {/* Faces List */}
      {currentMode === 'view' && (
        <Card className="p-4">
          <h3 className="text-lg font-semibold mb-4">
            {language === 'en-US' ? 'Registered Faces' : 'Visages Enregistrés'} ({faces.length})
          </h3>
          
          {faces.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <User size={48} className="mx-auto mb-4 opacity-50" />
              <p>{language === 'en-US' ? 'No faces in database' : 'Aucun visage dans la base de données'}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {faces.map((face) => (
                <div key={face.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <h4 className="font-medium">{face.name}</h4>
                    <p className="text-sm text-muted-foreground">
                      {language === 'en-US' ? 'Visits' : 'Visites'}: {face.visit_count} | 
                      {language === 'en-US' ? 'Added' : 'Ajouté'}: {new Date(face.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="secondary">
                      ID: {face.face_id.slice(-6)}
                    </Badge>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => deleteFace(face.face_id, face.name)}
                    >
                      <X size={14} />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default FaceManagement;
