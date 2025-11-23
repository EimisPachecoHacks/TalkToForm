import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const API_BASE_URL = import.meta.env.PROD ? '/api' : 'http://localhost:8000/api';

interface Question {
  id: string;
  type: string;
  label: string;
  required: boolean;
  options?: string[];
}

interface Form {
  title: string;
  description: string;
  questions: Question[];
}

const FormViewer: React.FC = () => {
  const { formId } = useParams<{ formId: string }>();
  const [form, setForm] = useState<Form | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<{ [key: string]: any }>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchForm = async () => {
      try {
        console.log('📋 Fetching form:', formId);
        const response = await axios.get(`${API_BASE_URL}/form/${formId}`);
        console.log('✅ Form loaded:', response.data);

        if (response.data.success) {
          setForm(response.data.form);
        } else {
          setError('Form not found');
        }
      } catch (err: any) {
        console.error('❌ Error loading form:', err);
        setError(err.response?.data?.error || 'Failed to load form');
      } finally {
        setLoading(false);
      }
    };

    if (formId) {
      fetchForm();
    }
  }, [formId]);

  const handleInputChange = (questionId: string, value: any) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      console.log('📤 Submitting response...');
      const response = await axios.post(`${API_BASE_URL}/submit-response/${formId}`, {
        answers
      });

      console.log('✅ Response submitted:', response.data);
      setSubmitted(true);
    } catch (err: any) {
      console.error('❌ Error submitting response:', err);
      alert('Failed to submit response: ' + (err.response?.data?.error || err.message));
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestion = (question: Question) => {
    const value = answers[question.id] || '';

    switch (question.type) {
      case 'text':
      case 'email':
      case 'number':
      case 'date':
        return (
          <input
            type={question.type}
            value={value}
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            required={question.required}
            className="form-input"
          />
        );

      case 'textarea':
        return (
          <textarea
            value={value}
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            required={question.required}
            className="form-textarea"
            rows={4}
          />
        );

      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleInputChange(question.id, e.target.value)}
            required={question.required}
            className="form-select"
          >
            <option value="">Select an option...</option>
            {question.options?.map((option, index) => (
              <option key={index} value={option}>{option}</option>
            ))}
          </select>
        );

      case 'radio':
        return (
          <div className="radio-group">
            {question.options?.map((option, index) => (
              <label key={index} className="radio-label">
                <input
                  type="radio"
                  name={question.id}
                  value={option}
                  checked={value === option}
                  onChange={(e) => handleInputChange(question.id, e.target.value)}
                  required={question.required}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case 'checkbox':
        return (
          <div className="checkbox-group">
            {question.options?.map((option, index) => (
              <label key={index} className="checkbox-label">
                <input
                  type="checkbox"
                  value={option}
                  checked={Array.isArray(value) && value.includes(option)}
                  onChange={(e) => {
                    const currentValue = Array.isArray(value) ? value : [];
                    if (e.target.checked) {
                      handleInputChange(question.id, [...currentValue, option]);
                    } else {
                      handleInputChange(question.id, currentValue.filter((v: string) => v !== option));
                    }
                  }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      default:
        return <input type="text" className="form-input" />;
    }
  };

  if (loading) {
    return (
      <div className="form-viewer-container">
        <div className="loading">Loading form...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="form-viewer-container">
        <div className="error-message">
          <h2>❌ Error</h2>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="form-viewer-container">
        <div className="success-message">
          <h2>✅ Thank you!</h2>
          <p>Your response has been submitted successfully.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="form-viewer-container">
      <div className="form-viewer-card">
        <header className="form-header">
          <h1>{form?.title}</h1>
          {form?.description && <p className="form-description">{form.description}</p>}
        </header>

        <form onSubmit={handleSubmit} className="form-content">
          {form?.questions.map((question, index) => (
            <div key={question.id} className="question-container">
              <label className="question-label">
                {index + 1}. {question.label}
                {question.required && <span className="required">*</span>}
              </label>
              {renderQuestion(question)}
            </div>
          ))}

          <div className="form-actions">
            <button
              type="submit"
              className="submit-button"
              disabled={submitting}
            >
              {submitting ? 'Submitting...' : 'Submit Response'}
            </button>
          </div>
        </form>
      </div>

      <style>{`
        .form-viewer-container {
          min-height: 100vh;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 2rem;
          display: flex;
          justify-content: center;
          align-items: center;
        }

        .form-viewer-card {
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          max-width: 800px;
          width: 100%;
          padding: 3rem;
        }

        .form-header {
          margin-bottom: 2rem;
          border-bottom: 2px solid #f0f0f0;
          padding-bottom: 1.5rem;
        }

        .form-header h1 {
          font-size: 2rem;
          color: #333;
          margin: 0 0 0.5rem 0;
        }

        .form-description {
          color: #666;
          font-size: 1rem;
          margin: 0;
        }

        .question-container {
          margin-bottom: 2rem;
        }

        .question-label {
          display: block;
          font-weight: 600;
          color: #333;
          margin-bottom: 0.75rem;
          font-size: 1.1rem;
        }

        .required {
          color: #e74c3c;
          margin-left: 0.25rem;
        }

        .form-input,
        .form-textarea,
        .form-select {
          width: 100%;
          padding: 0.75rem;
          border: 2px solid #e0e0e0;
          border-radius: 8px;
          font-size: 1rem;
          transition: border-color 0.3s;
        }

        .form-input:focus,
        .form-textarea:focus,
        .form-select:focus {
          outline: none;
          border-color: #667eea;
        }

        .radio-group,
        .checkbox-group {
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .radio-label,
        .checkbox-label {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          cursor: pointer;
          padding: 0.5rem;
          border-radius: 4px;
          transition: background-color 0.2s;
        }

        .radio-label:hover,
        .checkbox-label:hover {
          background-color: #f5f5f5;
        }

        .radio-label input,
        .checkbox-label input {
          cursor: pointer;
        }

        .form-actions {
          margin-top: 2rem;
          padding-top: 2rem;
          border-top: 2px solid #f0f0f0;
        }

        .submit-button {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          padding: 1rem 2rem;
          font-size: 1.1rem;
          font-weight: 600;
          border-radius: 8px;
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
          width: 100%;
        }

        .submit-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 16px rgba(102, 126, 234, 0.4);
        }

        .submit-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .loading,
        .error-message,
        .success-message {
          text-align: center;
          padding: 3rem;
          background: white;
          border-radius: 12px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
        }

        .error-message h2 {
          color: #e74c3c;
        }

        .success-message h2 {
          color: #27ae60;
        }
      `}</style>
    </div>
  );
};

export default FormViewer;
