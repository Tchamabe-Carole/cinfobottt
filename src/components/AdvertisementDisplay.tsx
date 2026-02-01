
import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { useTranslation } from './TranslationContext';

interface Advertisement {
  id: string;
  title: string;
  content: string;
  imageUrl?: string;
  durationMs: number;
}

interface AdvertisementDisplayProps {
  isActive: boolean;
  rotationInterval?: number;
}

const AdvertisementDisplay: React.FC<AdvertisementDisplayProps> = ({ 
  isActive, 
  rotationInterval = 30000 // Default rotation interval is 30 seconds
}) => {
  const { t, language } = useTranslation();
  const [currentAdIndex, setCurrentAdIndex] = useState(0);
  
  // Sample advertisements (in a real app, these would come from a database or API)
  const advertisements: Advertisement[] = [
    {
      id: '1',
      title: language === 'en-US' ? 'ICT University Open Day' : 'Journée Portes Ouvertes de l\'Université ICT',
      content: language === 'en-US' 
        ? 'Join us for our annual Open Day on May 25th. Explore our campus, meet professors, and learn about our programs.'
        : 'Rejoignez-nous pour notre journée portes ouvertes annuelle le 25 mai. Explorez notre campus, rencontrez des professeurs et découvrez nos programmes.',
      imageUrl: 'https://placehold.co/600x400/orange/white?text=ICT+University+Open+Day',
      durationMs: 30000
    },
    {
      id: '2',
      title: language === 'en-US' ? 'New Computer Science Program' : 'Nouveau Programme d\'Informatique',
      content: language === 'en-US'
        ? 'Enroll now in our new AI and Machine Learning specialized degree program. Limited seats available!'
        : 'Inscrivez-vous dès maintenant à notre nouveau programme spécialisé en IA et apprentissage automatique. Places limitées !',
      imageUrl: 'https://placehold.co/600x400/blue/white?text=Computer+Science+Program',
      durationMs: 30000
    },
    {
      id: '3',
      title: language === 'en-US' ? 'ICT Career Fair' : 'Salon de l\'Emploi ICT',
      content: language === 'en-US'
        ? 'Meet top employers in the tech industry at our upcoming Career Fair on June 10th. Bring your resume!'
        : 'Rencontrez les meilleurs employeurs de l\'industrie technologique lors de notre prochain salon de l\'emploi le 10 juin. Apportez votre CV !',
      imageUrl: 'https://placehold.co/600x400/green/white?text=ICT+Career+Fair',
      durationMs: 30000
    }
  ];
  
  // Rotate advertisements when active
  useEffect(() => {
    if (isActive && advertisements.length > 0) {
      const timer = setInterval(() => {
        setCurrentAdIndex(prevIndex => (prevIndex + 1) % advertisements.length);
      }, rotationInterval);
      
      return () => clearInterval(timer);
    }
  }, [isActive, advertisements.length, rotationInterval]);
  
  // Reset to the first ad when language changes
  useEffect(() => {
    setCurrentAdIndex(0);
  }, [language]);
  
  if (!isActive || advertisements.length === 0) {
    return null;
  }
  
  const currentAd = advertisements[currentAdIndex];
  
  return (
    <div className="fixed inset-0 bg-black flex items-center justify-center z-30 animate-fade-in">
      <Card className="max-w-3xl w-full overflow-hidden">
        <div className="bg-gradient-to-r from-bot-primary to-bot-accent p-3">
          <h2 className="text-white text-xl font-bold">{t('advertisements')}</h2>
        </div>
        
        <div className="p-6">
          <h3 className="text-2xl font-bold mb-3">{currentAd.title}</h3>
          
          {currentAd.imageUrl && (
            <div className="mb-4">
              <img 
                src={currentAd.imageUrl} 
                alt={currentAd.title} 
                className="w-full rounded-lg shadow-md"
                style={{ maxHeight: '400px', objectFit: 'cover' }}
              />
            </div>
          )}
          
          <p className="text-lg">{currentAd.content}</p>
          
          <div className="mt-6 flex justify-between items-center">
            <div className="flex space-x-2">
              {advertisements.map((_, idx) => (
                <div 
                  key={idx}
                  className={`h-2 w-8 rounded-full ${idx === currentAdIndex ? 'bg-bot-primary' : 'bg-gray-300'}`}
                />
              ))}
            </div>
            
            <p className="text-xs text-gray-500">
              {language === 'en-US' ? `Ad ${currentAdIndex + 1} of ${advertisements.length}` : `Annonce ${currentAdIndex + 1} sur ${advertisements.length}`}
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AdvertisementDisplay;
