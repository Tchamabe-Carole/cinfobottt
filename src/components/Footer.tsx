
import React from 'react';
import { useTranslation } from '@/components/TranslationContext';

const Footer: React.FC = () => {
  const { t, language } = useTranslation();
  
  return (
    <footer className="bg-gray-200 text-black p-4 text-center border-t border-gray-300 w-full bottom-0 z-10">
      <div className="container mx-auto">
        <p className="font-bold text-lg text-black mb-2">
          CinfoBot: {language === 'en-US' ? 'Intelligent Guidance & Assistance System' : 'Système de Guidage et d\'Assistance Intelligent'}
        </p>
        
        <div className="text-sm text-gray-700">
          © {new Date().getFullYear()} CinfoBot | {language === 'en-US' ? 'All Rights Reserved' : 'Tous Droits Réservés'}
        </div>
      </div>
    </footer>
  );
};

export default Footer;
