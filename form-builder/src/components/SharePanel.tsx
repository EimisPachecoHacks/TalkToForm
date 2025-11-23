import React, { useState } from 'react';
import { API_BASE_URL } from '../config/api';

interface SharePanelProps {
  shareUrl: string;
  isPublished: boolean;
  isPublishing: boolean;
  onPublish: () => void;
  analytics?: any;
  formData?: any;
}

const SharePanel: React.FC<SharePanelProps> = ({ 
  shareUrl, 
  isPublished, 
  isPublishing, 
  onPublish, 
  analytics,
  formData 
}) => {
  const [templateName, setTemplateName] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [emailList, setEmailList] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [showEmailForm, setShowEmailForm] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {}
  };

  const saveAsTemplate = () => {
    if (!templateName.trim() || !formData) return;
    
    // Get existing templates from localStorage
    const existingTemplates = JSON.parse(localStorage.getItem('savedTemplates') || '[]');
    
    // Add new template
    const newTemplate = {
      id: Date.now().toString(),
      name: templateName,
      form: formData,
      savedAt: new Date().toISOString()
    };
    
    existingTemplates.push(newTemplate);
    
    // Save back to localStorage
    localStorage.setItem('savedTemplates', JSON.stringify(existingTemplates));
    
    setIsSaved(true);
    console.log('✅ Form saved as template:', templateName);
    
    // Reset after 3 seconds
    setTimeout(() => {
      setIsSaved(false);
      setTemplateName('');
    }, 3000);
  };

  const sendEmails = async () => {
    console.log('🚀 sendEmails function called');
    console.log('📧 Email list:', emailList);
    console.log('🔗 Share URL:', shareUrl);
    
    if (!emailList.trim() || !shareUrl) {
      console.error('❌ Missing email list or share URL');
      return;
    }
    
    setIsSending(true);
    
    try {
      // Parse email list (comma or semicolon separated)
      const emails = emailList.split(/[,;]/).map(email => email.trim()).filter(email => email);
      console.log('📬 Parsed emails:', emails);
      
      // Use AI to generate email content if not provided
      const subject = emailSubject || `Please complete our form: ${formData?.title || 'Survey'}`;
      const message = emailMessage || `Hello,\n\nWe would appreciate if you could take a moment to fill out our form.\n\nClick here to access the form: ${shareUrl}\n\nBest regards,\nThe Team`;
      
      const requestBody = {
        emails,
        subject,
        message,
        formUrl: shareUrl,
        formTitle: formData?.title || 'Form',
        formDescription: formData?.description || ''
      };
      
      console.log('📤 Sending request to backend:', requestBody);
      
      // Send to backend
      const response = await fetch(`${API_BASE_URL}/send-emails`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
      
      console.log('📨 Response status:', response.status);
      
      if (response.ok) {
        const responseData = await response.json();
        console.log('✅ Response data:', responseData);
        setEmailSent(true);
        console.log('✅ Emails sent successfully to:', emails);
        
        // Reset after 3 seconds
        setTimeout(() => {
          setEmailSent(false);
          setEmailList('');
          setEmailSubject('');
          setEmailMessage('');
          setShowEmailForm(false);
        }, 3000);
      } else {
        const errorData = await response.text();
        console.error('❌ Failed to send emails. Status:', response.status);
        console.error('❌ Error response:', errorData);
      }
    } catch (error) {
      console.error('❌ Exception in sendEmails:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="share-panel">
      {!isPublished ? (
        <div className="publish-section">
          <div className="publish-card">
            <h2>🚀 Publish Your Form</h2>
            <p>Use IBM watsonx Orchestrate to publish your form and start collecting responses instantly.</p>
            
            <div className="publish-features">
              <div className="feature">✨ Automated distribution workflows</div>
              <div className="feature">📊 Real-time analytics and insights</div>
              <div className="feature">🔔 Automated notifications and follow-ups</div>
              <div className="feature">🌐 Multi-channel publishing (web, email, social)</div>
            </div>
            
            <button 
              onClick={onPublish} 
              disabled={isPublishing}
              className="publish-btn"
            >
              {isPublishing ? (
                <>
                  <span className="spinner"></span>
                  Publishing with watsonx Orchestrate...
                </>
              ) : (
                <>
                  🎭 Publish with watsonx Orchestrate
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="published-section">
          <div className="success-banner">
            <h2>🎉 Form Published Successfully!</h2>
            <p>Your form is now live and powered by IBM watsonx Orchestrate automation.</p>
          </div>

          {analytics && (
            <div className="quick-stats">
              <div className="stat">
                <div className="stat-number">{analytics.total_responses}</div>
                <div className="stat-label">Total Responses</div>
              </div>
              <div className="stat">
                <div className="stat-number">{Math.round(analytics.completion_rate * 100)}%</div>
                <div className="stat-label">Completion Rate</div>
              </div>
              <div className="stat">
                <div className="stat-number">{analytics.recent_responses}</div>
                <div className="stat-label">Recent (24h)</div>
              </div>
            </div>
          )}
          
          <div className="share-row">
            <label className="share-label">Save my form</label>
            <div className="share-inputs">
              <input 
                className="share-input" 
                type="text" 
                placeholder="Template name" 
                value={templateName} 
                onChange={(e) => setTemplateName(e.target.value)} 
              />
              <button 
                type="button" 
                className="share-btn"
                onClick={saveAsTemplate}
                disabled={!templateName.trim() || isSaved}
              >
                {isSaved ? '✅ Saved!' : 'Save as Template'}
              </button>
            </div>
          </div>
          <div className="share-row">
            <label className="share-label">Share your form link to gather submissions</label>
            <div className="share-inputs">
              <input className="share-input" type="text" value={shareUrl} readOnly />
              <button type="button" className="share-btn" onClick={copy}>Copy</button>
            </div>
            <p className="share-note">
              🤖 This form is powered by IBM watsonx Orchestrate for automated response processing
            </p>
          </div>

          {/* Email Sharing Section */}
          <div className="email-share-section">
            <div className="section-header">
              <h3>📧 Share via Email with watsonx.ai</h3>
              <button 
                className="toggle-btn"
                onClick={() => setShowEmailForm(!showEmailForm)}
              >
                {showEmailForm ? '−' : '+'}
              </button>
            </div>
            
            {showEmailForm && (
              <div className="email-form">
                <div className="form-group">
                  <label>Email Recipients</label>
                  <textarea
                    placeholder="Enter email addresses separated by commas&#10;e.g., john@example.com, jane@example.com"
                    value={emailList}
                    onChange={(e) => setEmailList(e.target.value)}
                    rows={3}
                    className="email-textarea"
                  />
                </div>
                
                <div className="form-group">
                  <label>Subject (AI will generate if empty)</label>
                  <input
                    type="text"
                    placeholder="Leave empty for AI-generated subject"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="email-input"
                  />
                </div>
                
                <div className="form-group">
                  <label>Message (AI will personalize if empty)</label>
                  <textarea
                    placeholder="Leave empty for AI-generated personalized message"
                    value={emailMessage}
                    onChange={(e) => setEmailMessage(e.target.value)}
                    rows={4}
                    className="email-textarea"
                  />
                </div>
                
                <button
                  className={`send-email-btn ${emailSent ? 'success' : ''}`}
                  onClick={sendEmails}
                  disabled={!emailList.trim() || isSending}
                >
                  {isSending ? (
                    <>
                      <span className="spinner"></span>
                      Sending with watsonx.ai...
                    </>
                  ) : emailSent ? (
                    '✅ Emails Sent Successfully!'
                  ) : (
                    '🚀 Send Emails with AI'
                  )}
                </button>
                
                <p className="ai-note">
                  🤖 Powered by IBM watsonx.ai - AI will intelligently compose and personalize emails
                </p>
              </div>
            )}
          </div>

          <div className="orchestrate-info">
            <h3>🎭 watsonx Orchestrate Automation</h3>
            <div className="automation-list">
              <div className="automation-item">✅ Response validation and processing</div>
              <div className="automation-item">📈 Real-time analytics updates</div>
              <div className="automation-item">📧 Automated confirmation emails</div>
              <div className="automation-item">🔗 Third-party integration triggers</div>
              <div className="automation-item">🤖 AI-powered sentiment analysis</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SharePanel;
