import React, { useState } from 'react';
import { FormStructure } from '../services/watsonxService';

interface DesignPanelProps {
  form: FormStructure;
  onUpdate: (form: FormStructure) => void;
}

interface ThemeSettings {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  fontSize: string;
  borderRadius: string;
  buttonStyle: 'solid' | 'outline' | 'gradient';
  layout: 'single' | 'multi' | 'wizard';
}

const DesignPanel: React.FC<DesignPanelProps> = ({ form, onUpdate }) => {
  const [theme, setTheme] = useState<ThemeSettings>({
    primaryColor: '#667eea',
    secondaryColor: '#48bb78',
    fontFamily: 'Inter',
    fontSize: '16px',
    borderRadius: '8px',
    buttonStyle: 'solid',
    layout: 'single'
  });

  const [activeSection, setActiveSection] = useState<'theme' | 'branding' | 'layout'>('theme');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [themeApplied, setThemeApplied] = useState(false);

  const fontOptions = [
    'Inter',
    'Roboto',
    'Open Sans',
    'Lato',
    'Montserrat',
    'Poppins',
    'Raleway',
    'Playfair Display',
    'IBM Plex Sans'
  ];

  const updateTheme = (key: keyof ThemeSettings, value: any) => {
    setTheme(prev => ({ ...prev, [key]: value }));
    setThemeApplied(false); // Reset applied state when theme changes
  };

  const previewTheme = () => {
    if (isPreviewMode) {
      // Revert to default theme
      document.documentElement.style.removeProperty('--primary-color');
      document.documentElement.style.removeProperty('--secondary-color');
      document.documentElement.style.removeProperty('--font-family');
      document.documentElement.style.removeProperty('--font-size');
      document.documentElement.style.removeProperty('--border-radius');
      setIsPreviewMode(false);
    } else {
      // Apply preview
      document.documentElement.style.setProperty('--primary-color', theme.primaryColor);
      document.documentElement.style.setProperty('--secondary-color', theme.secondaryColor);
      document.documentElement.style.setProperty('--font-family', theme.fontFamily);
      document.documentElement.style.setProperty('--font-size', theme.fontSize);
      document.documentElement.style.setProperty('--border-radius', theme.borderRadius);
      setIsPreviewMode(true);
    }
  };

  const applyTheme = () => {
    // Apply theme permanently
    document.documentElement.style.setProperty('--primary-color', theme.primaryColor);
    document.documentElement.style.setProperty('--secondary-color', theme.secondaryColor);
    document.documentElement.style.setProperty('--font-family', `'${theme.fontFamily}', sans-serif`);
    document.documentElement.style.setProperty('--font-size', theme.fontSize);
    document.documentElement.style.setProperty('--border-radius', theme.borderRadius);
    
    // Apply button styles
    const buttons = document.querySelectorAll('button, .btn');
    buttons.forEach(btn => {
      if (theme.buttonStyle === 'outline') {
        btn.classList.add('btn-outline');
        btn.classList.remove('btn-gradient');
      } else if (theme.buttonStyle === 'gradient') {
        btn.classList.add('btn-gradient');
        btn.classList.remove('btn-outline');
      } else {
        btn.classList.remove('btn-outline', 'btn-gradient');
      }
    });

    setThemeApplied(true);
    setIsPreviewMode(false);
    
    // Show success message
    setTimeout(() => {
      setThemeApplied(false);
    }, 3000);
    
    console.log('✅ Theme applied successfully:', theme);
  };

  return (
    <div className="design-panel">
      <div className="design-header">
        <h2>🎨 Design Your Form</h2>
        <p>Customize the look and feel of your form</p>
      </div>

      <div className="design-sections">
        <div className="section-tabs">
          <button 
            className={`section-tab ${activeSection === 'theme' ? 'active' : ''}`}
            onClick={() => setActiveSection('theme')}
          >
            🎨 Theme
          </button>
          <button 
            className={`section-tab ${activeSection === 'branding' ? 'active' : ''}`}
            onClick={() => setActiveSection('branding')}
          >
            🏢 Branding
          </button>
          <button 
            className={`section-tab ${activeSection === 'layout' ? 'active' : ''}`}
            onClick={() => setActiveSection('layout')}
          >
            📐 Layout
          </button>
        </div>

        {activeSection === 'theme' && (
          <div className="design-section">
            <h3>Color Scheme</h3>
            <div className="design-controls">
              <div className="control-group">
                <label>Primary Color</label>
                <div className="color-input-group">
                  <input 
                    type="color" 
                    value={theme.primaryColor}
                    onChange={(e) => updateTheme('primaryColor', e.target.value)}
                  />
                  <input 
                    type="text" 
                    value={theme.primaryColor}
                    onChange={(e) => updateTheme('primaryColor', e.target.value)}
                    placeholder="#667eea"
                  />
                </div>
              </div>

              <div className="control-group">
                <label>Secondary Color</label>
                <div className="color-input-group">
                  <input 
                    type="color" 
                    value={theme.secondaryColor}
                    onChange={(e) => updateTheme('secondaryColor', e.target.value)}
                  />
                  <input 
                    type="text" 
                    value={theme.secondaryColor}
                    onChange={(e) => updateTheme('secondaryColor', e.target.value)}
                    placeholder="#48bb78"
                  />
                </div>
              </div>

              <div className="control-group">
                <label>Font Family</label>
                <select 
                  value={theme.fontFamily}
                  onChange={(e) => updateTheme('fontFamily', e.target.value)}
                >
                  {fontOptions.map(font => (
                    <option key={font} value={font}>{font}</option>
                  ))}
                </select>
              </div>

              <div className="control-group">
                <label>Base Font Size</label>
                <select 
                  value={theme.fontSize}
                  onChange={(e) => updateTheme('fontSize', e.target.value)}
                >
                  <option value="14px">Small (14px)</option>
                  <option value="16px">Medium (16px)</option>
                  <option value="18px">Large (18px)</option>
                  <option value="20px">Extra Large (20px)</option>
                </select>
              </div>

              <div className="control-group">
                <label>Border Radius</label>
                <select 
                  value={theme.borderRadius}
                  onChange={(e) => updateTheme('borderRadius', e.target.value)}
                >
                  <option value="0px">Square</option>
                  <option value="4px">Slightly Rounded</option>
                  <option value="8px">Rounded</option>
                  <option value="12px">Very Rounded</option>
                  <option value="20px">Pills</option>
                </select>
              </div>

              <div className="control-group">
                <label>Button Style</label>
                <div className="button-style-options">
                  <button 
                    className={`style-option ${theme.buttonStyle === 'solid' ? 'active' : ''}`}
                    onClick={() => updateTheme('buttonStyle', 'solid')}
                  >
                    Solid
                  </button>
                  <button 
                    className={`style-option ${theme.buttonStyle === 'outline' ? 'active' : ''}`}
                    onClick={() => updateTheme('buttonStyle', 'outline')}
                  >
                    Outline
                  </button>
                  <button 
                    className={`style-option ${theme.buttonStyle === 'gradient' ? 'active' : ''}`}
                    onClick={() => updateTheme('buttonStyle', 'gradient')}
                  >
                    Gradient
                  </button>
                </div>
              </div>
            </div>

            <div className="preset-themes">
              <h4>Quick Themes</h4>
              <div className="theme-grid">
                <button 
                  className="theme-preset modern"
                  onClick={() => setTheme({
                    primaryColor: '#667eea',
                    secondaryColor: '#48bb78',
                    fontFamily: 'Inter',
                    fontSize: '16px',
                    borderRadius: '8px',
                    buttonStyle: 'solid',
                    layout: 'single'
                  })}
                >
                  <div className="theme-preview">
                    <div className="preview-colors">
                      <span style={{ background: '#667eea' }}></span>
                      <span style={{ background: '#48bb78' }}></span>
                    </div>
                    <span>Modern</span>
                  </div>
                </button>

                <button 
                  className="theme-preset corporate"
                  onClick={() => setTheme({
                    primaryColor: '#2c5282',
                    secondaryColor: '#718096',
                    fontFamily: 'IBM Plex Sans',
                    fontSize: '16px',
                    borderRadius: '4px',
                    buttonStyle: 'solid',
                    layout: 'single'
                  })}
                >
                  <div className="theme-preview">
                    <div className="preview-colors">
                      <span style={{ background: '#2c5282' }}></span>
                      <span style={{ background: '#718096' }}></span>
                    </div>
                    <span>Corporate</span>
                  </div>
                </button>

                <button 
                  className="theme-preset playful"
                  onClick={() => setTheme({
                    primaryColor: '#f56565',
                    secondaryColor: '#ed8936',
                    fontFamily: 'Poppins',
                    fontSize: '18px',
                    borderRadius: '20px',
                    buttonStyle: 'gradient',
                    layout: 'single'
                  })}
                >
                  <div className="theme-preview">
                    <div className="preview-colors">
                      <span style={{ background: '#f56565' }}></span>
                      <span style={{ background: '#ed8936' }}></span>
                    </div>
                    <span>Playful</span>
                  </div>
                </button>

                <button 
                  className="theme-preset minimal"
                  onClick={() => setTheme({
                    primaryColor: '#1a202c',
                    secondaryColor: '#a0aec0',
                    fontFamily: 'Roboto',
                    fontSize: '16px',
                    borderRadius: '0px',
                    buttonStyle: 'outline',
                    layout: 'single'
                  })}
                >
                  <div className="theme-preview">
                    <div className="preview-colors">
                      <span style={{ background: '#1a202c' }}></span>
                      <span style={{ background: '#a0aec0' }}></span>
                    </div>
                    <span>Minimal</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'branding' && (
          <div className="design-section">
            <h3>Brand Identity</h3>
            <div className="design-controls">
              <div className="control-group">
                <label>Company Logo</label>
                <div className="logo-upload">
                  <button className="upload-btn">
                    📁 Upload Logo
                  </button>
                  <span className="upload-hint">PNG, JPG, SVG (max 2MB)</span>
                </div>
              </div>

              <div className="control-group">
                <label>Header Banner</label>
                <div className="banner-upload">
                  <button className="upload-btn">
                    🖼️ Upload Banner
                  </button>
                  <span className="upload-hint">Recommended: 1200x300px</span>
                </div>
              </div>

              <div className="control-group">
                <label>Footer Text</label>
                <textarea 
                  placeholder="© 2024 Your Company. All rights reserved."
                  rows={3}
                />
              </div>

              <div className="control-group">
                <label>Privacy Policy URL</label>
                <input 
                  type="url" 
                  placeholder="https://yourcompany.com/privacy"
                />
              </div>

              <div className="control-group">
                <label>Terms of Service URL</label>
                <input 
                  type="url" 
                  placeholder="https://yourcompany.com/terms"
                />
              </div>
            </div>
          </div>
        )}

        {activeSection === 'layout' && (
          <div className="design-section">
            <h3>Form Layout</h3>
            <div className="layout-options">
              <div 
                className={`layout-option ${theme.layout === 'single' ? 'active' : ''}`}
                onClick={() => updateTheme('layout', 'single')}
              >
                <div className="layout-icon">📄</div>
                <h4>Single Page</h4>
                <p>All questions on one scrollable page</p>
              </div>

              <div 
                className={`layout-option ${theme.layout === 'multi' ? 'active' : ''}`}
                onClick={() => updateTheme('layout', 'multi')}
              >
                <div className="layout-icon">📑</div>
                <h4>Multi-Step</h4>
                <p>Questions grouped into sections</p>
              </div>

              <div 
                className={`layout-option ${theme.layout === 'wizard' ? 'active' : ''}`}
                onClick={() => updateTheme('layout', 'wizard')}
              >
                <div className="layout-icon">🎯</div>
                <h4>Wizard</h4>
                <p>One question at a time with progress bar</p>
              </div>
            </div>

            <div className="design-controls">
              <div className="control-group">
                <label>Question Spacing</label>
                <select>
                  <option value="compact">Compact</option>
                  <option value="normal">Normal</option>
                  <option value="spacious">Spacious</option>
                </select>
              </div>

              <div className="control-group">
                <label>Field Width</label>
                <select>
                  <option value="full">Full Width</option>
                  <option value="large">Large (75%)</option>
                  <option value="medium">Medium (50%)</option>
                </select>
              </div>

              <div className="control-group">
                <label>Show Progress Bar</label>
                <div className="toggle-switch">
                  <input type="checkbox" id="progress-toggle" />
                  <label htmlFor="progress-toggle"></label>
                </div>
              </div>

              <div className="control-group">
                <label>Show Question Numbers</label>
                <div className="toggle-switch">
                  <input type="checkbox" id="numbers-toggle" defaultChecked />
                  <label htmlFor="numbers-toggle"></label>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="design-actions">
          <button 
            className={`btn-preview ${isPreviewMode ? 'active' : ''}`}
            onClick={previewTheme}
          >
            {isPreviewMode ? '👁️ End Preview' : '👁️ Preview Changes'}
          </button>
          <button 
            className={`btn-apply ${themeApplied ? 'success' : ''}`} 
            onClick={applyTheme}
          >
            {themeApplied ? '✅ Applied!' : '✅ Apply Theme'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DesignPanel;