import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import FormBuilder from './components/FormBuilder';
import FormViewer from './components/FormViewer';
import { LanguageProvider, TranslatedText } from './contexts/LanguageContext';
import LanguageSelector from './components/LanguageSelector';

function App() {
  return (
    <LanguageProvider>
      <Router>
        <Routes>
          {/* Form Builder Route */}
          <Route path="/" element={
            <div className="app">
              <div className="app-container">
                <header className="app-header">
                  <div className="header-content">
                    <div className="logo-section">
                      <h1>🚀 Prompt2Form</h1>
                      <span className="subtitle">
                        <TranslatedText context="ui">AI-Powered Form Builder</TranslatedText>
                      </span>
                    </div>
                    <div className="header-actions">
                      <LanguageSelector variant="compact" showFlags={true} />
                      <div className="hackathon-badge">
                        <span>IBM watsonx Hackathon 2025</span>
                      </div>
                    </div>
                  </div>
                </header>

                <main className="app-main">
                  <FormBuilder />
                </main>

                <footer className="app-footer">
                  <p>
                    <TranslatedText context="ui">Powered by IBM watsonx.ai & watsonx Orchestrate</TranslatedText>
                  </p>
                </footer>
              </div>
            </div>
          } />

          {/* Form Viewer Route */}
          <Route path="/form/:formId" element={<FormViewer />} />
        </Routes>
      </Router>
    </LanguageProvider>
  );
}

export default App;