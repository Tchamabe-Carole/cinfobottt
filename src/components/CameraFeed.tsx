import React, { useState, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Camera, CameraOff, Users } from 'lucide-react';

interface CameraFeedProps {
  onPersonRecognized?: (name: string) => void;
  showControls?: boolean;
}

const CameraFeed: React.FC<CameraFeedProps> = ({
  onPersonRecognized,
  showControls = true,
}) => {
  const [cameraActive, setCameraActive] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [recognizing, setRecognizing] = useState(false);
  const [registerName, setRegisterName] = useState('');
  const [registerType, setRegisterType] = useState('visitor');
  const [registerResult, setRegisterResult] = useState<string | null>(null);
  const [recognizeResult, setRecognizeResult] = useState<string | null>(null);
  const [frameData, setFrameData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Start/stop webcam
  const toggleCamera = async () => {
    if (!cameraActive) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        streamRef.current = stream;
        setCameraActive(true);
      } catch (err) {
        setError('Could not access camera');
      }
    } else {
      if (videoRef.current) videoRef.current.srcObject = null;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      setCameraActive(false);
      setFrameData(null);
      setRegisterResult(null);
      setRecognizeResult(null);
      setError(null);
    }
  };

  // Capture frame as base64
  const getBase64FromVideo = () => {
    if (!videoRef.current) return null;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL('image/jpeg').replace(/^data:image\/jpeg;base64,/, '');
  };

  // Register face
  const handleRegister = async () => {
    setRegistering(true);
    setRegisterResult(null);
    setError(null);
    const imageBase64 = getBase64FromVideo();
    if (!imageBase64 || !registerName) {
      setRegisterResult('Please enter a name and ensure camera is active.');
      setRegistering(false);
      return;
    }
    try {
      const response = await fetch('http://localhost:5000/api/face/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: registerName,
          person_type: registerType,
          image: imageBase64,
        }),
      });
      const data = await response.json();
      if (data.success) {
        setRegisterResult('Registration successful!');
      } else {
        setRegisterResult('Registration failed. Make sure a face is visible.');
      }
    } catch (err) {
      setRegisterResult('Registration error.');
    }
    setRegistering(false);
  };

  // Recognize face
  const handleRecognize = async () => {
    setRecognizing(true);
    setRecognizeResult(null);
    setError(null);
    const imageBase64 = getBase64FromVideo();
    if (!imageBase64) {
      setRecognizeResult('Ensure camera is active.');
      setRecognizing(false);
      return;
    }
    try {
      const response = await fetch('http://localhost:5000/api/face/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: imageBase64 }),
      });
      const data = await response.json();
      if (Array.isArray(data) && data.length > 0 && data[0].name !== 'Unknown') {
        setRecognizeResult(`Recognized: ${data[0].name}`);
        if (onPersonRecognized) onPersonRecognized(data[0].name);
      } else {
        setRecognizeResult('Face not recognized.');
      }
    } catch (err) {
      setRecognizeResult('Recognition error.');
    }
    setRecognizing(false);
  };

  return (
    <Card className="overflow-hidden">
      <div className="p-4">
        {showControls && (
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">Camera Feed</h3>
            <Button
              onClick={toggleCamera}
              variant={cameraActive ? 'destructive' : 'default'}
              size="sm"
            >
              {cameraActive ? <CameraOff size={16} /> : <Camera size={16} />}
              <span className="ml-2">
                {cameraActive ? 'Stop Camera' : 'Start Camera'}
              </span>
            </Button>
          </div>
        )}
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            className="w-full h-64 object-cover rounded-lg"
            style={{ display: cameraActive ? 'block' : 'none' }}
          />
          {!cameraActive && (
            <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center">
              <div className="text-gray-500 text-center">
                <CameraOff size={48} className="mx-auto mb-2" />
                <p>Camera inactive</p>
              </div>
            </div>
          )}
        </div>
        {cameraActive && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-col md:flex-row gap-2 items-center">
              <input
                type="text"
                placeholder="Enter name for registration"
                value={registerName}
                onChange={e => setRegisterName(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
                disabled={registering}
              />
              <select
                value={registerType}
                onChange={e => setRegisterType(e.target.value)}
                className="border rounded px-2 py-1 text-sm"
                disabled={registering}
              >
                <option value="visitor">Visitor</option>
                <option value="staff">Staff</option>
              </select>
              <Button onClick={handleRegister} disabled={registering || !registerName} size="sm">
                {registering ? 'Registering...' : 'Register Face'}
              </Button>
              <Button onClick={handleRecognize} disabled={recognizing} size="sm" variant="secondary">
                {recognizing ? 'Recognizing...' : 'Recognize Face'}
              </Button>
            </div>
            {registerResult && (
              <div className="p-2 bg-blue-50 border border-blue-200 rounded text-blue-700 text-sm">
                {registerResult}
              </div>
            )}
            {recognizeResult && (
              <div className="p-2 bg-green-50 border border-green-200 rounded text-green-700 text-sm">
                {recognizeResult}
              </div>
            )}
          </div>
        )}
        {error && (
          <div className="mt-2 p-2 bg-red-100 text-red-700 rounded text-sm">
            {error}
          </div>
        )}
      </div>
    </Card>
  );
};

export default CameraFeed;
