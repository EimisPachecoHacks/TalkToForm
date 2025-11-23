import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { translationService, SupportedLanguage, SUPPORTED_LANGUAGES, TranslationContext } from '../services/translationService';

interface LanguageContextType {
  currentLanguage: SupportedLanguage;
  setLanguage: (language: SupportedLanguage) => void;
  t: (text: string, context?: TranslationContext) => Promise<string>;
  tSync: (text: string) => string;
  isTranslating: boolean;
  availableLanguages: typeof SUPPORTED_LANGUAGES;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  // Force English as initial state
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('en');
  const [isTranslating, setIsTranslating] = useState(false);

  // Force English as default language - always start with English
  useEffect(() => {
    // Clear any cached language preferences that might cause auto-translation
    localStorage.removeItem('preferred-language');
    
    // Always start with English
    setCurrentLanguage('en');
    
    console.log('🌍 Language system initialized - Default: English');
  }, []);

  // Set language and save preference
  const setLanguage = async (language: SupportedLanguage) => {
    console.log(`🌍 Switching to: ${SUPPORTED_LANGUAGES[language].name}`);
    setIsTranslating(true);
    
    try {
      setCurrentLanguage(language);
      localStorage.setItem('preferred-language', language);

      // Preload common UI translations for the new language
      if (language !== 'en') {
        await translationService.preloadUITranslations(language);
      }
    } finally {
      setIsTranslating(false);
    }
  };

  // Async translation function
  const t = async (text: string, context: TranslationContext = 'general'): Promise<string> => {
    if (currentLanguage === 'en') {
      return text; // No translation needed for English
    }

    return translationService.translateText(text, currentLanguage, context);
  };

  // Synchronous translation function (uses cache only)
  const tSync = (text: string, context: TranslationContext = 'general'): string => {
    if (currentLanguage === 'en') {
      return text;
    }

    const cached = translationService.getCachedTranslation(text, currentLanguage, context);
    return cached || text; // Return original if not cached
  };

  const value: LanguageContextType = {
    currentLanguage,
    setLanguage,
    t,
    tSync,
    isTranslating,
    availableLanguages: SUPPORTED_LANGUAGES
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

// Custom hook to use language context
export const useLanguage = (): LanguageContextType => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

// Hook for translated text with state management
export const useTranslation = (text: string, context: TranslationContext = 'general') => {
  const { currentLanguage, t } = useLanguage();
  const [translatedText, setTranslatedText] = useState(text);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // If English, immediately set original text without any processing
    if (currentLanguage === 'en') {
      setTranslatedText(text);
      setIsLoading(false);
      return;
    }

    // Only run translation logic for non-English languages
    const translateText = async () => {
      console.log(`🌍 Translating "${text}" to ${currentLanguage}`);
      setIsLoading(true);
      try {
        const translated = await t(text, context);
        console.log(`✅ Translated "${text}" → "${translated}"`);
        setTranslatedText(translated);
      } catch (error) {
        console.error('❌ Translation failed:', error);
        setTranslatedText(text); // Fallback to original
      } finally {
        setIsLoading(false);
      }
    };

    translateText();
  }, [text, currentLanguage, context, t]);

  return { translatedText, isLoading };
};

// Component for automatically translated text
interface TranslatedTextProps {
  children: string;
  context?: TranslationContext;
  className?: string;
  fallback?: string;
}

export const TranslatedText: React.FC<TranslatedTextProps> = ({ 
  children, 
  context = 'general', 
  className,
  fallback 
}) => {
  const { translatedText, isLoading } = useTranslation(children, context);

  if (isLoading && fallback) {
    return <span className={className}>{fallback}</span>;
  }

  return <span className={className}>{translatedText}</span>;
};

// Higher-order component for translated content
export const withTranslation = <P extends object>(
  Component: React.ComponentType<P>,
  text: string,
  context: TranslationContext = 'general'
) => {
  return (props: P) => {
    const { translatedText } = useTranslation(text, context);
    return <Component {...props} translatedText={translatedText} />;
  };
};
