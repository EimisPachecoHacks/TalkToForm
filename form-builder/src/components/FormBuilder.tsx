import React, { useMemo, useState } from 'react';
import { watsonxService, FormStructure, Question } from '../services/watsonxService';
import { useLanguage, TranslatedText } from '../contexts/LanguageContext';
import Tabs, { StudioTab } from './Tabs';
import Sidebar from './Sidebar';
import FormCanvas from './FormCanvas';
import ResultsPanel from './ResultsPanel';
import SharePanel from './SharePanel';
import TemplatesPanel from './TemplatesPanel';
import DesignPanel from './DesignPanel';
import QuestionEditor from './QuestionEditor';
import STTButton from './STTButton';
import SurveyModeSelector, { SurveyMode } from './SurveyModeSelector';

const FormBuilder: React.FC = () => {
  const { currentLanguage, t } = useLanguage();
  const [prompt, setPrompt] = useState('');
  const [editPrompt, setEditPrompt] = useState(''); // Separate state for edit prompt
  const [generatedForm, setGeneratedForm] = useState<FormStructure | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<StudioTab>('content');
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(null);
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(null);
  const [submissions, setSubmissions] = useState<Array<{ id: string; answers: Array<{ question: string; answer: string }> }>>([]);
  const [publishedFormId, setPublishedFormId] = useState<string | null>(null);
  const [shareUrl, setShareUrl] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [analytics, setAnalytics] = useState<any>(null);
  const [surveyMode, setSurveyMode] = useState<SurveyMode>('balanced');

  // Real form generation using IBM watsonx.ai
  const generateForm = async (userPrompt: string): Promise<FormStructure> => {
    console.log('🔄 generateForm wrapper called with:', userPrompt);
    console.log('📊 Survey mode:', surveyMode);

    // Add survey mode context to the prompt
    let enhancedPrompt = userPrompt;

    if (surveyMode === 'sentiment') {
      enhancedPrompt = `${userPrompt}\n\nOptimize for sentiment analysis: Include emotion-focused questions, open-ended text fields, satisfaction scales, and NPS-style ratings.`;
    } else if (surveyMode === 'statistical') {
      enhancedPrompt = `${userPrompt}\n\nOptimize for statistical analysis: Include numerical inputs, categorical data, demographic segments, and measurable metrics.`;
    } else if (surveyMode === 'balanced') {
      enhancedPrompt = `${userPrompt}\n\nUse a balanced approach: Include a mix of both sentiment (emotions, opinions) and statistical (numbers, categories) question types for comprehensive insights.`;
    }

    console.log('📝 Enhanced prompt:', enhancedPrompt);
    const result = await watsonxService.generateForm(enhancedPrompt);
    console.log('🔄 generateForm wrapper returning:', result);
    return result;
  };

  // Generate form with a specific prompt (for templates)
  const handleGenerateFormWithPrompt = async (specificPrompt: string) => {
    console.log('🚀 handleGenerateFormWithPrompt called with:', specificPrompt);

    if (!specificPrompt.trim()) {
      console.log('❌ Empty prompt, returning');
      return;
    }

    console.log('✅ Valid prompt, proceeding with generation');
    setIsLoading(true);
    setPrompt(specificPrompt); // Update UI to show the prompt

    // Clear any existing form to ensure fresh state
    console.log('🗑️ Clearing existing form state');
    setGeneratedForm(null);
    setCurrentQuestionId(null);
    setEditingQuestionId(null);

    try {
      console.log('📡 Calling generateForm with prompt:', specificPrompt);
      const form = await generateForm(specificPrompt);
      console.log('✅ Form received from backend:', form);
      console.log('📋 Form title:', form.title);
      console.log('📋 Form questions count:', form.questions.length);
      console.log('📋 Form questions:', form.questions.map(q => q.label));

      setGeneratedForm(form);
      setCurrentQuestionId(form.questions[0]?.id ?? null);
      console.log('✅ Form state updated successfully');
    } catch (error) {
      console.error('❌ Error generating form:', error);
    } finally {
      setIsLoading(false);
      console.log('✅ Loading state cleared');
    }
  };

  const handleGenerateForm = async () => {
    console.log('🚀 handleGenerateForm called');
    console.log('📝 Current prompt:', prompt);

    if (!prompt.trim()) {
      console.log('❌ Empty prompt, returning');
      return;
    }

    await handleGenerateFormWithPrompt(prompt);
    // Clear the prompt after successful generation
    setPrompt('');
  };

  const renderQuestion = (question: Question) => {
    const baseProps = {
      id: question.id,
      required: question.required,
      className: "form-input"
    };

    switch (question.type) {
      case 'text':
      case 'email':
      case 'number':
        return <input type={question.type} {...baseProps} />;
      case 'textarea':
        return <textarea {...baseProps} rows={4} />;
      case 'select':
        return (
          <select {...baseProps}>
            <option value="">Select an option</option>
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
                <input type="radio" name={question.id} value={option} />
                {option}
              </label>
            ))}
          </div>
        );
      case 'checkbox':
        return (
          <label className="checkbox-label">
            <input type="checkbox" {...baseProps} />
            {question.label}
          </label>
        );
      default:
        return <input type="text" {...baseProps} />;
    }
  };

  const moveQuestion = (id: string, direction: 'up' | 'down') => {
    if (!generatedForm) return;
    const index = generatedForm.questions.findIndex(q => q.id === id);
    if (index < 0) return;
    const target = direction === 'up' ? index - 1 : index + 1;
    if (target < 0 || target >= generatedForm.questions.length) return;
    const newQs = [...generatedForm.questions];
    const tmp = newQs[index];
    newQs[index] = newQs[target];
    newQs[target] = tmp;
    setGeneratedForm({ ...generatedForm, questions: newQs });
  };

  const addQuestion = async () => {
    if (!generatedForm) return;
    
    console.log('🤖 Using AI to generate a smart question...');
    
    // Create a prompt for AI to generate a relevant question
    const existingQuestions = generatedForm.questions.map(q => q.label).join(', ');
    const aiPrompt = `Based on this "${generatedForm.title}" form with existing questions: [${existingQuestions}], suggest ONE new relevant question that would logically complete this form. Add a question that is missing but would be valuable.`;
    
    try {
      // Show processing state
      setEditingQuestionId('processing');
      
      // Use the edit form service to add a new question
      const editedForm = await watsonxService.editForm(aiPrompt, generatedForm);
      
      // Check if a new question was added
      if (editedForm.questions.length > generatedForm.questions.length) {
        console.log('✅ AI generated a new question successfully');
        setGeneratedForm(editedForm);
        // Select the newly added question
        const newQuestion = editedForm.questions[editedForm.questions.length - 1];
        setCurrentQuestionId(newQuestion.id);
      } else {
        // Fallback if AI didn't add a question
        console.log('⚠️ AI did not add a question, using fallback');
        const newQ: Question = {
          id: `${Date.now()}`,
          type: 'text',
          label: 'Additional Information',
          required: false
        };
        setGeneratedForm({ ...generatedForm, questions: [...generatedForm.questions, newQ] });
      }
      
      setEditingQuestionId(null);
    } catch (error) {
      console.error('❌ Failed to generate question with AI:', error);
      // Fallback to simple question
      const newQ: Question = {
        id: `${Date.now()}`,
        type: 'text',
        label: 'Additional Information',
        required: false
      };
      setGeneratedForm({ ...generatedForm, questions: [...generatedForm.questions, newQ] });
      setEditingQuestionId(null);
    }
  };

  const changeType = (id: string, type: Question['type']) => {
    if (!generatedForm) return;
    const newQs = generatedForm.questions.map(q => q.id === id ? { ...q, type } : q);
    setGeneratedForm({ ...generatedForm, questions: newQs });
  };

  const editQuestion = (id: string) => {
    setEditingQuestionId(id);
  };

  const saveEditedQuestion = (updatedQuestion: Question) => {
    if (!generatedForm) return;
    const newQs = generatedForm.questions.map(q => q.id === updatedQuestion.id ? updatedQuestion : q);
    setGeneratedForm({ ...generatedForm, questions: newQs });
    setEditingQuestionId(null);
  };

  const cancelEdit = () => {
    setEditingQuestionId(null);
  };

  // Publish form using watsonx Orchestrate
  const publishForm = async () => {
    if (!generatedForm) return;
    
    setIsPublishing(true);
    try {
      const result = await watsonxService.publishForm(generatedForm);
      
      if (result.success && result.form_id && result.share_url) {
        setPublishedFormId(result.form_id);
        setShareUrl(result.share_url);
        
        // Don't load analytics for newly created forms - they won't have any data yet
        // Analytics will be available after the first submission
        console.log('📊 Form published - analytics will be available after first submission');
        
        console.log('✅ Form published successfully with watsonx Orchestrate!');
        setActiveTab('share'); // Switch to share tab to show the URL
      } else {
        console.error('❌ Form publishing failed:', result.error);
        alert('Failed to publish form: ' + result.error);
      }
    } catch (error) {
      console.error('❌ Form publishing error:', error);
      alert('Failed to publish form');
    } finally {
      setIsPublishing(false);
    }
  };

  // Load analytics for published form
  const loadAnalytics = async (formId: string) => {
    try {
      const analyticsData = await watsonxService.getAnalytics(formId);
      // Analytics service now returns default values instead of throwing errors
      setAnalytics(analyticsData);
    } catch (error: any) {
      // This should rarely happen now since the service returns defaults
      console.log('📊 Using default analytics for form:', formId);
      setAnalytics({
        total_responses: 0,
        completion_rate: 0,
        recent_responses: 0,
        average_completion_time: 0
      });
    }
  };

  // Load responses for published form
  const loadResponses = async (formId: string) => {
    try {
      const responses = await watsonxService.getResponses(formId);
      // The backend already sends properly formatted data
      // responses already have: { id, answers: [{question, answer}], submittedAt }
      const formattedSubmissions = responses.map((response: any) => ({
        id: response.id,
        submittedAt: response.submittedAt,
        answers: response.answers // Already an array of {question, answer}
      }));
      setSubmissions(formattedSubmissions);
    } catch (error: any) {
      // Only log if it's not a 404 (expected for new forms)
      if (error?.message && !error.message.includes('404') && !error.message.includes('not found')) {
        console.error('Failed to load responses:', error);
      }
      // For new forms, just set empty submissions
      setSubmissions([]);
    }
  };

  // Refresh data when switching to results tab
  const handleTabChange = (tab: StudioTab) => {
    setActiveTab(tab);
    
    // Clear both prompt inputs when changing tabs
    setPrompt('');
    setEditPrompt('');
    
    if (tab === 'results' && publishedFormId) {
      loadResponses(publishedFormId);
      loadAnalytics(publishedFormId);
    }
  };

  // Build context for AI prompting
  const buildFormContext = (): string => {
    if (!generatedForm) return '';
    
    const context = [
      `CURRENT FORM: "${generatedForm.title}"`,
      `DESCRIPTION: "${generatedForm.description}"`,
      '',
      'CURRENT QUESTIONS:'
    ];
    
    generatedForm.questions.forEach((q, index) => {
      const questionNum = index + 1;
      const requiredText = q.required ? ' (required)' : ' (optional)';
      const optionsText = q.options ? ` Options: [${q.options.join(', ')}]` : '';
      const isSelected = currentQuestionId === q.id ? ' ← CURRENTLY SELECTED' : '';
      
      context.push(`${questionNum}. "${q.label}" (${q.type}${requiredText})${optionsText}${isSelected}`);
    });
    
    if (currentQuestionId) {
      const selectedQuestion = generatedForm.questions.find(q => q.id === currentQuestionId);
      if (selectedQuestion) {
        const selectedIndex = generatedForm.questions.findIndex(q => q.id === currentQuestionId) + 1;
        context.push('');
        context.push(`SELECTED QUESTION: Question ${selectedIndex} - "${selectedQuestion.label}"`);
        context.push('When you say "this question" or "the selected question", you mean this one.');
      }
    }
    
    context.push('');
    context.push('You can reference questions by number (e.g., "question 3") or by their content.');
    
    return context.join('\n');
  };

  // Get contextual placeholder text
  const getContextualPlaceholder = (): string => {
    if (!generatedForm) return 'Describe your form (natural language)';
    
    if (currentQuestionId) {
      const selectedQuestion = generatedForm.questions.find(q => q.id === currentQuestionId);
      if (selectedQuestion) {
        // More appropriate suggestions that don't change field types
        const contextualExamples = [
          'make required',
          'make optional',
          'update label text',
          'add help text',
          'change placeholder',
          'add validation',
          'update description',
          'modify default value'
        ];
        return contextualExamples[Math.floor(Math.random() * contextualExamples.length)];
      }
    }
    
    const generalExamples = [
      'Add another option to question 3',
      'Make the email field required',
      'Change question 2 to a dropdown',
      'Remove the last question',
      'Add a new question about phone number',
      'Change "Overall Satisfaction" to "How satisfied are you?"'
    ];
    
    return generalExamples[Math.floor(Math.random() * generalExamples.length)] + '...';
  };

  // Handle contextual editing with AI
  const handleContextualEdit = async () => {
    console.log('🎯 handleContextualEdit called');
    console.log('📝 Edit prompt:', editPrompt);
    console.log('📋 Current form:', generatedForm);
    console.log('🔍 Selected question ID:', currentQuestionId);
    
    if (!generatedForm || !editPrompt.trim()) {
      console.log('❌ No form or empty prompt, returning');
      return;
    }
    
    console.log('✅ Starting to process edit request...');
    
    // Show subtle processing message instead of full loading screen
    setEditingQuestionId('processing'); // Use special ID to show processing state
    
    try {
      const context = buildFormContext();
      console.log('📄 Context built:', context);
      
      // Create a clear, simple edit instruction for the AI
      let finalEditPrompt = '';
      if (currentQuestionId) {
        const selectedQ = generatedForm.questions.find(q => q.id === currentQuestionId);
        const questionIndex = generatedForm.questions.findIndex(q => q.id === currentQuestionId);
        if (selectedQ) {
          // Always include context about which question is selected
          const questionContext = `Question ${questionIndex + 1} ("${selectedQ.label}", type: ${selectedQ.type}, ${selectedQ.required ? 'required' : 'optional'})`;
          
          // Parse user's natural language request
          const userRequest = editPrompt.toLowerCase();
          
          // Handle different types of requests - user doesn't need to say "this question"
          if (userRequest.includes('delete') || userRequest.includes('remove')) {
            // Handle delete command - directly modify the form instead of calling AI
            console.log(`🗑️ Deleting question: ${selectedQ.label}`);
            const newQuestions = generatedForm.questions.filter(q => q.id !== currentQuestionId);
            setGeneratedForm({ ...generatedForm, questions: newQuestions });
            setCurrentQuestionId(newQuestions[0]?.id || null);
            setEditPrompt(''); // Clear the prompt
            setEditingQuestionId(null);
            return; // Exit early, don't call the API
          } else {
            // Let AI handle all natural language requests
            // For vague requests, provide more context about what kind of change would be appropriate
            const isVagueRequest = editPrompt.length < 20 && 
              (editPrompt.includes('change') || editPrompt.includes('modify') || editPrompt.includes('update'));
            
            finalEditPrompt = `
For the selected question: ${questionContext}

User's request: "${editPrompt}"

${isVagueRequest ? `Note: This is a vague request. Since the user selected "${selectedQ.label}" and said "${editPrompt}", 
make an intelligent improvement to this question. Consider:
- If it's a location field, maybe change it to separate city/state fields or add a zip code
- If it's a text field that could be a dropdown, convert it
- If it's missing helpful options, add them
- If the label could be clearer, improve it
- Make the most logical enhancement for this specific question type` : ''}

Instructions:
- Understand the user's intent from their natural language
- For vague requests like "change this", make an intelligent improvement
- Apply the requested change to this specific question only
- Maintain all other questions unchanged
- Use appropriate field types based on context
`;
          }
          
          console.log('🎯 Selected question context:', questionContext);
        }
      } else {
        // No question selected - check if user is trying to delete a specific question by name
        const userRequest = editPrompt.toLowerCase();
        if (userRequest.includes('delete') || userRequest.includes('remove')) {
          // Try to find which question they want to delete
          let questionToDelete = null;
          generatedForm.questions.forEach(q => {
            if (userRequest.includes(q.label.toLowerCase())) {
              questionToDelete = q.id;
              console.log(`🗑️ Found question to delete by name: ${q.label}`);
            }
          });
          
          if (questionToDelete) {
            // Delete the specific question mentioned
            const newQuestions = generatedForm.questions.filter(q => q.id !== questionToDelete);
            setGeneratedForm({ ...generatedForm, questions: newQuestions });
            setCurrentQuestionId(newQuestions[0]?.id || null);
            setEditPrompt(''); // Clear the prompt
            setEditingQuestionId(null);
            return; // Exit early, don't call the API
          }
        }
        
        // No question selected - use the original prompt
        finalEditPrompt = editPrompt;
        console.log('⚠️ No question selected - using full prompt');
      }
      
      console.log('🚀 Sending edit request with specific instruction:', finalEditPrompt);
      console.log('📝 User originally typed:', editPrompt);
      
      // Log the before state
      console.log('📊 BEFORE Edit - Form questions:', generatedForm.questions.map(q => ({
        id: q.id,
        label: q.label,
        type: q.type,
        required: q.required
      })));
      
      const editedForm = await watsonxService.editForm(finalEditPrompt, generatedForm);
      
      console.log('📥 Received edited form:', editedForm);
      
      // Log the after state
      console.log('📊 AFTER Edit - Form questions:', editedForm.questions.map(q => ({
        id: q.id,
        label: q.label,
        type: q.type,
        required: q.required
      })));
      
      // Check if anything actually changed
      const hasChanges = JSON.stringify(generatedForm) !== JSON.stringify(editedForm);
      console.log(hasChanges ? '✅ Changes detected!' : '⚠️ No changes detected - form unchanged');
      
      console.log('🔄 Updating form state...');
      
      setGeneratedForm(editedForm);
      setEditPrompt(''); // Clear the edit prompt after successful edit
      console.log('✅ Form edited successfully with contextual AI!');
      
      // Show success message briefly
      setTimeout(() => {
        setEditingQuestionId('success');
        setTimeout(() => setEditingQuestionId(null), 2000);
      }, 100);
    } catch (error) {
      console.error('❌ Contextual editing failed:', error);
      alert('Failed to process your request. Please try rephrasing.');
      setEditingQuestionId(null); // Clear processing state
    }
  };

  return (
    <div className="form-builder">
      {/* Modern Hero Section */}
      {!generatedForm && !isLoading && (
        <div className="hero-section">
          <div className="hero-content">
            <div className="brand-header">
              <div className="brand-logo">
                <div className="logo-icon">🚀</div>
                <div className="brand-text">
                  <h1 className="brand-title">Prompt2Form</h1>
                  <div className="brand-badge">IBM watsonx Hackathon 2025</div>
                </div>
              </div>
            </div>
            
            <div className="hero-main">
              <h2 className="hero-title">AI-Powered Form Builder</h2>
              <p className="hero-subtitle">
                <TranslatedText context="ui">Transform natural language into beautiful, functional forms instantly.</TranslatedText>{' '}
                <TranslatedText context="ui">Powered by IBM watsonx.ai & watsonx Orchestrate.</TranslatedText>
              </p>
              
              <div className="features-grid">
                <div className="feature-card">
                  <div className="feature-icon">⚡</div>
                  <h3><TranslatedText context="ui">Instant Generation</TranslatedText></h3>
                  <p><TranslatedText context="ui">Describe your form in plain English and watch it come to life</TranslatedText></p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon">🌍</div>
                  <h3><TranslatedText context="ui">Any Language</TranslatedText></h3>
                  <p><TranslatedText context="ui">Create forms in any language with multilingual support</TranslatedText></p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon">🎨</div>
                  <h3><TranslatedText context="ui">Smart Editing</TranslatedText></h3>
                  <p><TranslatedText context="ui">Edit questions using natural language commands</TranslatedText></p>
                </div>
                <div className="feature-card">
                  <div className="feature-icon">📊</div>
                  <h3><TranslatedText context="ui">Live Results</TranslatedText></h3>
                  <p><TranslatedText context="ui">Collect and analyze responses in real-time</TranslatedText></p>
                </div>
              </div>
            </div>

            {/* Survey Mode Selector */}
            <SurveyModeSelector
              selectedMode={surveyMode}
              onModeChange={setSurveyMode}
            />

            <div className="cta-section">
              <div className="prompt-container">
                <div className="prompt-header">
                  <h3>✨ <TranslatedText context="ui">Create Your Form</TranslatedText></h3>
                  <p><TranslatedText context="ui">Describe what you need and let AI do the rest</TranslatedText></p>
                </div>
                <div className="prompt-input-modern">
                  <div className="prompt-input-container">
                    <textarea
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Example: Create a customer feedback form with rating scales, comment boxes, and contact information..."
                      className="modern-textarea"
                      rows={3}
                    />
                    <div className="prompt-voice-input">
                      <STTButton 
                        onTranscript={(transcript) => {
                          // Append to existing prompt or replace if empty
                          if (prompt.trim()) {
                            setPrompt(prompt + ' ' + transcript);
                          } else {
                            setPrompt(transcript);
                          }
                        }}
                        size="medium"
                        variant="primary"
                      />
                      <span className="voice-hint">
                        <TranslatedText context="ui">Speak your form idea</TranslatedText>
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={handleGenerateForm}
                    disabled={!prompt.trim()}
                    className="modern-generate-btn"
                  >
                    <span className="btn-icon">🚀</span>
                    <TranslatedText context="ui">Generate Form</TranslatedText>
                  </button>
                </div>
                
                {/* Quick Start Templates */}
                <div className="quick-templates">
                  <h4>🚀 <TranslatedText context="ui">Quick Start Templates</TranslatedText></h4>
                  <p><TranslatedText context="ui">Click any template to get started instantly</TranslatedText></p>
                  <div className="template-grid">
                    <button
                      className="template-btn"
                      onClick={async () => {
                        console.log('🎯 TEMPLATE CLICKED: Customer Satisfaction');
                        const templatePrompt = "Create a customer satisfaction survey with rating scales from 1-5, comment boxes for feedback, and demographic questions including age, location, and how they heard about us";
                        console.log('📝 Generating form with prompt:', templatePrompt);
                        await handleGenerateFormWithPrompt(templatePrompt);
                      }}
                    >
                      <div className="template-icon">😊</div>
                      <div className="template-title"><TranslatedText context="ui">Customer Satisfaction</TranslatedText></div>
                      <div className="template-desc"><TranslatedText context="ui">Rating scales, feedback, demographics</TranslatedText></div>
                    </button>
                    
                    <button
                      className="template-btn"
                      onClick={async () => {
                        console.log('🎯 TEMPLATE CLICKED: Event Registration');
                        const templatePrompt = "Create an event registration form with attendee information, meal preferences, dietary restrictions, emergency contact, t-shirt size, and special accommodation requests";
                        console.log('📝 Generating form with prompt:', templatePrompt);
                        await handleGenerateFormWithPrompt(templatePrompt);
                      }}
                    >
                      <div className="template-icon">🎉</div>
                      <div className="template-title"><TranslatedText context="ui">Event Registration</TranslatedText></div>
                      <div className="template-desc"><TranslatedText context="ui">Attendee info, preferences, accommodations</TranslatedText></div>
                    </button>
                    
                    <button
                      className="template-btn"
                      onClick={async () => {
                        console.log('🎯 TEMPLATE CLICKED: Employee Feedback');
                        const templatePrompt = "Create an employee feedback form with performance ratings, career development goals, workplace satisfaction, training needs, and suggestions for improvement";
                        console.log('📝 Generating form with prompt:', templatePrompt);
                        await handleGenerateFormWithPrompt(templatePrompt);
                      }}
                    >
                      <div className="template-icon">💼</div>
                      <div className="template-title"><TranslatedText context="ui">Employee Feedback</TranslatedText></div>
                      <div className="template-desc"><TranslatedText context="ui">Performance, goals, workplace satisfaction</TranslatedText></div>
                    </button>
                    
                    <button
                      className="template-btn"
                      onClick={async () => {
                        console.log('🎯 TEMPLATE CLICKED: Product Feedback');
                        const templatePrompt = "Create a product feedback form with product rating, ease of use, feature requests, likelihood to recommend, price satisfaction, and overall experience";
                        console.log('📝 Generating form with prompt:', templatePrompt);
                        await handleGenerateFormWithPrompt(templatePrompt);
                      }}
                    >
                      <div className="template-icon">📱</div>
                      <div className="template-title"><TranslatedText context="ui">Product Feedback</TranslatedText></div>
                      <div className="template-desc"><TranslatedText context="ui">Ratings, features, recommendations</TranslatedText></div>
                    </button>
                    
                    <button
                      className="template-btn"
                      onClick={async () => {
                        console.log('🎯 TEMPLATE CLICKED: Contact Form');
                        const templatePrompt = "Create a contact form with name, email, phone, company, subject selection, message, preferred contact method, and urgency level";
                        console.log('📝 Generating form with prompt:', templatePrompt);
                        await handleGenerateFormWithPrompt(templatePrompt);
                      }}
                    >
                      <div className="template-icon">📞</div>
                      <div className="template-title"><TranslatedText context="ui">Contact Form</TranslatedText></div>
                      <div className="template-desc"><TranslatedText context="ui">Business inquiries, support requests</TranslatedText></div>
                    </button>
                    
                    <button
                      className="template-btn"
                      onClick={async () => {
                        console.log('🎯 TEMPLATE CLICKED: Survey & Poll');
                        const templatePrompt = "Create a survey poll with multiple choice questions, yes/no questions, rating scales, and an optional comment section for additional feedback";
                        console.log('📝 Generating form with prompt:', templatePrompt);
                        await handleGenerateFormWithPrompt(templatePrompt);
                      }}
                    >
                      <div className="template-icon">📊</div>
                      <div className="template-title"><TranslatedText context="ui">Survey & Poll</TranslatedText></div>
                      <div className="template-desc"><TranslatedText context="ui">Multiple choice, ratings, feedback</TranslatedText></div>
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="tech-footer">
              <div className="tech-badges">
                <span className="tech-badge primary">IBM watsonx.ai</span>
                <span className="tech-badge secondary">Granite 3-8B</span>
                <span className="tech-badge tertiary">watsonx Orchestrate</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading && (
        <div className="modern-loading">
          <div className="loading-container">
            <div className="loading-animation">
              <div className="pulse-circle"></div>
              <div className="pulse-circle delay-1"></div>
              <div className="pulse-circle delay-2"></div>
            </div>
            <div className="loading-content">
              <h3>🧠 AI Working Its Magic</h3>
              <p>IBM watsonx.ai is crafting your perfect form...</p>
              <div className="loading-details">
                <span className="loading-badge">IBM Granite 3-8B</span>
                <span className="loading-progress">Analyzing • Structuring • Optimizing</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {generatedForm && !isLoading && (
        <div className="form-preview">
          <div className="form-preview-header">
            <h2>📝 Studio</h2>
            <div className="form-actions">
              <button className="btn-secondary" onClick={() => setActiveTab('content')}>Content</button>
              <button className="btn-primary" onClick={() => setActiveTab('share')}>Publish</button>
            </div>
          </div>

          <Tabs activeTab={activeTab} onChange={handleTabChange} />

          {activeTab === 'content' && (
            <div className="studio-full">
              <Sidebar
                questions={generatedForm.questions}
                selectedId={currentQuestionId}
                onSelect={setCurrentQuestionId}
                onAdd={addQuestion}
                onMoveUp={(id) => moveQuestion(id, 'up')}
                onMoveDown={(id) => moveQuestion(id, 'down')}
                onTypeChange={changeType}
                onEdit={editQuestion}
              />
              
              <div className="right-container">
                <div className="canvas-container">
                  <FormCanvas
                    title={generatedForm.title}
                    description={generatedForm.description}
                    questions={generatedForm.questions}
                    currentId={currentQuestionId}
                    onNext={() => {
                      const idx = generatedForm.questions.findIndex(q => q.id === currentQuestionId);
                      const next = generatedForm.questions[idx + 1]?.id;
                      if (next) setCurrentQuestionId(next);
                    }}
                  />
                </div>
                
                {/* Prompt Container - Below canvas, aligned to right */}
                <div className="prompt-section">
                  <div className="prompt-input-group">
              <div className={`context-info ${currentQuestionId ? 'has-selection' : ''}`}>
                {currentQuestionId ? (
                  <>
                    <h4>🔍 Question Selected</h4>
                    <p>
                      <strong>"{generatedForm?.questions.find(q => q.id === currentQuestionId)?.label}"</strong> is selected.
                      Commands apply to this question automatically.
                    </p>
                  </>
                ) : (
                  <>
                    <h4>💬 Edit Your Form</h4>
                    <p>Select a question to edit it, or reference questions by number: "make question 3 required", "change question 2 to dropdown"</p>
                  </>
                )}
              </div>
              <div className="inline-generator">
                <textarea
                  value={editPrompt}
                  onChange={(e) => {
                    console.log('📝 Textarea onChange - New value:', e.target.value);
                    setEditPrompt(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      console.log('⌨️ Enter key pressed - triggering Apply Changes');
                      handleContextualEdit();
                    }
                  }}
                  placeholder={getContextualPlaceholder()}
                  className={`prompt-input compact contextual ${currentQuestionId ? 'has-selection' : ''}`}
                  rows={3}
                />
                <div className="prompt-voice-input">
                  <STTButton 
                    onTranscript={(transcript) => {
                      // Append to existing edit prompt or replace if empty
                      if (editPrompt.trim()) {
                        setEditPrompt(editPrompt + ' ' + transcript);
                      } else {
                        setEditPrompt(transcript);
                      }
                    }}
                    size="medium"
                    variant="primary"
                  />
                  <span className="voice-hint">
                    <TranslatedText context="ui">Speak your edit request</TranslatedText>
                  </span>
                </div>
                <button 
                  onClick={() => {
                    console.log('🔘 Apply Changes button clicked!');
                    console.log('📝 Current edit prompt value:', editPrompt);
                    console.log('🎯 Calling handleContextualEdit...');
                    handleContextualEdit();
                  }}
                  disabled={!editPrompt.trim() || editingQuestionId === 'processing'}
                  className="generate-btn contextual"
                >
                  {editingQuestionId === 'processing' ? '🔄 Updating...' : '🤖 Apply Changes'}
                </button>
              </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'design' && (
            <DesignPanel 
              form={generatedForm}
              onUpdate={setGeneratedForm}
            />
          )}

          {activeTab === 'templates' && (
            <TemplatesPanel 
              onLoadTemplate={(form) => {
                setGeneratedForm(form);
                setCurrentQuestionId(form.questions[0]?.id ?? null);
                setActiveTab('content');
              }}
            />
          )}

          {activeTab === 'share' && (
            <SharePanel 
              shareUrl={shareUrl} 
              isPublished={!!publishedFormId}
              isPublishing={isPublishing}
              onPublish={publishForm}
              analytics={analytics}
              formData={generatedForm}
            />
          )}

          {activeTab === 'results' && (
            <ResultsPanel 
              submissions={submissions} 
              formTitle={generatedForm?.title || 'Form Results'}
            />
          )}

          {/* Question Editor Modal */}
          {editingQuestionId && editingQuestionId !== 'processing' && editingQuestionId !== 'success' && (
            <div className="editor-overlay">
              {(() => {
                const questionToEdit = generatedForm.questions.find(q => q.id === editingQuestionId);
                return questionToEdit ? (
                  <QuestionEditor
                    question={questionToEdit}
                    onSave={saveEditedQuestion}
                    onCancel={cancelEdit}
                  />
                ) : null;
              })()}
            </div>
          )}

          {/* Processing Indicator */}
          {editingQuestionId === 'processing' && (
            <div className="processing-message">
              <div className="processing-content">
                <div className="processing-spinner"></div>
                <span>🤖 AI is updating your form...</span>
              </div>
            </div>
          )}

          {/* Success Indicator */}
          {editingQuestionId === 'success' && (
            <div className="processing-message success">
              <div className="processing-content">
                <span>✅ Form updated successfully!</span>
              </div>
            </div>
          )}

          
        </div>
      )}


    </div>
  );
};

export default FormBuilder;
