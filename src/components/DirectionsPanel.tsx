import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation } from 'lucide-react';
import TaskManager from '@/services/TaskManager';
import TextToSpeech from '@/services/TextToSpeech';

interface DirectionsPanelProps {
  language: string;
}

const DirectionsPanel: React.FC<DirectionsPanelProps> = ({ language }) => {
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [directions, setDirections] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Location buttons for easy access
  const locations = [
    { key: 'reception', en: 'Reception', fr: 'Réception' },
    { key: 'cafeteria', en: 'Cafeteria', fr: 'Cafétéria' },
    { key: 'meeting room', en: 'Meeting Room', fr: 'Salle de Réunion' },
    { key: 'restroom', en: 'Restroom', fr: 'Toilettes' },
    { key: 'library', en: 'Library', fr: 'Bibliothèque' },
    { key: 'laboratory', en: 'Laboratory', fr: 'Laboratoire' },
    { key: 'office', en: 'Office', fr: 'Bureau' },
    { key: 'classroom', en: 'Classroom', fr: 'Salle de Classe' },
    { key: 'auditorium', en: 'Auditorium', fr: 'Auditorium' },
    { key: 'exit', en: 'Exit', fr: 'Sortie' }
  ];

  const handleLocationClick = async (location: string) => {
    setIsLoading(true);
    setSelectedLocation(location);
    
    try {
      const directionText = await TaskManager.getLocationDirections(location, language);
      setDirections(directionText);
      
      // Speak the directions
      await TextToSpeech.speak(directionText);
    } catch (error) {
      console.error('Error getting directions:', error);
      const errorMsg = language.startsWith('fr') 
        ? "Désolé, je ne peux pas obtenir les directions pour le moment."
        : "Sorry, I can't get directions right now.";
      setDirections(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Navigation className="text-bot-primary" size={24} />
        <h3 className="text-xl font-bold">
          {language.startsWith('fr') ? 'Directions' : 'Directions'}
        </h3>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        {locations.map((loc) => (
          <Button
            key={loc.key}
            variant="outline"
            className="h-12 text-sm"
            onClick={() => handleLocationClick(loc.key)}
            disabled={isLoading}
          >
            <MapPin size={16} className="mr-2" />
            {language.startsWith('fr') ? loc.fr : loc.en}
          </Button>
        ))}
      </div>

      {isLoading && (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-bot-primary mx-auto"></div>
          <p className="mt-2 text-sm text-muted-foreground">
            {language.startsWith('fr') ? 'Chargement des directions...' : 'Loading directions...'}
          </p>
        </div>
      )}

      {directions && !isLoading && (
        <Card className="p-4 bg-blue-50 dark:bg-blue-900/20">
          <div className="flex items-start gap-3">
            <MapPin className="text-bot-primary mt-1" size={20} />
            <div>
              <h4 className="font-semibold mb-2">
                {selectedLocation.charAt(0).toUpperCase() + selectedLocation.slice(1)}
              </h4>
              <p className="text-sm leading-relaxed">{directions}</p>
            </div>
          </div>
        </Card>
      )}

      {!directions && !isLoading && (
        <div className="text-center py-8 text-muted-foreground">
          <MapPin size={48} className="mx-auto mb-4 opacity-50" />
          <p>
            {language.startsWith('fr') 
              ? 'Sélectionnez un emplacement pour obtenir des directions'
              : 'Select a location to get directions'}
          </p>
        </div>
      )}
    </Card>
  );
};

export default DirectionsPanel;
