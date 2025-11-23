import React, { useState, useEffect } from 'react';
import { FormStructure } from '../services/watsonxService';

interface SavedTemplate {
  id: string;
  name: string;
  form: FormStructure;
  savedAt: string;
}

interface TemplatesPanelProps {
  onLoadTemplate: (form: FormStructure) => void;
}

const TemplatesPanel: React.FC<TemplatesPanelProps> = ({ onLoadTemplate }) => {
  const [templates, setTemplates] = useState<SavedTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<SavedTemplate | null>(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = () => {
    const saved = localStorage.getItem('savedTemplates');
    if (saved) {
      try {
        const parsedTemplates = JSON.parse(saved);
        setTemplates(parsedTemplates);
      } catch (error) {
        console.error('Error loading templates:', error);
      }
    }
  };

  const deleteTemplate = (id: string) => {
    const updatedTemplates = templates.filter(t => t.id !== id);
    localStorage.setItem('savedTemplates', JSON.stringify(updatedTemplates));
    setTemplates(updatedTemplates);
    if (selectedTemplate?.id === id) {
      setSelectedTemplate(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="templates-panel">
      <div className="templates-header">
        <h2>📚 My Saved Templates</h2>
        <p>Load and manage your saved form templates</p>
      </div>

      {templates.length === 0 ? (
        <div className="no-templates">
          <div className="empty-state">
            <div className="empty-icon">📭</div>
            <h3>No Templates Yet</h3>
            <p>Save your forms as templates from the Share tab after publishing</p>
          </div>
        </div>
      ) : (
        <div className="templates-grid">
          {templates.map((template) => (
            <div 
              key={template.id} 
              className={`template-card ${selectedTemplate?.id === template.id ? 'selected' : ''}`}
              onClick={() => setSelectedTemplate(template)}
            >
              <div className="template-header">
                <h3>{template.name}</h3>
                <button 
                  className="delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm(`Delete template "${template.name}"?`)) {
                      deleteTemplate(template.id);
                    }
                  }}
                  title="Delete template"
                >
                  🗑️
                </button>
              </div>
              <div className="template-info">
                <div className="template-meta">
                  <span className="template-title">{template.form.title}</span>
                  <span className="template-questions">{template.form.questions.length} questions</span>
                </div>
                <div className="template-date">
                  Saved: {formatDate(template.savedAt)}
                </div>
              </div>
              {selectedTemplate?.id === template.id && (
                <div className="template-actions">
                  <button 
                    className="load-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onLoadTemplate(template.form);
                    }}
                  >
                    📂 Load Template
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedTemplate && (
        <div className="template-preview">
          <h3>Preview: {selectedTemplate.form.title}</h3>
          <p className="template-description">{selectedTemplate.form.description}</p>
          <div className="questions-preview">
            <h4>Questions:</h4>
            <ul>
              {selectedTemplate.form.questions.map((q, idx) => (
                <li key={q.id}>
                  <span className="question-number">{idx + 1}.</span>
                  <span className="question-label">{q.label}</span>
                  <span className="question-type">({q.type})</span>
                  {q.required && <span className="required-badge">Required</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplatesPanel;