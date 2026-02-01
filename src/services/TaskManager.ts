// Task management service for the application
// This service is responsible for processing voice commands and managing tasks

import TextToSpeech from "./TextToSpeech";
import RobotPersonality from "./RobotPersonality";

export type Task = 'idle' | 'attendance' | 'guidance' | 'emergency' | 'face_training';
export type Person = {
  name: string;
  timestamp: number;
  id: string;
};

class TaskManagerService {
  private buildingName: string = "ICT University";
  private knownUsers: string[] = ['Alex Johnson', 'Taylor Rodriguez', 'Sam Wilson'];
  private attendanceLog: Person[] = [];
  private language: string = 'en-US';

  constructor() {
    // Initialize with some default data or load from storage
    this.loadInitialData();
  }

  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  public setLanguage(language: string): void {
    this.language = language;
    RobotPersonality.setLanguage(language);
    console.log(`TaskManager language set to: ${language}`);
  }

  public getBuildingName(): string {
    return this.buildingName;
  }

  private loadInitialData(): void {
    // Load initial data from local storage or a database
    console.log('Loading initial data...');
  }

  // Enhanced method for automatic face recognition flow with friendly personality
  public async processProximityDetection(): Promise<{ task: Task, response: string, action?: string }> {
    console.log('Processing proximity detection - person approached');
    
    try {
      // Call the enhanced face recognition API
      const response = await fetch('/api/face/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      
      const result = await response.json();
      
      if (result.status === 'known_person') {
        // Known person detected - use friendly greeting with compliment
        const timeGreeting = RobotPersonality.getTimeBasedGreeting(result.name);
        const compliment = RobotPersonality.getRandomCompliment();
        const helpOffer = RobotPersonality.getFriendlyResponse('welcome');
        
        const fullGreeting = `${timeGreeting} ${compliment} ${helpOffer}`;
        
        // Speak greeting using TTS
        if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(fullGreeting);
          utterance.lang = this.language;
          window.speechSynthesis.speak(utterance);
        }
        
        return {
          task: 'attendance',
          response: fullGreeting,
          action: 'attendance_logged'
        };
      } else if (result.status === 'unknown_person') {
        // Unknown person - start name collection with friendly approach
        const timeGreeting = RobotPersonality.getTimeBasedGreeting();
        const compliment = RobotPersonality.getRandomCompliment();
        const nameRequest = this.language === 'en-US' 
          ? "I'd love to get to know you better! What's your name? Or you can choose 'Rather not say' if you prefer."
          : "J'aimerais mieux vous connaître! Quel est votre nom? Ou vous pouvez choisir 'Préfère ne pas dire' si vous préférez.";
        
        const fullGreeting = `${timeGreeting} ${compliment} ${nameRequest}`;
        
        if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(fullGreeting);
          utterance.lang = this.language;
          window.speechSynthesis.speak(utterance);
        }
        
        return {
          task: 'face_training',
          response: fullGreeting,
          action: 'collect_name'
        };
      } else {
        // No face detected - friendly encouragement
        const encouragement = RobotPersonality.getEncouragingMessage();
        const faceRequest = this.language === 'en-US'
          ? "I'd love to see your beautiful face! Please look at the camera so I can assist you better."
          : "J'aimerais voir votre beau visage! Veuillez regarder la caméra pour que je puisse mieux vous aider.";
        
        const response = `${encouragement} ${faceRequest}`;
        
        if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(response);
          utterance.lang = this.language;
          window.speechSynthesis.speak(utterance);
        }
        
        return {
          task: 'idle',
          response: response,
          action: 'retry_detection'
        };
      }
    } catch (error) {
      console.error('Error in proximity detection processing:', error);
      return {
        task: 'idle',
        response: this.language === 'en-US' 
          ? "I'm having a small technical hiccup, but don't worry! Please try again in a moment."
          : "J'ai un petit problème technique, mais ne vous inquiétez pas! Veuillez réessayer dans un moment.",
        action: 'error'
      };
    }
  }

  public async startFaceTraining(name: string): Promise<{ success: boolean, message: string }> {
    try {
      const response = await fetch('/api/face/train', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name })
      });
      
      const result = await response.json();
      
      if (result.status === 'training_started') {
        const encouragement = RobotPersonality.getEncouragingMessage();
        const message = this.language === 'en-US' 
          ? `Wonderful to meet you, ${name}! ${encouragement} Please look at the camera while I learn your beautiful face. This will help me recognize you next time!`
          : `Merveilleux de vous rencontrer, ${name}! ${RobotPersonality.getEncouragingMessage()} Veuillez regarder la caméra pendant que j'apprends votre beau visage. Cela m'aidera à vous reconnaître la prochaine fois!`;
        
        if (window.speechSynthesis) {
          const utterance = new SpeechSynthesisUtterance(message);
          utterance.lang = this.language;
          window.speechSynthesis.speak(utterance);
        }
        
        return { success: true, message };
      } else {
        return { success: false, message: result.error || 'Training failed to start' };
      }
    } catch (error) {
      console.error('Error starting face training:', error);
      return { success: false, message: 'Failed to start face training' };
    }
  }

  public async getTrainingStatus(): Promise<any> {
    try {
      const response = await fetch('/api/face/training-status');
      return await response.json();
    } catch (error) {
      console.error('Error getting training status:', error);
      return { training_active: false };
    }
  }

  public processVoiceCommand(command: string): { task: Task, response: string } {
    console.log(`Processing voice command: ${command}`);

    // Normalize the command to lowercase for easier processing
    const normalizedCommand = command.toLowerCase();

    // Check for attendance-related commands
    if (normalizedCommand.includes('attendance') || normalizedCommand.includes('sign in') || normalizedCommand.includes('check in') || normalizedCommand.includes('register')) {
      const encouragement = RobotPersonality.getEncouragingMessage();
      return {
        task: 'attendance',
        response: this.language === 'en-US' 
          ? `${encouragement} Let's record your attendance! Please look at the camera with that wonderful smile.`
          : `${encouragement} Enregistrons votre présence! Veuillez regarder la caméra avec ce merveilleux sourire.`
      };
    }

    // Check for guidance-related commands
    if (normalizedCommand.includes('direction') || normalizedCommand.includes('where is') || normalizedCommand.includes('find') || normalizedCommand.includes('map') || normalizedCommand.includes('how do i get')) {
      return {
        task: 'guidance',
        response: RobotPersonality.getFriendlyResponse('directions')
      };
    }

    // Check for emergency-related commands
    if (normalizedCommand.includes('emergency') || normalizedCommand.includes('help') || normalizedCommand.includes('urgent')) {
      return {
        task: 'emergency',
        response: RobotPersonality.getFriendlyResponse('emergency')
      };
    }

    // If no specific command is recognized, return a friendly default response
    return {
      task: 'idle',
      response: this.language === 'en-US' 
        ? "I'm here to help make your day amazing! Could you please tell me what you're looking for? I can help with directions, attendance, or anything else you need."
        : "Je suis là pour rendre votre journée extraordinaire! Pourriez-vous me dire ce que vous cherchez? Je peux vous aider avec les directions, la présence, ou tout ce dont vous avez besoin."
    };
  }

  public isKnownUser(name: string): boolean {
    return this.knownUsers.includes(name);
  }

  public logAttendance(name: string): Person {
    const person: Person = {
      name: name,
      timestamp: Date.now(),
      id: this.generateId()
    };
    this.attendanceLog.push(person);
    return person;
  }

  public getAttendanceLog(): Person[] {
    return this.attendanceLog;
  }

  // Update the language processing for directions
  public getLocationDirections(location: string, language: string = 'en-US'): string {
    // Default English directions
    let directions: Record<string, string> = {
      reception: "The reception is located at the main entrance. Go straight ahead from here.",
      cafeteria: "The cafeteria is on the ground floor. Take a left at the main hallway, then go straight for 30 meters.",
      canteen: "The canteen is on the ground floor. Take a left at the main hallway, then go straight for 30 meters.",
      "meeting room": "Meeting rooms are on the second floor. Take the elevator or stairs up, then follow the signs.",
      restroom: "Restrooms can be found on every floor. The nearest one is down the hall to your right.",
      exit: "The nearest exit is behind you. Follow the green exit signs.",
      office: "Offices are located on floors 2-4. Which office number are you looking for?",
      classroom: "Classrooms are on the first floor. Take the stairs up and then follow the room numbers.",
      emergency: "Emergency exits are clearly marked with red signs throughout the building. The nearest one is to your right.",
      library: "The library is on the third floor. Take the elevator or stairs up, then turn left.",
      laboratory: "Laboratories are on the fourth floor. Take the elevator up and follow the signs.",
      auditorium: "The auditorium is on the ground floor. Go straight down the main hallway, you can't miss it."
    };

    // French directions
    const frenchDirections: Record<string, string> = {
      reception: "La réception se trouve à l'entrée principale. Allez tout droit d'ici.",
      cafeteria: "La cafétéria est au rez-de-chaussée. Prenez à gauche dans le couloir principal, puis continuez tout droit sur 30 mètres.",
      canteen: "La cantine est au rez-de-chaussée. Prenez à gauche dans le couloir principal, puis continuez tout droit sur 30 mètres.",
      "salle de réunion": "Les salles de réunion sont au deuxième étage. Prenez l'ascenseur ou les escaliers, puis suivez les panneaux.",
      toilettes: "Les toilettes se trouvent à chaque étage. La plus proche est dans le couloir à votre droite.",
      sortie: "La sortie la plus proche est derrière vous. Suivez les panneaux verts de sortie.",
      bureau: "Les bureaux sont situés aux étages 2-4. Quel numéro de bureau cherchez-vous?",
      "salle de classe": "Les salles de classe sont au premier étage. Montez les escaliers puis suivez les numéros de salle.",
      urgence: "Les sorties d'urgence sont clairement indiquées par des panneaux rouges dans tout le bâtiment. La plus proche est à votre droite.",
      bibliothèque: "La bibliothèque est au troisième étage. Prenez l'ascenseur ou les escaliers, puis tournez à gauche.",
      laboratoire: "Les laboratoires sont au quatrième étage. Prenez l'ascenseur et suivez les panneaux.",
      auditorium: "L'auditorium est au rez-de-chaussée. Allez tout droit dans le couloir principal, vous ne pouvez pas le manquer."
    };

    // Use the correct language based on the parameter
    if (language.startsWith('fr')) {
      directions = frenchDirections;
    }

    // Normalize the location (lowercase and remove accents for matching)
    const normalizedLocation = location.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    // Match the location
    let foundDirection = '';
    
    if (language.startsWith('fr')) {
      // Try matching French locations
      for (const [key, value] of Object.entries(frenchDirections)) {
        const normalizedKey = key.toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        
        if (normalizedLocation.includes(normalizedKey)) {
          foundDirection = value;
          break;
        }
      }
    } else {
      // Try matching English locations
      for (const [key, value] of Object.entries(directions)) {
        if (normalizedLocation.includes(key.toLowerCase())) {
          foundDirection = value;
          break;
        }
      }
    }

    // If no specific direction found
    if (!foundDirection) {
      foundDirection = language.startsWith('fr') 
        ? "Je ne connais pas encore cet endroit, mais ne vous inquiétez pas! La réception sera ravie de vous aider avec des informations détaillées."
        : "I don't know that location yet, but don't worry! The reception desk will be delighted to help you with detailed information.";
    }

    // Add friendly encouragement to directions
    const encouragement = language.startsWith('fr')
      ? "Vous y êtes presque! "
      : "You're almost there! ";

    return encouragement + foundDirection;
  }

  // Method to control hologram display for directions
  public async displayDirectionsOnHologram(location: string): Promise<boolean> {
    try {
      const response = await fetch('/api/hologram/display', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: `${location.toLowerCase()}_map` })
      });
      
      const result = await response.json();
      return result.success || false;
    } catch (error) {
      console.error('Error displaying hologram:', error);
      return false;
    }
  }

  // Enhanced emergency handling
  public async handleEmergency(location: string = 'Main Kiosk', person: string = 'Anonymous'): Promise<boolean> {
    try {
      const response = await fetch('/api/emergency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: `Emergency assistance requested by ${person}`,
          location: location,
          person: person
        })
      });
      
      const result = await response.json();
      
      if (result.success) {
        // Display emergency hologram
        await fetch('/api/hologram/display', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content: 'emergency' })
        });
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error handling emergency:', error);
      return false;
    }
  }
}

const TaskManager = new TaskManagerService();
export default TaskManager;
