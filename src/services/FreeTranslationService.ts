
// Free translation service using MyMemory API (completely free)
class FreeTranslationService {
  private baseUrl = 'https://api.mymemory.translated.net/get';
  
  public async translateText(text: string, sourceLang: string = 'en', targetLang: string = 'fr'): Promise<string> {
    try {
      const url = `${this.baseUrl}?q=${encodeURIComponent(text)}&langpair=${sourceLang}|${targetLang}`;
      
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Translation failed: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.responseStatus === 200 && data.responseData?.translatedText) {
        return data.responseData.translatedText;
      } else {
        throw new Error('Translation not available');
      }
    } catch (error) {
      console.error('Translation error:', error);
      // Fallback to basic translations for common phrases
      return this.getFallbackTranslation(text, targetLang);
    }
  }
  
  private getFallbackTranslation(text: string, targetLang: string): string {
    const translations: { [key: string]: { [key: string]: string } } = {
      'fr': {
        'Hello': 'Bonjour',
        'Thank you': 'Merci',
        'Welcome': 'Bienvenue',
        'How can I help you?': 'Comment puis-je vous aider?',
        'Good morning': 'Bonjour',
        'Good afternoon': 'Bon après-midi',
        'Good evening': 'Bonsoir',
        'Where is': 'Où est',
        'Emergency': 'Urgence',
        'Help': 'Aide',
        'Yes': 'Oui',
        'No': 'Non',
        'Please': 'S\'il vous plaît'
      }
    };
    
    const lowerText = text.toLowerCase();
    for (const [english, translation] of Object.entries(translations[targetLang] || {})) {
      if (lowerText.includes(english.toLowerCase())) {
        return text.replace(new RegExp(english, 'gi'), translation);
      }
    }
    
    return text; // Return original if no translation found
  }
}

const FreeTranslation = new FreeTranslationService();
export default FreeTranslation;
