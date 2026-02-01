import React, { useState } from 'react';
import { useLanguage, TranslatedText } from '../contexts/LanguageContext';
import STTButton from './STTButton';

export type SurveyMode = 'sentiment' | 'statistical' | 'balanced';

interface SurveyModeSelectorProps {
  selectedMode: SurveyMode;
  onModeChange: (mode: SurveyMode) => void;
}

const SurveyModeSelector: React.FC<SurveyModeSelectorProps> = ({ selectedMode, onModeChange }) => {
  const { t } = useLanguage();
  const [showInfo, setShowInfo] = useState(false);

  // Handle voice commands for mode selection
  const handleVoiceCommand = (transcript: string) => {
    const lowerTranscript = transcript.toLowerCase();

    // Check for mode selection commands
    if (lowerTranscript.includes('sentiment') ||
        lowerTranscript.includes('emotion') ||
        lowerTranscript.includes('feeling')) {
      onModeChange('sentiment');
    } else if (lowerTranscript.includes('statistical') ||
               lowerTranscript.includes('statistic') ||
               lowerTranscript.includes('quantitative') ||
               lowerTranscript.includes('data') ||
               lowerTranscript.includes('metric')) {
      onModeChange('statistical');
    } else if (lowerTranscript.includes('balanced') ||
               lowerTranscript.includes('both') ||
               lowerTranscript.includes('mixed') ||
               lowerTranscript.includes('comprehensive')) {
      onModeChange('balanced');
    }
  };

  const modes = [
    {
      id: 'sentiment' as SurveyMode,
      icon: '💬',
      title: 'Sentiment Analysis',
      description: 'Optimized for capturing emotions, opinions, and feelings',
      optimizedFor: [
        'Emotion-focused questions',
        'Open-ended text fields',
        'Satisfaction scales',
        'NPS-style ratings'
      ],
      bestFor: [
        'Customer feedback',
        'Employee satisfaction',
        'Product reviews',
        'Service quality'
      ],
      color: 'sentiment'
    },
    {
      id: 'statistical' as SurveyMode,
      icon: '📊',
      title: 'Statistical Analysis',
      description: 'Designed for quantitative data and measurable metrics',
      optimizedFor: [
        'Numerical inputs',
        'Categorical data',
        'Demographic segments',
        'Time-series data'
      ],
      bestFor: [
        'Market research',
        'Performance metrics',
        'Sales data',
        'Usage analytics'
      ],
      color: 'statistical'
    },
    {
      id: 'balanced' as SurveyMode,
      icon: '⚖️',
      title: 'Balanced Approach',
      description: 'Combines both sentiment and statistical questions',
      optimizedFor: [
        'Mixed question types',
        'Comprehensive insights',
        'Flexible analysis',
        'Broader data collection'
      ],
      bestFor: [
        'General surveys',
        'Product feedback',
        'User research',
        'Event feedback'
      ],
      color: 'balanced'
    }
  ];

  return (
    <div className="survey-mode-selector-container">
      <div className="mode-header">
        <h2 className="mode-title">
          <span className="crown-icon">👑</span> AI Question Generation Mode
        </h2>
        <button
          className="info-button"
          onClick={() => setShowInfo(!showInfo)}
          title="Learn more about generation modes"
        >
          ℹ️
        </button>
      </div>

      {showInfo && (
        <div className="mode-info-panel">
          <p>
            <strong>Tip:</strong> Use voice commands to select a mode! Try saying "Select sentiment analysis"
            or "Choose balanced approach" using the microphone button below.
          </p>
        </div>
      )}

      <div className="mode-voice-selector">
        <STTButton
          onTranscript={handleVoiceCommand}
          size="medium"
          variant="primary"
        />
        <span className="voice-hint">
          <TranslatedText context="ui">Say "Select [mode name]" to choose a mode</TranslatedText>
        </span>
      </div>

      <div className="mode-cards-grid">
        {modes.map((mode) => (
          <div
            key={mode.id}
            className={`mode-card ${mode.color} ${selectedMode === mode.id ? 'selected' : ''}`}
            onClick={() => onModeChange(mode.id)}
          >
            {selectedMode === mode.id && (
              <div className="selected-badge">
                ✓ Selected
              </div>
            )}

            <div className="mode-card-header">
              <div className="mode-icon">{mode.icon}</div>
              <h3 className="mode-card-title">{mode.title}</h3>
            </div>

            <p className="mode-description">{mode.description}</p>

            <div className="mode-features">
              <div className="feature-section">
                <div className="feature-label">✓ Optimized for:</div>
                <ul className="feature-list">
                  {mode.optimizedFor.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="feature-section">
                <div className="feature-label">⭐ Best for:</div>
                <div className="best-for-tags">
                  {mode.bestFor.map((tag, idx) => (
                    <span key={idx} className="best-for-tag">{tag}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {selectedMode && (
        <div className="mode-preview-section">
          <h3 className="preview-title">
            Preview: Sample Questions for {modes.find(m => m.id === selectedMode)?.title}
          </h3>
          <div className="preview-questions">
            {selectedMode === 'sentiment' && (
              <>
                <div className="preview-question">
                  <span className="question-type-badge text">Text</span>
                  <span className="question-text">How do you feel about our service?</span>
                </div>
                <div className="preview-question">
                  <span className="question-type-badge scale">Scale</span>
                  <span className="question-text">Rate your satisfaction (1-5)</span>
                </div>
                <div className="preview-question">
                  <span className="question-type-badge textarea">Textarea</span>
                  <span className="question-text">What could we improve?</span>
                </div>
              </>
            )}
            {selectedMode === 'statistical' && (
              <>
                <div className="preview-question">
                  <span className="question-type-badge number">Number</span>
                  <span className="question-text">How many times per week do you use our product?</span>
                </div>
                <div className="preview-question">
                  <span className="question-type-badge select">Select</span>
                  <span className="question-text">Which age group do you belong to?</span>
                </div>
                <div className="preview-question">
                  <span className="question-type-badge radio">Radio</span>
                  <span className="question-text">What is your primary use case?</span>
                </div>
              </>
            )}
            {selectedMode === 'balanced' && (
              <>
                <div className="preview-question">
                  <span className="question-type-badge scale">Scale</span>
                  <span className="question-text">Rate your satisfaction (1-5)</span>
                </div>
                <div className="preview-question">
                  <span className="question-type-badge number">Number</span>
                  <span className="question-text">Years of experience in your field</span>
                </div>
                <div className="preview-question">
                  <span className="question-type-badge text">Text</span>
                  <span className="question-text">What improvements would you suggest?</span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SurveyModeSelector;
