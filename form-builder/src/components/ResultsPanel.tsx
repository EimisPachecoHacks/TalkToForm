import React from 'react';

interface ResultsPanelProps {
  submissions: Array<{ 
    id: string; 
    submittedAt?: string;
    answers: Array<{ question: string; answer: string }> 
  }>;
  formTitle?: string;
}

const ResultsPanel: React.FC<ResultsPanelProps> = ({ submissions, formTitle }) => {
  if (!submissions.length) {
    return (
      <div className="results-container">
        {formTitle && (
          <div className="results-form-header">
            <h2>📊 {formTitle} - Results</h2>
            <div className="results-summary">
              <span className="total-responses">Total Responses: 0</span>
            </div>
          </div>
        )}
        <div className="results-empty">No submissions yet.</div>
      </div>
    );
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Unknown date';
    const date = new Date(dateString);
    return date.toLocaleString('en-US', { 
      dateStyle: 'medium', 
      timeStyle: 'short' 
    });
  };

  // Extract email from answers if available
  const getSubmitterEmail = (answers: Array<{ question: string; answer: string }>) => {
    const emailAnswer = answers.find(a => 
      a.question.toLowerCase().includes('email') || 
      a.question.toLowerCase() === 'email address'
    );
    return emailAnswer?.answer || 'Anonymous';
  };

  // Extract name from answers if available
  const getSubmitterName = (answers: Array<{ question: string; answer: string }>) => {
    const nameAnswer = answers.find(a => 
      a.question.toLowerCase().includes('name') && 
      !a.question.toLowerCase().includes('company') &&
      !a.question.toLowerCase().includes('contact')
    );
    return nameAnswer?.answer || '';
  };

  return (
    <div className="results-container">
      {formTitle && (
        <div className="results-form-header">
          <h2>📊 {formTitle} - Results</h2>
          <div className="results-summary">
            <span className="total-responses">Total Responses: {submissions.length}</span>
            <span className="export-btn">📥 Export to CSV</span>
          </div>
        </div>
      )}
      <div className="results-panel">
        {submissions.map((s, index) => {
          const submitterName = getSubmitterName(s.answers);
          const submitterEmail = getSubmitterEmail(s.answers);
          
          return (
          <div key={s.id} className="submission">
            <div className="submission-header">
              <div className="submission-title">
                Submission #{index + 1}
                {submitterName && <span className="submitter-name"> - {submitterName}</span>}
              </div>
              <div className="submission-meta">
                <span className="submission-email">📧 {submitterEmail}</span>
                <span className="submission-date">📅 {formatDate(s.submittedAt)}</span>
              </div>
            </div>
            <div className="submission-table">
              <div className="row header">
                <div className="cell">Question</div>
                <div className="cell">Answer</div>
              </div>
              {s.answers.map((a, i) => (
                <div key={i} className="row">
                  <div className="cell">{a.question}</div>
                  <div className="cell">{a.answer || '(No answer)'}</div>
                </div>
              ))}
            </div>
          </div>
          );
        })}
      </div>
    </div>
  );
};

export default ResultsPanel;


