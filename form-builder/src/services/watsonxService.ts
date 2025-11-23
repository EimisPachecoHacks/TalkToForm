import axios from 'axios';

// Backend API Configuration
const API_BASE_URL = 'http://localhost:8000/api';

interface Question {
  id: string;
  type: 'text' | 'email' | 'number' | 'date' | 'select' | 'textarea' | 'radio' | 'checkbox';
  label: string;
  required: boolean;
  options?: string[];
}

interface FormStructure {
  title: string;
  description: string;
  questions: Question[];
}

class WatsonxService {
  // Test connection to watsonx.ai via backend
  async testConnection(): Promise<{ success: boolean; error?: string }> {
    try {
      console.log('🔍 Testing watsonx.ai connection via backend...');
      const response = await axios.post(`${API_BASE_URL}/test-connection`);

      if (response.data.success) {
        console.log('✅ watsonx.ai connection test successful');
        return { success: true };
      } else {
        return { 
          success: false, 
          error: response.data.error || 'Connection failed'
        };
      }
    } catch (error: any) {
      console.error('❌ watsonx.ai connection test failed:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Connection failed'
      };
    }
  }

  // Generate form using watsonx.ai via backend
  async generateForm(prompt: string): Promise<FormStructure> {
    try {
      console.log('🤖 [WatsonxService] generateForm called');
      console.log('📝 [WatsonxService] Prompt:', prompt);
      console.log('🌐 [WatsonxService] API URL:', `${API_BASE_URL}/generate-form`);
      
      const response = await axios.post(`${API_BASE_URL}/generate-form`, {
        prompt: prompt
      });

      console.log('📥 [WatsonxService] Response received:', response.data);
      
      if (response.data.success) {
        console.log('✅ [WatsonxService] Form generation successful');
        console.log('📋 [WatsonxService] Form title:', response.data.form.title);
        console.log('📋 [WatsonxService] Questions count:', response.data.form.questions?.length);
        console.log('📋 [WatsonxService] Full form:', JSON.stringify(response.data.form, null, 2));
        return response.data.form as FormStructure;
      } else {
        console.error('❌ [WatsonxService] Backend returned error:', response.data.error);
        throw new Error(response.data.error || 'Form generation failed');
      }

    } catch (error: any) {
      console.error('❌ Form generation failed:', error);
      
      // Fallback to a basic form structure if AI fails
      const fallbackForm: FormStructure = {
        title: "Generated Form",
        description: "AI-generated form based on your request",
        questions: [
          {
            id: "1",
            type: "text",
            label: "Name",
            required: true
          },
          {
            id: "2",
            type: "email",
            label: "Email Address",
            required: true
          },
          {
            id: "3",
            type: "textarea",
            label: "Comments",
            required: false
          }
        ]
      };

      // Try to customize based on prompt keywords
      if (prompt.toLowerCase().includes('contact')) {
        fallbackForm.title = "Contact Form";
        fallbackForm.description = "Get in touch with us";
      } else if (prompt.toLowerCase().includes('survey')) {
        fallbackForm.title = "Survey Form";
        fallbackForm.description = "Share your feedback";
        fallbackForm.questions.push({
          id: "4",
          type: "radio",
          label: "How would you rate your experience?",
          required: true,
          options: ["Excellent", "Good", "Fair", "Poor"]
        });
      }

      return fallbackForm;
    }
  }

  // Edit form using watsonx.ai with enhanced contextual understanding
  async editForm(editPrompt: string, currentForm: FormStructure): Promise<FormStructure> {
    try {
      console.log('✏️ Editing form with contextual prompt:', editPrompt);
      
      const fullPrompt = `TASK: Modify the form based on the user request.

CURRENT FORM JSON (Has ${currentForm.questions.length} questions):
${JSON.stringify(currentForm, null, 2)}

USER REQUEST: ${editPrompt}

IMPORTANT CONTEXT:
- If the user's request is vague (like "change this question" or "modify it"), intelligently determine what change would be most appropriate
- For vague requests about a question, consider:
  * Improving the label clarity
  * Changing to a more appropriate field type
  * Adding helpful options if it's a select/radio
  * Making it required if it seems important
  * Enhancing it in a contextually relevant way

CRITICAL REQUIREMENTS:
1. You MUST return ALL ${currentForm.questions.length} existing questions
2. Apply changes intelligently even for vague requests
3. DO NOT remove any questions unless explicitly asked to delete them
4. Keep all questions in the same order
5. Return the COMPLETE form with ALL questions

FIELD TYPE RULES:
- Only use these types: text, email, number, date, select, textarea, radio, checkbox
- For rating questions, use type "radio" with options like ["1", "2", "3", "4", "5"]
- For dropdowns, use type "select" with an options array

VERIFICATION: Count the questions in your response. It should be ${currentForm.questions.length} questions.

Return ONLY the modified form as valid JSON. Example format:
{
  "title": "Form Title",
  "description": "Form Description", 
  "questions": [
    {
      "id": "unique_id",
      "type": "text|email|number|date|select|textarea|radio|checkbox",
      "label": "Question Label",
      "required": true|false,
      "options": ["option1", "option2"] // only for select/radio/checkbox
    }
  ]
}`;
      
      const response = await axios.post(`${API_BASE_URL}/edit-form`, {
        prompt: fullPrompt,
        currentForm: currentForm
      });
      
      console.log('📡 Backend response:', response.data);
      
      if (response.data.success && response.data.form) {
        console.log('✅ Form edited successfully with context');
        console.log('📊 BEFORE vs AFTER Comparison:');
        console.log('BEFORE:', JSON.stringify(currentForm, null, 2));
        console.log('AFTER:', JSON.stringify(response.data.form, null, 2));
        
        // Log specific changes
        const changes = [];
        response.data.form.questions.forEach((newQ, idx) => {
          const oldQ = currentForm.questions[idx];
          if (oldQ) {
            if (oldQ.label !== newQ.label) changes.push(`Question ${idx+1} label: "${oldQ.label}" → "${newQ.label}"`);
            if (oldQ.type !== newQ.type) changes.push(`Question ${idx+1} type: ${oldQ.type} → ${newQ.type}`);
            if (oldQ.required !== newQ.required) changes.push(`Question ${idx+1} required: ${oldQ.required} → ${newQ.required}`);
            if (JSON.stringify(oldQ.options) !== JSON.stringify(newQ.options)) changes.push(`Question ${idx+1} options changed`);
          }
        });
        
        if (changes.length > 0) {
          console.log('🔄 CHANGES DETECTED:', changes);
        } else {
          console.log('⚠️ NO CHANGES DETECTED - Form appears unchanged');
        }
        
        return response.data.form;
      } else {
        throw new Error(response.data.error || 'Failed to edit form');
      }
    } catch (error) {
      console.error('❌ Form editing failed:', error);
      return currentForm;
    }
  }

  // Form Publishing with watsonx Orchestrate
  async publishForm(formData: FormStructure): Promise<{success: boolean, form_id?: string, share_url?: string, error?: string}> {
    try {
      console.log('📝 Publishing form using watsonx Orchestrate...');
      const response = await axios.post(`${API_BASE_URL}/publish-form`, formData);
      
      console.log('✅ Form published successfully:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Form publishing error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to publish form'
      };
    }
  }

  // Submit Form Response
  async submitResponse(formId: string, answers: Record<string, any>): Promise<{success: boolean, response_id?: string, error?: string}> {
    try {
      console.log(`📊 Submitting response for form ${formId}...`);
      const response = await axios.post(`${API_BASE_URL}/submit-response/${formId}`, {
        answers,
        metadata: {
          source: 'web',
          timestamp: new Date().toISOString()
        }
      });
      
      console.log('✅ Response submitted successfully:', response.data);
      return response.data;
    } catch (error: any) {
      console.error('❌ Response submission error:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to submit response'
      };
    }
  }

  // Get Form Analytics
  async getAnalytics(formId: string): Promise<any> {
    try {
      console.log(`📈 Getting analytics for form ${formId}...`);
      const response = await axios.get(`${API_BASE_URL}/analytics/${formId}`);
      
      console.log('✅ Analytics retrieved:', response.data);
      return response.data.analytics;
    } catch (error: any) {
      if (error.response?.status === 404) {
        console.log('📊 Form analytics not available yet - returning default analytics');
        // Return default analytics for new forms
        return {
          total_responses: 0,
          completion_rate: 0,
          recent_responses: 0,
          average_completion_time: 0
        };
      } else {
        console.error('❌ Analytics error:', error);
        // Return default analytics on error
        return {
          total_responses: 0,
          completion_rate: 0,
          recent_responses: 0,
          average_completion_time: 0
        };
      }
    }
  }

  // Get Form Responses
  async getResponses(formId: string): Promise<any[]> {
    try {
      console.log(`📋 Getting responses for form ${formId}...`);
      const response = await axios.get(`${API_BASE_URL}/responses/${formId}`);
      
      console.log('✅ Responses retrieved:', response.data);
      return response.data.responses;
    } catch (error: any) {
      // Don't log 404 errors (expected for new forms)
      if (error.response?.status !== 404) {
        console.error('❌ Responses error:', error);
      }
      throw new Error(error.response?.data?.error || error.message || 'Failed to get responses');
    }
  }
}

export const watsonxService = new WatsonxService();
export type { FormStructure, Question };
