import React, { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { SupportedLanguage } from '../services/translationService';

interface LanguageSelectorProps {
  variant?: 'dropdown' | 'buttons' | 'compact';
  showFlags?: boolean;
  className?: string;
}

const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'dropdown',
  showFlags = true,
  className = ''
}) => {
  const { currentLanguage, setLanguage, isTranslating, availableLanguages } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const handleLanguageChange = async (language: SupportedLanguage) => {
    if (language !== currentLanguage) {
      await setLanguage(language);
    }
    setIsOpen(false);
  };

  // Compact variant - just current language with flag
  if (variant === 'compact') {
    return (
      <div className={`language-selector-compact ${className}`}>
        <button
          className="language-current-compact"
          onClick={() => setIsOpen(!isOpen)}
          disabled={isTranslating}
          title={`Current language: ${availableLanguages[currentLanguage].name}`}
        >
          {showFlags && (
            <span className="language-flag">{availableLanguages[currentLanguage].flag}</span>
          )}
          <span className="language-code">{currentLanguage.toUpperCase()}</span>
          <span className="language-arrow">{isOpen ? '▲' : '▼'}</span>
        </button>

        {isOpen && (
          <div className="language-dropdown-compact">
            {Object.entries(availableLanguages).map(([code, info]) => (
              <button
                key={code}
                className={`language-option-compact ${code === currentLanguage ? 'active' : ''}`}
                onClick={() => handleLanguageChange(code as SupportedLanguage)}
                disabled={isTranslating}
              >
                {showFlags && <span className="language-flag">{info.flag}</span>}
                <span className="language-name">{info.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  // Button variant - horizontal list of language buttons
  if (variant === 'buttons') {
    return (
      <div className={`language-selector-buttons ${className}`}>
        {Object.entries(availableLanguages).map(([code, info]) => (
          <button
            key={code}
            className={`language-button ${code === currentLanguage ? 'active' : ''}`}
            onClick={() => handleLanguageChange(code as SupportedLanguage)}
            disabled={isTranslating}
            title={info.name}
          >
            {showFlags && <span className="language-flag">{info.flag}</span>}
            <span className="language-code">{code.toUpperCase()}</span>
          </button>
        ))}
        {isTranslating && (
          <div className="language-loading">
            <span className="loading-spinner">⏳</span>
            <span>Translating...</span>
          </div>
        )}
      </div>
    );
  }

  // Default dropdown variant
  return (
    <div className={`language-selector-dropdown ${className}`}>
      <button
        className="language-selector-trigger"
        onClick={() => setIsOpen(!isOpen)}
        disabled={isTranslating}
      >
        {showFlags && (
          <span className="language-flag">{availableLanguages[currentLanguage].flag}</span>
        )}
        <span className="language-name">{availableLanguages[currentLanguage].name}</span>
        <span className="language-arrow">{isOpen ? '▲' : '▼'}</span>
        {isTranslating && <span className="loading-spinner">⏳</span>}
      </button>

      {isOpen && (
        <>
          <div className="language-dropdown-overlay" onClick={() => setIsOpen(false)} />
          <div className="language-dropdown">
            {Object.entries(availableLanguages).map(([code, info]) => (
              <button
                key={code}
                className={`language-option ${code === currentLanguage ? 'active' : ''}`}
                onClick={() => handleLanguageChange(code as SupportedLanguage)}
                disabled={isTranslating}
              >
                {showFlags && <span className="language-flag">{info.flag}</span>}
                <span className="language-name">{info.name}</span>
                {code === currentLanguage && <span className="language-checkmark">✓</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default LanguageSelector;
