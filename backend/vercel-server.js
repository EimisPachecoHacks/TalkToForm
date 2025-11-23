// Vercel-compatible serverless version of the backend
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const multer = require('multer');
const { Resend } = require('resend');

const app = express();

// IBM watsonx.ai Configuration
// Log all environment variables for debugging (only keys, not values)
console.log('🔍 All environment variable keys:', Object.keys(process.env).length, 'total');
console.log('🔍 Environment variables with IBM/WATSON:', Object.keys(process.env).filter(k => k.includes('IBM') || k.includes('WATSON')));
console.log('🔍 All env var keys (first 50 chars each):', Object.keys(process.env).map(k => k.substring(0, 50)));

// Try to get the API key and Project ID from environment
// Check multiple possible variable names in case there's a naming issue
const apiKey = process.env.IBM_CLOUD_API_KEY ||
               process.env.WATSONX_API_KEY ||
               process.env.IBM_API_KEY ||
               process.env.IBMCLOUD_API_KEY;

const projectId = process.env.IBM_PROJECT_ID ||
                  process.env.WATSONX_PROJECT_ID ||
                  process.env.PROJECT_ID;

console.log('🔍 Checked variable names for API key:', {
  'IBM_CLOUD_API_KEY': process.env.IBM_CLOUD_API_KEY?.length || 0,
  'WATSONX_API_KEY': process.env.WATSONX_API_KEY?.length || 0,
  'IBM_API_KEY': process.env.IBM_API_KEY?.length || 0,
  'IBMCLOUD_API_KEY': process.env.IBMCLOUD_API_KEY?.length || 0
});

console.log('🔍 Checked variable names for Project ID:', {
  'IBM_PROJECT_ID': process.env.IBM_PROJECT_ID?.length || 0,
  'WATSONX_PROJECT_ID': process.env.WATSONX_PROJECT_ID?.length || 0,
  'PROJECT_ID': process.env.PROJECT_ID?.length || 0
});

console.log('🔍 NODE_ENV:', process.env.NODE_ENV);
console.log('🔍 VERCEL:', process.env.VERCEL);
console.log('🔍 VERCEL_ENV:', process.env.VERCEL_ENV);

const WATSONX_CONFIG = {
  url: process.env.WATSONX_URL || 'https://us-south.ml.cloud.ibm.com',
  apiKey: apiKey,
  projectId: projectId,
  modelId: 'ibm/granite-3-8b-instruct',
};

// Log config status (without exposing sensitive values)
console.log('📝 WATSONX_CONFIG status:', {
  hasUrl: !!WATSONX_CONFIG.url,
  hasApiKey: !!WATSONX_CONFIG.apiKey,
  hasProjectId: !!WATSONX_CONFIG.projectId,
  apiKeyLength: WATSONX_CONFIG.apiKey?.length || 0,
  projectIdLength: WATSONX_CONFIG.projectId?.length || 0,
  modelId: WATSONX_CONFIG.modelId
});

// Resend Configuration
const RESEND_API_KEY = process.env.RESEND_API_KEY;
const resend = RESEND_API_KEY ? new Resend(RESEND_API_KEY) : null;

// Middleware
app.use(cors());
app.use(express.json());

// Configure multer for serverless (memory storage only)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4.5 * 1024 * 1024 } // 4.5MB limit for Vercel
});

// Token cache (stored in memory, will reset on cold starts)
let accessToken = null;
let tokenExpiry = 0;

// Get IBM Cloud access token
async function getAccessToken() {
  if (accessToken && Date.now() < tokenExpiry - 300000) {
    console.log('✅ Using cached access token');
    return accessToken;
  }

  console.log('🔑 Requesting new IBM Cloud access token...');
  console.log('🔑 API Key length:', WATSONX_CONFIG.apiKey?.length || 0);

  try {
    const response = await axios.post(
      'https://iam.cloud.ibm.com/identity/token',
      new URLSearchParams({
        grant_type: 'urn:ibm:params:oauth:grant-type:apikey',
        apikey: WATSONX_CONFIG.apiKey
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      }
    );

    accessToken = response.data.access_token;
    tokenExpiry = Date.now() + (response.data.expires_in * 1000);

    console.log('✅ Successfully obtained access token');
    return accessToken;
  } catch (error) {
    console.error('❌ Failed to get IBM Cloud access token');
    console.error('Error status:', error.response?.status);
    console.error('Error data:', error.response?.data);
    console.error('Error message:', error.message);
    throw new Error(`Failed to authenticate with IBM Cloud: ${error.response?.data?.errorMessage || error.message}`);
  }
}

// Helper function to call watsonx.ai
async function callWatsonxAI(prompt, parameters = {}) {
  console.log('🤖 Calling watsonx.ai...');
  console.log('🤖 Model:', WATSONX_CONFIG.modelId);
  console.log('🤖 Project ID:', WATSONX_CONFIG.projectId?.substring(0, 8) + '...');
  console.log('🤖 Prompt length:', prompt.length);

  const token = await getAccessToken();

  try {
    const response = await axios.post(
      `${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`,
      {
        input: prompt,
        model_id: WATSONX_CONFIG.modelId,
        project_id: WATSONX_CONFIG.projectId,
        parameters: {
          max_new_tokens: parameters.max_new_tokens || 2000,
          temperature: parameters.temperature || 0.5,
          ...parameters
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );

    console.log('✅ watsonx.ai call successful');
    console.log('✅ Response length:', response.data.results?.[0]?.generated_text?.length || 0);
    return response.data.results?.[0]?.generated_text || '';
  } catch (error) {
    console.error('❌ watsonx.ai call failed');
    console.error('Error status:', error.response?.status);
    console.error('Error data:', JSON.stringify(error.response?.data, null, 2));
    console.error('Error message:', error.message);
    throw error;
  }
}

// API Routes
// Debug endpoint to check environment variables
app.get('/api/debug', (req, res) => {
  res.json({
    environment: process.env.NODE_ENV || 'development',
    vercel: process.env.VERCEL || 'false',
    vercelEnv: process.env.VERCEL_ENV || 'none',
    hasApiKey: !!WATSONX_CONFIG.apiKey,
    hasProjectId: !!WATSONX_CONFIG.projectId,
    apiKeyLength: WATSONX_CONFIG.apiKey?.length || 0,
    projectIdLength: WATSONX_CONFIG.projectId?.length || 0,
    modelId: WATSONX_CONFIG.modelId,
    url: WATSONX_CONFIG.url,
    // Check raw process.env values
    rawApiKeyExists: 'IBM_CLOUD_API_KEY' in process.env,
    rawProjectIdExists: 'IBM_PROJECT_ID' in process.env,
    rawApiKeyType: typeof process.env.IBM_CLOUD_API_KEY,
    rawProjectIdType: typeof process.env.IBM_PROJECT_ID,
    // List all IBM/WATSON env vars (keys only)
    ibmEnvVars: Object.keys(process.env).filter(k => k.includes('IBM') || k.includes('WATSON'))
  });
});

app.post('/api/test-connection', async (req, res) => {
  try {
    const token = await getAccessToken();
    res.json({
      success: true,
      message: 'Successfully connected to IBM watsonx.ai',
      hasToken: !!token
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/generate-form', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required'
      });
    }

    const systemPrompt = `You are a form generation AI. Generate a complete form structure based on the user's request.
Return ONLY valid JSON in this exact format:
{
  "title": "Form Title",
  "description": "Form description",
  "questions": [
    {
      "id": "unique-id",
      "type": "text|email|number|date|select|textarea|radio|checkbox",
      "label": "Question text",
      "required": true|false,
      "options": ["option1", "option2"] // only for select, radio, checkbox
    }
  ]
}`;

    const fullPrompt = `${systemPrompt}\n\nUser request: ${prompt}\n\nGenerate the form:`;

    const generatedText = await callWatsonxAI(fullPrompt, {
      temperature: 0.3,
      max_new_tokens: 2000
    });

    console.log('📝 Generated text preview:', generatedText.substring(0, 200));
    console.log('📝 Generated text length:', generatedText.length);

    // Extract JSON from response - try multiple approaches
    let formData = null;
    let parseError = null;

    // Method 1: Try to find a valid JSON object by balancing braces
    try {
      const firstBrace = generatedText.indexOf('{');
      if (firstBrace === -1) {
        throw new Error('No JSON object found in response');
      }

      let braceCount = 0;
      let jsonEndIndex = -1;

      for (let i = firstBrace; i < generatedText.length; i++) {
        if (generatedText[i] === '{') braceCount++;
        if (generatedText[i] === '}') braceCount--;

        if (braceCount === 0) {
          jsonEndIndex = i + 1;
          break;
        }
      }

      if (jsonEndIndex === -1) {
        throw new Error('Unclosed JSON object in response');
      }

      const jsonString = generatedText.substring(firstBrace, jsonEndIndex);
      console.log('📝 Extracted JSON:', jsonString);
      formData = JSON.parse(jsonString);
    } catch (error) {
      parseError = error;
      console.error('❌ JSON parsing failed:', error.message);

      // Method 2: Try simple regex as fallback
      try {
        const jsonMatch = generatedText.match(/\{[^]*?\n\}/);
        if (jsonMatch) {
          formData = JSON.parse(jsonMatch[0]);
        }
      } catch (e) {
        console.error('❌ Regex fallback also failed:', e.message);
      }
    }

    if (!formData) {
      console.error('📝 Full generated text:', generatedText);
      throw new Error(`Failed to parse AI response: ${parseError?.message || 'Invalid JSON'}`);
    }

    console.log('✅ Successfully parsed form data');
    console.log('✅ Form title:', formData.title);
    console.log('✅ Number of questions:', formData.questions?.length || 0);

    res.json({ success: true, form: formData });
  } catch (error) {
    console.error('Form generation error:', error);
    console.error('Error stack:', error.stack);
    console.error('Error response:', error.response?.data);
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data || error.stack,
      config: {
        hasApiKey: !!WATSONX_CONFIG.apiKey,
        hasProjectId: !!WATSONX_CONFIG.projectId,
        modelId: WATSONX_CONFIG.modelId
      }
    });
  }
});

app.post('/api/edit-form', async (req, res) => {
  try {
    const { prompt, currentForm } = req.body;

    if (!prompt || !currentForm) {
      return res.status(400).json({
        success: false,
        error: 'Prompt and currentForm are required'
      });
    }

    const systemPrompt = `You are a form editing AI. Modify the existing form based on the user's request.
Current form: ${JSON.stringify(currentForm)}

Return ONLY the modified form as valid JSON in the same format.`;

    const fullPrompt = `${systemPrompt}\n\nUser request: ${prompt}\n\nModified form:`;

    const generatedText = await callWatsonxAI(fullPrompt, {
      temperature: 0.3,
      max_new_tokens: 2000
    });

    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response from AI model');
    }

    const formData = JSON.parse(jsonMatch[0]);

    res.json({ success: true, form: formData });
  } catch (error) {
    console.error('Form editing error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/translate', async (req, res) => {
  try {
    const { text, targetLanguage, sourceLanguage = 'en' } = req.body;

    if (!text || !targetLanguage) {
      return res.status(400).json({
        success: false,
        error: 'Text and targetLanguage are required'
      });
    }

    const prompt = `Translate the following text from ${sourceLanguage} to ${targetLanguage}. Return ONLY the translation, nothing else.\n\nText: ${text}`;

    const translatedText = await callWatsonxAI(prompt, {
      temperature: 0.1,
      max_new_tokens: 500
    });

    res.json({
      success: true,
      translatedText: translatedText.trim()
    });
  } catch (error) {
    console.error('Translation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/send-emails', async (req, res) => {
  try {
    // Accept both 'recipients' and 'emails' for backwards compatibility
    const { recipients, emails, subject, message, formUrl } = req.body;
    const recipientList = recipients || emails;

    if (!resend) {
      return res.status(500).json({
        success: false,
        error: 'Email service not configured'
      });
    }

    if (!recipientList || !subject || !formUrl) {
      return res.status(400).json({
        success: false,
        error: 'Recipients/emails, subject, and formUrl are required'
      });
    }

    const emailPromises = recipientList.map(email =>
      resend.emails.send({
        from: 'onboarding@resend.dev',
        to: email,
        subject: subject,
        html: `
          <h2>${subject}</h2>
          <p>${message || 'You have been invited to fill out a form.'}</p>
          <p><a href="${formUrl}" style="background-color: #0066cc; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Fill Out Form</a></p>
        `
      })
    );

    await Promise.all(emailPromises);

    res.json({
      success: true,
      message: `Emails sent to ${recipientList.length} recipient(s)`
    });
  } catch (error) {
    console.error('Email sending error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Initialize global storage for published forms and responses
// NOTE: In production, use a proper database. For Vercel serverless, this is in-memory
// and will reset on cold starts. For a real deployment, consider using Vercel KV, MongoDB, etc.
if (!global.publishedForms) {
  global.publishedForms = {};
}

if (!global.formResponses) {
  global.formResponses = {};
}

// Publish form endpoint
app.post('/api/publish-form', async (req, res) => {
  try {
    console.log('📝 Publishing form...');
    const formData = req.body;

    // Generate a unique form ID
    const formId = 'form_' + Date.now() + '_' + Math.random().toString(36).substring(7);

    // Store the form in memory
    global.publishedForms[formId] = {
      ...formData,
      publishedAt: new Date().toISOString(),
      formId: formId
    };

    console.log(`✅ Form published successfully: ${formId}`);
    console.log(`💾 Form stored for sharing`);

    // Always use the production URL (not preview URLs which have auth)
    // VERCEL_URL includes preview URLs which have deployment protection
    // Use VERCEL_PROJECT_PRODUCTION_URL for the actual production domain
    const baseUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
                    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
                    : process.env.BASE_URL || 'https://prompt2form.vercel.app';

    const shareUrl = `${baseUrl}/form/${formId}`;

    res.json({
      success: true,
      form_id: formId,
      share_url: shareUrl,
      message: 'Form published successfully'
    });

  } catch (error) {
    console.error('❌ Form publishing error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Form publishing failed'
    });
  }
});

// Get published form
app.get('/api/form/:formId', async (req, res) => {
  try {
    const { formId } = req.params;

    if (!global.publishedForms || !global.publishedForms[formId]) {
      return res.status(404).json({
        success: false,
        error: 'Form not found'
      });
    }

    res.json({
      success: true,
      form: global.publishedForms[formId]
    });

  } catch (error) {
    console.error('❌ Get form error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Submit response to a form
app.post('/api/submit-response/:formId', async (req, res) => {
  try {
    console.log(`📊 Collecting response for form ${req.params.formId}...`);
    const { formId } = req.params;
    const responseData = req.body;

    // Check if form exists
    if (!global.publishedForms || !global.publishedForms[formId]) {
      console.error(`❌ Form ${formId} not found`);
      return res.status(404).json({
        success: false,
        error: 'Form not found'
      });
    }

    // Initialize responses array for this form if not exists
    if (!global.formResponses[formId]) {
      global.formResponses[formId] = [];
    }

    // Create response record
    const response = {
      id: Date.now().toString(),
      formId: formId,
      answers: responseData.answers,
      submittedAt: new Date().toISOString(),
      ip_address: req.ip,
      user_agent: req.get('User-Agent')
    };

    // Store the response
    global.formResponses[formId].push(response);

    console.log(`✅ Response collected successfully for form ${formId}`);
    console.log(`📊 Total responses for this form: ${global.formResponses[formId].length}`);

    res.json({
      success: true,
      message: 'Response submitted successfully',
      response_id: response.id
    });

  } catch (error) {
    console.error('❌ Response collection error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Response collection failed'
    });
  }
});

// Get analytics for a form
app.get('/api/analytics/:formId', async (req, res) => {
  try {
    console.log(`📈 Getting analytics for form ${req.params.formId}...`);
    const { formId } = req.params;

    // Check if form exists
    if (!global.publishedForms || !global.publishedForms[formId]) {
      return res.status(404).json({
        success: false,
        error: 'Form not found'
      });
    }

    const responses = global.formResponses[formId] || [];
    const form = global.publishedForms[formId];

    // Calculate basic analytics
    const analytics = {
      form_id: formId,
      form_title: form.title,
      total_responses: responses.length,
      published_at: form.publishedAt,
      last_response_at: responses.length > 0 ? responses[responses.length - 1].submittedAt : null,
      responses: responses
    };

    console.log(`✅ Analytics retrieved: ${responses.length} responses`);

    res.json({
      success: true,
      analytics: analytics
    });

  } catch (error) {
    console.error('❌ Analytics error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString()
  });
});

// Export for Vercel
module.exports = app;
