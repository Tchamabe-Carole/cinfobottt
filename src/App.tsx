import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import MainContent from "./components/MainContent";
import AdminDashboard from "./components/AdminDashboard";
import TemperatureDisplay from "./components/TemperatureDisplay";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import DeploymentGuide from "./pages/DeploymentGuide";
import { TranslationProvider } from "./components/TranslationContext";
import Footer from "./components/Footer";
import SleepScreen from "./components/SleepScreen";
import AdvertisementDisplay from "./components/AdvertisementDisplay";
import { useProximityDetection } from "./hooks/useProximityDetection";
import TextToSpeech from "@/services/TextToSpeech";
import SpeechRecognition from "./components/SpeechRecognition";
import { Settings as SettingsIcon } from 'lucide-react';
import LogoComponent from "./components/Logo";
const queryClient = new QueryClient();

const App = () => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [screenSleepMode, setScreenSleepMode] = useState(true); // Start in sleep mode
  const [showAds, setShowAds] = useState(false);
  const [lastActive, setLastActive] = useState(Date.now());
  const [isListening, setIsListening] = useState(false);
  // Defensive: always expect object, fallback if not
  const proximityRaw = useProximityDetection() ?? { isNearby: false, distance: 819 };
  const proximity = typeof proximityRaw === 'object' && 'isNearby' in proximityRaw && 'distance' in proximityRaw
    ? proximityRaw
    : { isNearby: false, distance: 819 };
  const isUserNearby = proximity.isNearby;
  const proximityDistance = proximity.distance;

  // Always prompt for admin login when accessing admin dashboard
  useEffect(() => {
    setIsAdmin(false);
    setSessionId("");
    setShowAdminLogin(false);
  }, []);

  // Handle admin login
  const handleAdminLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword === "admin123") {
      const newSession = `session_${Date.now()}`;
      setIsAdmin(true);
      setSessionId(newSession);
      setShowAdminLogin(false);
      setLoginError("");
    } else {
      setLoginError("Invalid password");
    }
  };

  // Handle admin logout
  const handleAdminLogout = () => {
    setIsAdmin(false);
    setSessionId("");
    localStorage.removeItem("admin_session");
  };

  // Admin login form
  // Move imports to top
  
  const AdminLogin = () => {
    // Use ES module imports instead of require
    // These should be imported at the top of the file
    // import { Settings } from 'lucide-react';
    // import Logo from './components/Logo';
    // For Vite/React, move these imports to the top
    const Settings = SettingsIcon;
    const Logo = LogoComponent;
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md border border-gray-200 relative">
          <div className="absolute top-4 right-4">
            <Settings size={28} className="text-black" />
          </div>
          <div className="flex items-center mb-6">
            <div className="mr-4">
              <Logo size="lg" showText={false} />
            </div>
            <h1 className="text-2xl font-bold text-black">CinfoBot Admin Panel</h1>
          </div>
          <form onSubmit={handleAdminLogin}>
            <label className="block text-black mb-2 text-lg">Admin Password</label>
            <input
              type="password"
              value={adminPassword}
              onChange={e => setAdminPassword(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded mb-4 text-black bg-white"
              autoComplete="current-password"
              autoFocus
              required
              spellCheck={false}
              inputMode="text"
            />
            {loginError && <p className="text-red-500 mb-4">{loginError}</p>}
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-2 rounded hover:bg-blue-700 transition-colors font-semibold"
              >
                Login
              </button>
              <button
                type="button"
                className="flex-1 bg-gray-200 text-black py-2 rounded hover:bg-gray-300 transition-colors font-semibold"
                onClick={() => window.location.href = "/"}
              >
                Back to Dashboard
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  };


  // Proximity/sleep/ads logic
  useEffect(() => {
    if (isUserNearby) {
      // Wake immediately if user detected
      if (screenSleepMode) {
        setScreenSleepMode(false);
        setShowAds(false);
        TextToSpeech.speak("Welcome! How can I assist you today?");
        setIsListening(true);
      }
      setLastActive(Date.now());
    } else {
      // If not nearby, check idle time
      const now = Date.now();
      if (!screenSleepMode && now - lastActive > 10000) {
        setScreenSleepMode(true);
        setShowAds(false);
        TextToSpeech.speak("Going to sleep mode. Approach the screen to activate.");
        setIsListening(false);
      }
    }
  }, [isUserNearby, screenSleepMode, lastActive]);

  // Show ads after 5s in sleep mode
  useEffect(() => {
    let adTimer: NodeJS.Timeout | null = null;
    if (screenSleepMode) {
      adTimer = setTimeout(() => {
        setShowAds(true);
      }, 5000);
    } else {
      setShowAds(false);
    }
    return () => {
      if (adTimer) clearTimeout(adTimer);
    };
  }, [screenSleepMode]);

  useEffect(() => {
    console.log('isUserNearby:', isUserNearby, 'proximityDistance:', proximityDistance, 'screenSleepMode:', screenSleepMode, 'showAds:', showAds);
  }, [isUserNearby, proximityDistance, screenSleepMode, showAds]);


  if (screenSleepMode && !showAds) {
    return <SleepScreen currentTime={new Date().toLocaleTimeString()} />;
  }
  if (screenSleepMode && showAds) {
    return <AdvertisementDisplay isActive={true} rotationInterval={10000} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <TranslationProvider>
          <Toaster />
          <Sonner />
          <Router>
            <div className="min-h-screen flex flex-col bg-gray-50">
              <nav className="bg-white shadow p-4 flex justify-between items-center">
                <div className="flex gap-4 items-center">
                  <Link to="/" className="text-xl font-bold text-black">
                    CinfoBot
                  </Link>
                </div>
                <div>
                  <TemperatureDisplay />
                </div>
              </nav>
              <main className="flex-grow">
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route
                    path="/admin"
                    element={
                      isAdmin ? (
                        <AdminDashboard
                          sessionId={sessionId}
                          onLogout={handleAdminLogout}
                          logs={JSON.parse(localStorage.getItem('system_logs') || '[]')}
                        />
                      ) : (
                        <AdminLogin />
                      )
                    }
                  />
                  <Route
                    path="/deployment-guide"
                    element={<DeploymentGuide />}
                  />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </main>
              <Footer />
            </div>
          </Router>
        </TranslationProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
