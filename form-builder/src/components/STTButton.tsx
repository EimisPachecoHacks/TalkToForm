import React, { useState, useEffect } from 'react';
import { speechToTextService, STTOptions } from '../services/speechToTextService';

interface STTButtonProps {
  onTranscript: (transcript: string) => void;
  size?: 'small' | 'medium' | 'large';
  variant?: 'minimal' | 'primary' | 'secondary';
  language?: string;
  disabled?: boolean;
}

type RecordingState = 'idle' | 'recording' | 'processing' | 'error' | 'disabled';

const STTButton: React.FC<STTButtonProps> = ({ 
  onTranscript, 
  size = 'medium', 
  variant = 'primary',
  language = 'en-US',
  disabled = false 
}) => {
  const [state, setState] = useState<RecordingState>('idle');
  const [errorMessage, setErrorMessage] = useState<string>('');

  // Check browser support on mount
  useEffect(() => {
    if (!speechToTextService.constructor.isSupported()) {
      setState('disabled');
      setErrorMessage('Speech recognition not supported in this browser');
    }
  }, []);

  const handleClick = async () => {
    if (disabled || state === 'disabled' || state === 'processing') {
      return;
    }

    if (state === 'idle') {
      // Start recording
      setState('recording');
      setErrorMessage('');
      
      const started = await speechToTextService.startRecording({ language });
      
      if (!started) {
        setState('error');
        setErrorMessage('Failed to start recording. Please check microphone permissions.');
        setTimeout(() => setState('idle'), 3000);
      }
    } else if (state === 'recording') {
      // Stop recording and process
      setState('processing');
      
      const result = await speechToTextService.stopRecording({ language });
      
      if (result.success && result.transcript) {
        onTranscript(result.transcript);
        setState('idle');
      } else {
        setState('error');
        setErrorMessage(result.error || 'Speech recognition failed');
        setTimeout(() => setState('idle'), 3000);
      }
    }
  };

  const getIcon = () => {
    switch (state) {
      case 'recording':
        return '⏹️';
      case 'processing':
        return '⏳';
      case 'error':
        return '❌';
      case 'disabled':
        return '🎤';
      default:
        return '🎤';
    }
  };

  const getStatusText = () => {
    switch (state) {
      case 'recording':
        return 'Listening...';
      case 'processing':
        return 'Processing...';
      case 'error':
        return errorMessage;
      case 'disabled':
        return 'Not supported';
      default:
        return 'Click to speak';
    }
  };

  const buttonClasses = [
    'stt-button',
    `stt-button-${size}`,
    `stt-button-${variant}`,
    `stt-button-${state}`
  ].join(' ');

  return (
    <div className="stt-container">
      <button
        className={buttonClasses}
        onClick={handleClick}
        disabled={disabled || state === 'disabled' || state === 'processing'}
        title={getStatusText()}
      >
        <span className="stt-icon">{getIcon()}</span>
        {size !== 'small' && (
          <span className="stt-text">{getStatusText()}</span>
        )}
      </button>
      
      {state === 'recording' && (
        <div className="stt-recording-indicator">
          <div className="stt-pulse"></div>
        </div>
      )}
      
      {state === 'error' && size !== 'small' && (
        <div className="stt-error-message">
          {errorMessage}
        </div>
      )}
    </div>
  );
};

export default STTButton;