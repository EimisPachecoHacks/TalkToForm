import React, { useState } from 'react';
import { Question } from '../services/watsonxService';
import TTSButton from './TTSButton';

interface FormCanvasProps {
  title: string;
  description: string;
  questions: Question[];
  currentId: string | null;
  onNext: () => void;
}

const letterForIndex = (i: number): string => String.fromCharCode(65 + i);

const FormCanvas: React.FC<FormCanvasProps> = ({ title, description, questions, currentId, onNext }) => {
  const currentIndex = Math.max(0, questions.findIndex((q) => q.id === currentId));
  const current = questions[currentIndex] ?? questions[0];
  const progress = questions.length ? ((currentIndex + 1) / questions.length) * 100 : 0;
  
  // State for form inputs
  const [formValues, setFormValues] = useState<Record<string, string>>({});

  const renderField = (q: Question) => {
    const value = formValues[q.id] || '';
    
    switch (q.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'date':
        return (
          <div className="input-with-stt">
            <input 
              className="fc-input" 
              type={q.type} 
              placeholder={q.placeholder || q.label} 
              required={q.required}
              value={value}
              onChange={(e) => setFormValues(prev => ({ ...prev, [q.id]: e.target.value }))}
            />
          </div>
        );
      case 'textarea':
        return (
          <div className="input-with-stt">
            <textarea 
              className="fc-input" 
              rows={4} 
              placeholder={q.placeholder || q.label} 
              required={q.required}
              value={value}
              onChange={(e) => setFormValues(prev => ({ ...prev, [q.id]: e.target.value }))}
            />
          </div>
        );
      case 'select':
        return (
          <select className="fc-input" required={q.required}>
            {(q.options || []).map((opt, i) => (
              <option key={i} value={opt}>{opt}</option>
            ))}
          </select>
        );
      case 'radio':
        return (
          <div className="fc-options">

            {(q.options || []).map((opt, i) => (
              <label key={i} className="fc-option">
                <span className="fc-badge">{letterForIndex(i)}</span>
                <input 
                  type="radio" 
                  name={q.id} 
                  value={opt}
                  checked={formValues[q.id] === opt}
                  onChange={(e) => setFormValues(prev => ({ ...prev, [q.id]: e.target.value }))}
                />
                <span>{opt}</span>
              </label>
            ))}
            {formValues[q.id] && !q.options?.includes(formValues[q.id]) && (
              <div className="voice-custom-option">
                <span className="fc-badge">🎤</span>
                <span>Voice input: "{formValues[q.id]}"</span>
              </div>
            )}
          </div>
        );
      case 'checkbox':
        return (
          <div className="fc-options">
            {(q.options || [q.label]).map((opt, i) => (
              <label key={i} className="fc-option">
                <input type="checkbox" name={q.id} value={opt} />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        );
      default:
        return <input className="fc-input" type="text" placeholder={q.placeholder || q.label} required={q.required} />;
    }
  };

  return (
    <section className="canvas">
      <div className="progress"><div className="bar" style={{ width: `${progress}%` }} /></div>
      <header className="canvas-header">
        <div className="question-header">
          <h2>{title}</h2>
          <TTSButton 
            formIntro={{ title, description }} 
            size="small" 
            className="form-header-tts"
          />
        </div>
        <p>{description}</p>
      </header>
      {current && (
        <div className="canvas-card">
          <div className="question-header">
            <div className="question-text">
              Q{currentIndex + 1}. {current.label}{current.required ? ' *' : ''}
            </div>
            <TTSButton 
              question={current} 
              size="small"
            />
          </div>
          <div className="question-field">
            {renderField(current)}
          </div>
          <button type="button" className="next-btn" onClick={onNext}>Next</button>
        </div>
      )}
    </section>
  );
};

export default FormCanvas;


