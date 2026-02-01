
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { useTranslation } from './TranslationContext';

interface Announcement {
  id: string;
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
}

interface AnnouncementDisplayProps {
  isActive: boolean;
  rotationInterval?: number;
}

const AnnouncementDisplay: React.FC<AnnouncementDisplayProps> = ({
  isActive,
  rotationInterval = 15000 // Default rotation interval is 15 seconds
}) => {
  const { t, language } = useTranslation();
  const [currentAnnouncementIndex, setCurrentAnnouncementIndex] = useState(0);
  
  // Sample announcements (in a real app, these would come from a database or API)
  const announcements: Announcement[] = [
    {
      id: '1',
      title: language === 'en-US' ? 'Important Safety Notice' : 'Avis de Sécurité Important',
      content: language === 'en-US' 
        ? 'Please be advised that fire drills will be conducted this Friday at 2:00 PM. All personnel should follow evacuation procedures.'
        : 'Veuillez noter que des exercices d\'incendie seront effectués ce vendredi à 14h00. Tout le personnel doit suivre les procédures d\'évacuation.',
      priority: 'high'
    },
    {
      id: '2',
      title: language === 'en-US' ? 'System Maintenance' : 'Maintenance du Système',
      content: language === 'en-US'
        ? 'The online portal will be unavailable on Saturday from 10:00 PM to 2:00 AM due to scheduled maintenance.'
        : 'Le portail en ligne sera indisponible samedi de 22h00 à 2h00 en raison d\'une maintenance planifiée.',
      priority: 'medium'
    },
    {
      id: '3',
      title: language === 'en-US' ? 'New Campus Services' : 'Nouveaux Services sur le Campus',
      content: language === 'en-US'
        ? 'We are pleased to announce the opening of our new student support center in Building C, Room 210.'
        : 'Nous sommes heureux d\'annoncer l\'ouverture de notre nouveau centre de soutien aux étudiants dans le Bâtiment C, Salle 210.',
      priority: 'low'
    }
  ];
  
  // Rotate announcements when active
  useEffect(() => {
    if (isActive && announcements.length > 0) {
      const timer = setInterval(() => {
        setCurrentAnnouncementIndex(prevIndex => (prevIndex + 1) % announcements.length);
      }, rotationInterval);
      
      return () => clearInterval(timer);
    }
  }, [isActive, announcements.length, rotationInterval]);
  
  // Reset to the first announcement when language changes
  useEffect(() => {
    setCurrentAnnouncementIndex(0);
  }, [language]);
  
  if (!isActive || announcements.length === 0) {
    return null;
  }
  
  const currentAnnouncement = announcements[currentAnnouncementIndex];
  
  // Set priority colors
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-600';
      case 'medium':
        return 'bg-amber-500';
      default:
        return 'bg-green-600';
    }
  };
  
  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center z-30 animate-fade-in">
      <Card className="max-w-3xl w-full overflow-hidden">
        <div className="bg-gradient-to-r from-bot-primary to-bot-accent p-3">
          <h2 className="text-white text-xl font-bold">{t('announcements')}</h2>
        </div>
        
        <div className="p-6">
          <div className="flex items-center mb-4">
            <div className={`w-3 h-3 rounded-full mr-2 ${getPriorityColor(currentAnnouncement.priority)}`}></div>
            <h3 className="text-2xl font-bold">{currentAnnouncement.title}</h3>
          </div>
          
          <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-lg">{currentAnnouncement.content}</p>
          </div>
          
          <div className="mt-6 flex justify-between items-center">
            <div className="flex space-x-2">
              {announcements.map((_, idx) => (
                <div 
                  key={idx}
                  className={`h-2 w-8 rounded-full ${idx === currentAnnouncementIndex ? 'bg-bot-primary' : 'bg-gray-300'}`}
                />
              ))}
            </div>
            
            <p className="text-xs text-gray-500">
              {language === 'en-US' 
                ? `Announcement ${currentAnnouncementIndex + 1} of ${announcements.length}` 
                : `Annonce ${currentAnnouncementIndex + 1} sur ${announcements.length}`}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AnnouncementDisplay;
