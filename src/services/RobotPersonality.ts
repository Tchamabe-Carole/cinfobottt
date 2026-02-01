
// Enhanced Robot personality service for professional interactions
class RobotPersonalityService {
  private language: string = 'en-US';
  
  private encouragements = {
    'en-US': [
      "I'm here to help you.",
      "Let me assist you with that.",
      "I'm ready to help.",
      "How may I be of service?",
      "I'm at your service.",
      "Ready to assist you."
    ],
    'fr-FR': [
      "Je suis là pour vous aider.",
      "Permettez-moi de vous aider avec cela.",
      "Je suis prêt à vous aider.",
      "Comment puis-je vous être utile?",
      "Je suis à votre service.",
      "Prêt à vous assister."
    ]
  };

  private greetings = {
    'en-US': {
      morning: "Good morning. How may I assist you today?",
      afternoon: "Good afternoon. How can I help you?",
      evening: "Good evening. What can I do for you?"
    },
    'fr-FR': {
      morning: "Bonjour. Comment puis-je vous aider aujourd'hui?",
      afternoon: "Bon après-midi. Comment puis-je vous aider?",
      evening: "Bonsoir. Que puis-je faire pour vous?"
    }
  };

  private gestureResponses = {
    'en-US': {
      wave: "Hello. How may I assist you?",
      thumbs_up: "Thank you. Is there anything else I can help with?",
      peace: "Hello. What can I do for you today?",
      ok: "Perfect. How else can I help?",
      point: "I see you pointing. What would you like to know?"
    },
    'fr-FR': {
      wave: "Bonjour. Comment puis-je vous aider?",
      thumbs_up: "Merci. Y a-t-il autre chose que je puisse faire?",
      peace: "Bonjour. Que puis-je faire pour vous aujourd'hui?",
      ok: "Parfait. Comment puis-je encore vous aider?",
      point: "Je vois que vous pointez. Que voulez-vous savoir?"
    }
  };

  private compliments = {
    'en-US': [
      "You look great today!",
      "Hope you're having a wonderful day!",
      "It's great to see you!",
      "You have a lovely smile!",
      "Welcome!"
    ],
    'fr-FR': [
      "Vous avez l'air formidable aujourd'hui!",
      "J'espère que vous passez une merveilleuse journée!",
      "C'est formidable de vous voir!",
      "Vous avez un sourire charmant!",
      "Bienvenue!"
    ]
  };

  private encouragingMessages = {
    'en-US': [
      "I'm here to assist you.",
      "Let me help you with that.",
      "I'm ready to help.",
      "How can I be of service?"
    ],
    'fr-FR': [
      "Je suis là pour vous aider.",
      "Laissez-moi vous aider avec cela.",
      "Je suis prêt à vous aider.",
      "Comment puis-je vous être utile?"
    ]
  };

  public setLanguage(language: string): void {
    this.language = language;
  }

  public getEncouragement(): string {
    const encouragementsList = this.encouragements[this.language as keyof typeof this.encouragements] || this.encouragements['en-US'];
    return encouragementsList[Math.floor(Math.random() * encouragementsList.length)];
  }

  public getRandomCompliment(): string {
    const complimentsList = this.compliments[this.language as keyof typeof this.compliments] || this.compliments['en-US'];
    return complimentsList[Math.floor(Math.random() * complimentsList.length)];
  }

  public getEncouragingMessage(): string {
    const messagesList = this.encouragingMessages[this.language as keyof typeof this.encouragingMessages] || this.encouragingMessages['en-US'];
    return messagesList[Math.floor(Math.random() * messagesList.length)];
  }

  public getTimeBasedGreeting(personName?: string): string {
    const hour = new Date().getHours();
    let timeOfDay: 'morning' | 'afternoon' | 'evening';
    
    if (hour < 12) {
      timeOfDay = 'morning';
    } else if (hour < 18) {
      timeOfDay = 'afternoon';  
    } else {
      timeOfDay = 'evening';
    }

    const greetingsList = this.greetings[this.language as keyof typeof this.greetings] || this.greetings['en-US'];
    let greeting = greetingsList[timeOfDay];

    if (personName) {
      greeting = greeting.replace('How', `${personName}. How`);
      greeting = greeting.replace('Comment', `${personName}. Comment`);
      greeting = greeting.replace('Que', `${personName}. Que`);
    }

    return greeting;
  }

  public getGestureResponse(gesture: string): string {
    const responses = this.gestureResponses[this.language as keyof typeof this.gestureResponses] || this.gestureResponses['en-US'];
    return responses[gesture as keyof typeof responses] || this.getFriendlyResponse('welcome');
  }

  public getFriendlyResponse(context: 'welcome' | 'directions' | 'emergency' | 'goodbye'): string {
    const responses = {
      'en-US': {
        welcome: "Welcome. How may I assist you today?",
        directions: "I can help you find your destination. Where would you like to go?",
        emergency: "Emergency assistance is being contacted immediately.",
        goodbye: "Thank you for visiting. Have a good day."
      },
      'fr-FR': {
        welcome: "Bienvenue. Comment puis-je vous aider aujourd'hui?",
        directions: "Je peux vous aider à trouver votre destination. Où voulez-vous aller?",
        emergency: "L'assistance d'urgence est contactée immédiatement.",
        goodbye: "Merci de votre visite. Bonne journée."
      }
    };

    return responses[this.language as keyof typeof responses]?.[context] || responses['en-US'][context];
  }

  public getPersonalizedWelcome(name: string): string {
    const greeting = this.getTimeBasedGreeting(name);
    return greeting;
  }
}

const RobotPersonality = new RobotPersonalityService();
export default RobotPersonality;
