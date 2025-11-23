import React, { useState, useEffect } from 'react';
import textToSpeechService from '../services/textToSpeechService';

interface TTSButtonProps {
  text?: string;
  question?: {
    label: string;
    type: string;
    required: boolean;
    options?: string[];
  };
  formIntro?: {
    title: string;
    description: string;
  };
  className?: string;
  size?: 'small' | 'medium' | 'large';
  variant?: 'primary' | 'secondary' | 'minimal';
}

const TTSButton: React.FC<TTSButtonProps> = ({ 
  text, 
  question, 
  formIntro, 
  className = '', 
  size = 'medium',
  variant = 'minimal'
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const checkPlayingStatus = () => {
      setIsPlaying(textToSpeechService.getIsPlaying());
    };

    const interval = setInterval(checkPlayingStatus, 100);
    return () => clearInterval(interval);
  }, []);

  const handleSpeak = async () => {
    try {
      setIsLoading(true);

      if (isPlaying) {
        textToSpeechService.stopSpeaking();
        setIsPlaying(false);
        return;
      }

      if (formIntro) {
        await textToSpeechService.speakFormIntro(formIntro.title, formIntro.description);
      } else if (question) {
        await textToSpeechService.speakQuestion(question);
      } else if (text) {
        await textToSpeechService.synthesizeText(text);
      }

      setIsPlaying(true);
    } catch (error) {
      console.error('TTS Error:', error);
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  };

  const getSizeClass = () => {
    switch (size) {
      case 'small': return 'tts-btn-small';
      case 'large': return 'tts-btn-large';
      default: return 'tts-btn-medium';
    }
  };

  const getVariantClass = () => {
    switch (variant) {
      case 'primary': return 'tts-btn-primary';
      case 'secondary': return 'tts-btn-secondary';
      default: return 'tts-btn-minimal';
    }
  };

  const getIcon = () => {
    if (isLoading) return '⏳';
    if (isPlaying) return '⏸️';
    return '🔊';
  };

  const getTitle = () => {
    if (isLoading) return 'Loading...';
    if (isPlaying) return 'Stop speaking';
    return 'Read aloud';
  };

  return (
    <button
      onClick={handleSpeak}
      disabled={isLoading}
      title={getTitle()}
      className={`tts-button ${getSizeClass()} ${getVariantClass()} ${className}`}
      type="button"
    >
      <span className="tts-icon">{getIcon()}</span>
      {variant !== 'minimal' && (
        <span className="tts-label">
          {isLoading ? 'Loading...' : isPlaying ? 'Stop' : 'Speak'}
        </span>
      )}
    </button>
  );
};

export default TTSButton;
