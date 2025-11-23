// Vercel-compatible serverless version of the backend
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const multer = require('multer');
const { Resend } = require('resend');

const app = express();

// IBM watsonx.ai Configuration
const WATSONX_CONFIG = {
  url: process.env.WATSONX_URL || 'https://us-south.ml.cloud.ibm.com',
  apiKey: process.env.IBM_CLOUD_API_KEY,
  projectId: process.env.IBM_PROJECT_ID,
  modelId: 'ibm/granite-3-2b-instruct',
};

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
    return accessToken;
  }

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

    return accessToken;
  } catch (error) {
    console.error('Failed to get IBM Cloud access token:', error.response?.data || error.message);
    throw new Error('Failed to authenticate with IBM Cloud');
  }
}

// Helper function to call watsonx.ai
async function callWatsonxAI(prompt, parameters = {}) {
  const token = await getAccessToken();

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

  return response.data.results?.[0]?.generated_text || '';
}

// API Routes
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

    // Extract JSON from response
    const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid response from AI model');
    }

    const formData = JSON.parse(jsonMatch[0]);

    res.json({ success: true, form: formData });
  } catch (error) {
    console.error('Form generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message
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
    const { recipients, subject, message, formUrl } = req.body;

    if (!resend) {
      return res.status(500).json({
        success: false,
        error: 'Email service not configured'
      });
    }

    if (!recipients || !subject || !formUrl) {
      return res.status(400).json({
        success: false,
        error: 'Recipients, subject, and formUrl are required'
      });
    }

    const emailPromises = recipients.map(email =>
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
      message: `Emails sent to ${recipients.length} recipient(s)`
    });
  } catch (error) {
    console.error('Email sending error:', error);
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
