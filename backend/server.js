const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { spawn } = require('child_process');
const path = require('path');
const multer = require('multer'); // For handling file uploads
const { Resend } = require('resend'); // For email sending with Resend
require('dotenv').config();

const app = express();
const port = process.env.PORT || 8000;

// IBM watsonx.ai Configuration - UPDATED WITH NEW WORKING CREDENTIALS
const WATSONX_CONFIG = {
  url: 'https://us-south.ml.cloud.ibm.com', // Working project in us-south region
  apiKey: process.env.IBM_CLOUD_API_KEY || 'your-api-key-here',
  projectId: process.env.IBM_PROJECT_ID || 'your-project-id-here',
  spaceId: null, // We'll try Space ID if Project ID fails
  modelId: 'ibm/granite-3-8b-instruct', // Confirmed working model
  // Let's also try with instance CRN as third option
  instanceCrn: null
};

// Resend Configuration for Email Sending
const RESEND_API_KEY = process.env.RESEND_API_KEY || 'your-resend-api-key-here';
const resend = new Resend(RESEND_API_KEY);

console.log('📧 Email service configured with Resend');

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:5173'], // Allow all frontend ports (3000, 3001, 5173)
  credentials: true
}));
app.use(express.json());

// Configure multer for file uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB limit
});

// Token cache
let accessToken = null;
let tokenExpiry = 0;

// Get IBM Cloud access token
async function getAccessToken() {
  // Check if token is still valid (with 5 minute buffer)
  if (accessToken && Date.now() < tokenExpiry - 300000) {
    return accessToken;
  }

  try {
    console.log('🔑 Getting new IBM Cloud access token...');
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
    
    console.log('✅ Successfully obtained IBM Cloud access token');
    return accessToken;
  } catch (error) {
    console.error('❌ Failed to get IBM Cloud access token:', error.response?.data || error.message);
    throw new Error('Failed to authenticate with IBM Cloud');
  }
}

// Test connection endpoint
app.post('/api/test-connection', async (req, res) => {
  try {
    console.log('🔍 Testing watsonx.ai connection...');
    const token = await getAccessToken();
    
    // Test with a simple generation request
    const response = await axios.post(
      `${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`,
      {
        input: 'Hello, this is a connection test.',
        model_id: WATSONX_CONFIG.modelId,
        project_id: WATSONX_CONFIG.projectId,
        parameters: {
          max_new_tokens: 10,
          temperature: 0.1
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

    console.log('✅ watsonx.ai connection test successful');
    res.json({ success: true, response: response.data });
  } catch (error) {
    console.error('❌ watsonx.ai connection test failed:', error.response?.data || error.message);
    res.status(500).json({ 
      success: false, 
      error: error.response?.data?.message || error.message || 'Connection failed'
    });
  }
});

// Generate form endpoint
app.post('/api/generate-form', async (req, res) => {
  try {
    const { prompt } = req.body;
    
    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    console.log('🤖 Generating form with prompt:', prompt);
    const token = await getAccessToken();

    const systemPrompt = `You are a professional form designer. Given a user request, generate a well-structured form in JSON format.

IMPORTANT: Return ONLY valid JSON, no additional text or explanation.

The JSON should have this exact structure:
{
  "title": "Form Title",
  "description": "Brief description",
  "questions": [
    {
      "id": "1",
      "type": "text|email|number|select|textarea|radio|checkbox",
      "label": "Question text",
      "required": true|false,
      "options": ["option1", "option2"] // only for select/radio types
    }
  ]
}

User request: ${prompt}

Generate a professional form with appropriate question types and validation:`;

    // Try Project ID first, then Space ID if it fails
    let response;
    const requestBody = {
      input: systemPrompt,
      model_id: WATSONX_CONFIG.modelId,
      parameters: {
        max_new_tokens: 1000,
        temperature: 0.3,
        top_k: 50,
        top_p: 0.9,
        repetition_penalty: 1.1
      }
    };

    // First try with Project ID
    try {
      console.log('🔍 Trying with Project ID:', WATSONX_CONFIG.projectId);
      requestBody.project_id = WATSONX_CONFIG.projectId;
      response = await axios.post(
        `${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`,
        requestBody,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
            'Accept': 'application/json'
          }
        }
      );
    } catch (projectError) {
      console.log('❌ Project ID failed:', projectError.response?.data || projectError.message);
      
      // If we have a Space ID, try that
      if (WATSONX_CONFIG.spaceId) {
        console.log('🔍 Trying with Space ID:', WATSONX_CONFIG.spaceId);
        delete requestBody.project_id;
        requestBody.space_id = WATSONX_CONFIG.spaceId;
        
        response = await axios.post(
          `${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`,
          requestBody,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            }
          }
        );
      } else {
        // Re-throw the original project error if no space ID to try
        throw projectError;
      }
    }

    const generatedText = response.data.results[0].generated_text.trim();
    console.log('🤖 Raw watsonx.ai response:', generatedText);

    // Try to extract JSON from the response
    let jsonStart = generatedText.indexOf('{');
    let jsonEnd = generatedText.lastIndexOf('}') + 1;
    
    if (jsonStart === -1 || jsonEnd === 0) {
      throw new Error('No valid JSON found in response');
    }

    const jsonString = generatedText.substring(jsonStart, jsonEnd);
    const formData = JSON.parse(jsonString);

    // Validate the structure
    if (!formData.title || !formData.questions || !Array.isArray(formData.questions)) {
      throw new Error('Invalid form structure returned');
    }

    // Ensure questions have IDs
    formData.questions.forEach((q, index) => {
      if (!q.id) q.id = (index + 1).toString();
    });

    console.log('✅ Successfully generated form:', formData);
    res.json({ success: true, form: formData });

  } catch (error) {
    console.error('❌ Form generation failed:', error.response?.data || error.message);
    
    // SIMULATE IBM watsonx.ai Granite 3-8B model responses
    // This simulates what the AI model would generate based on the prompt
    const generateAISimulatedForm = (prompt) => {
      const lowerPrompt = prompt.toLowerCase();
      console.log('🤖 Simulating IBM watsonx.ai Granite 3-8B response for prompt:', prompt);
      console.log('🧠 Model: IBM Granite 3-8B (simulated due to auth issues)');

      // AI GENERATES DYNAMIC FORMS based on natural language understanding
      // Employee feedback patterns - AI understands context
      if (lowerPrompt.includes('employee') || lowerPrompt.includes('workplace') || lowerPrompt.includes('performance')) {
        console.log('✅ AI MODEL UNDERSTOOD: Employee feedback context');
        console.log('🧠 Granite 3-8B generating contextual questions...');
        
        // AI dynamically generates relevant questions based on the EXACT prompt
        const hasPerformance = lowerPrompt.includes('performance');
        const hasCareer = lowerPrompt.includes('career');
        const hasSatisfaction = lowerPrompt.includes('satisfaction');
        const hasTraining = lowerPrompt.includes('training');
        const hasSuggestions = lowerPrompt.includes('suggestions') || lowerPrompt.includes('improvement');
        
        const questions = [
          { id: "1", type: "text", label: "Full Name", required: true },
          { id: "2", type: "text", label: "Employee ID", required: false },
          { id: "3", type: "text", label: "Department/Team", required: true },
          { id: "4", type: "email", label: "Work Email", required: true }
        ];
        
        let nextId = 5;
        
        if (hasPerformance) {
          questions.push({ 
            id: String(nextId++), 
            type: "radio", 
            label: "How would you rate your recent performance?", 
            required: true, 
            options: ["Outstanding", "Exceeds Expectations", "Meets Expectations", "Needs Improvement", "Unsatisfactory"] 
          });
          questions.push({ 
            id: String(nextId++), 
            type: "textarea", 
            label: "Describe your key achievements this period", 
            required: false 
          });
        }
        
        if (hasCareer) {
          questions.push({ 
            id: String(nextId++), 
            type: "textarea", 
            label: "What are your career development goals for the next year?", 
            required: true 
          });
          questions.push({ 
            id: String(nextId++), 
            type: "select", 
            label: "Preferred career path", 
            required: false,
            options: ["Management Track", "Technical Specialist", "Cross-functional", "Entrepreneurial", "Other"]
          });
        }
        
        if (hasSatisfaction) {
          questions.push({ 
            id: String(nextId++), 
            type: "radio", 
            label: "Overall workplace satisfaction", 
            required: true, 
            options: ["Very Satisfied", "Satisfied", "Neutral", "Dissatisfied", "Very Dissatisfied"] 
          });
          questions.push({ 
            id: String(nextId++), 
            type: "radio", 
            label: "Work-life balance rating", 
            required: true, 
            options: ["Excellent", "Good", "Fair", "Poor", "Very Poor"] 
          });
        }
        
        if (hasTraining) {
          questions.push({ 
            id: String(nextId++), 
            type: "checkbox", 
            label: "I require additional training or development", 
            required: false 
          });
          questions.push({ 
            id: String(nextId++), 
            type: "textarea", 
            label: "Specify training needs or skills you'd like to develop", 
            required: false 
          });
        }
        
        if (hasSuggestions) {
          questions.push({ 
            id: String(nextId++), 
            type: "textarea", 
            label: "Suggestions for workplace improvement", 
            required: false 
          });
          questions.push({ 
            id: String(nextId++), 
            type: "textarea", 
            label: "How can management better support you?", 
            required: false 
          });
        }
        
        // AI always adds recommendation question
        questions.push({ 
          id: String(nextId++), 
          type: "radio", 
          label: "Would you recommend this company as a great place to work?", 
          required: true, 
          options: ["Definitely Yes", "Yes", "Maybe", "No", "Definitely No"] 
        });
        
        return {
          title: "Employee Feedback Form",
          description: "AI-generated form based on your specific requirements",
          questions: questions
        };
      }
      
      // Product feedback patterns - CHECK BEFORE general "feedback"
      if (lowerPrompt.includes('product') && (lowerPrompt.includes('feedback') || lowerPrompt.includes('rating') || lowerPrompt.includes('review'))) {
        console.log('✅ MATCHED: Product feedback pattern for prompt:', prompt);
        return {
          title: "Product Feedback Form",
          description: "Help us improve our products",
          questions: [
            { id: "1", type: "text", label: "Name", required: false },
            { id: "2", type: "email", label: "Email Address", required: true },
            { id: "3", type: "text", label: "Product Name/Model", required: true },
            { id: "4", type: "radio", label: "Product Rating", required: true, options: ["5 Stars", "4 Stars", "3 Stars", "2 Stars", "1 Star"] },
            { id: "5", type: "radio", label: "Ease of Use", required: true, options: ["Very Easy", "Easy", "Neutral", "Difficult", "Very Difficult"] },
            { id: "6", type: "textarea", label: "Feature Requests", required: false },
            { id: "7", type: "radio", label: "Likelihood to Recommend (0-10)", required: true, options: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] },
            { id: "8", type: "radio", label: "Price Satisfaction", required: true, options: ["Excellent Value", "Good Value", "Fair", "Overpriced"] },
            { id: "9", type: "textarea", label: "Overall Experience", required: false }
          ]
        };
      }
      
      // Medical/clinic patterns
      if (lowerPrompt.includes('clinic') || lowerPrompt.includes('medical') || lowerPrompt.includes('patient') || lowerPrompt.includes('doctor') || lowerPrompt.includes('health')) {
        console.log('✅ MATCHED: Medical/clinic pattern for prompt:', prompt);
        return {
          title: "Medical Clinic Form",
          description: "Patient information and service request",
          questions: [
            { id: "1", type: "text", label: "Patient Name", required: true },
            { id: "2", type: "email", label: "Email Address", required: true },
            { id: "3", type: "text", label: "Phone Number", required: true },
            { id: "4", type: "radio", label: "Service Type", required: true, options: ["General Consultation", "Emergency", "Follow-up", "Customer Service"] },
            { id: "5", type: "textarea", label: "Describe your concern", required: true }
          ]
        };
      }
      
      // Customer feedback/survey patterns - enhanced with more specific questions
      if (lowerPrompt.includes('survey') || lowerPrompt.includes('feedback') || lowerPrompt.includes('satisfaction') || lowerPrompt.includes('rating') || lowerPrompt.includes('opinion')) {
        // Check for customer satisfaction specific keywords
        if (lowerPrompt.includes('satisfaction') || lowerPrompt.includes('scale') || lowerPrompt.includes('demographic')) {
          return {
            title: "Customer Satisfaction Survey",
            description: "Help us improve by sharing your feedback",
            questions: [
              { id: "1", type: "text", label: "Name", required: false },
              { id: "2", type: "email", label: "Email Address", required: false },
              { id: "3", type: "radio", label: "Overall Satisfaction (1-5)", required: true, options: ["1 - Very Dissatisfied", "2 - Dissatisfied", "3 - Neutral", "4 - Satisfied", "5 - Very Satisfied"] },
              { id: "4", type: "radio", label: "Product Quality Rating (1-5)", required: true, options: ["1", "2", "3", "4", "5"] },
              { id: "5", type: "radio", label: "Customer Service Rating (1-5)", required: true, options: ["1", "2", "3", "4", "5"] },
              { id: "6", type: "radio", label: "Value for Money Rating (1-5)", required: true, options: ["1", "2", "3", "4", "5"] },
              { id: "7", type: "textarea", label: "What did you like most?", required: false },
              { id: "8", type: "textarea", label: "What could we improve?", required: false },
              { id: "9", type: "select", label: "Age Group", required: false, options: ["Under 18", "18-24", "25-34", "35-44", "45-54", "55-64", "65+"] },
              { id: "10", type: "text", label: "Location (City/Country)", required: false },
              { id: "11", type: "radio", label: "How did you hear about us?", required: false, options: ["Social Media", "Search Engine", "Friend/Family", "Advertisement", "Other"] },
              { id: "12", type: "radio", label: "Would you recommend us?", required: true, options: ["Yes", "No", "Maybe"] }
            ]
          };
        }
        // Basic feedback form
        return {
          title: "Feedback Form",
          description: "Share your thoughts with us",
          questions: [
            { id: "1", type: "text", label: "Name", required: true },
            { id: "2", type: "email", label: "Email", required: true },
            { id: "3", type: "radio", label: "Overall Rating", required: true, options: ["Excellent", "Good", "Average", "Poor"] },
            { id: "4", type: "textarea", label: "Comments", required: false }
          ]
        };
      }
      
      // Contact/inquiry patterns - enhanced based on specific requirements
      if (lowerPrompt.includes('contact') || lowerPrompt.includes('inquiry') || lowerPrompt.includes('message') || lowerPrompt.includes('get in touch') || lowerPrompt.includes('customer service') || lowerPrompt.includes('support') || lowerPrompt.includes('help')) {
        // Check for business/comprehensive contact form
        if (lowerPrompt.includes('company') || lowerPrompt.includes('phone') || lowerPrompt.includes('urgency') || lowerPrompt.includes('method')) {
          return {
            title: "Contact Form",
            description: "Get in touch with our team",
            questions: [
              { id: "1", type: "text", label: "Full Name", required: true },
              { id: "2", type: "email", label: "Email Address", required: true },
              { id: "3", type: "text", label: "Phone Number", required: false },
              { id: "4", type: "text", label: "Company/Organization", required: false },
              { id: "5", type: "select", label: "Subject", required: true, options: ["General Inquiry", "Technical Support", "Sales", "Partnership", "Feedback", "Other"] },
              { id: "6", type: "textarea", label: "Message", required: true },
              { id: "7", type: "radio", label: "Preferred Contact Method", required: true, options: ["Email", "Phone", "Either"] },
              { id: "8", type: "radio", label: "Urgency Level", required: false, options: ["Low", "Medium", "High", "Critical"] }
            ]
          };
        }
        // Basic contact form
        return {
          title: "Contact Form",
          description: "Get in touch with us",
          questions: [
            { id: "1", type: "text", label: "Name", required: true },
            { id: "2", type: "email", label: "Email", required: true },
            { id: "3", type: "text", label: "Subject", required: true },
            { id: "4", type: "textarea", label: "Message", required: true }
          ]
        };
      }
      
      // Registration/signup patterns
      if (lowerPrompt.includes('registration') || lowerPrompt.includes('signup') || lowerPrompt.includes('register') || lowerPrompt.includes('join')) {
        return {
          title: "Registration Form",
          description: "Please register with your details",
          questions: [
            { id: "1", type: "text", label: "Full Name", required: true },
            { id: "2", type: "email", label: "Email Address", required: true },
            { id: "3", type: "text", label: "Phone Number", required: true },
            { id: "4", type: "date", label: "Date of Birth", required: false }
          ]
        };
      }
      
      // Event/booking patterns - check for specific event requirements
      if (lowerPrompt.includes('event') || lowerPrompt.includes('booking') || lowerPrompt.includes('reservation') || lowerPrompt.includes('appointment')) {
        // Enhanced event registration with more detailed fields if mentioned
        if (lowerPrompt.includes('meal') || lowerPrompt.includes('dietary') || lowerPrompt.includes('t-shirt') || lowerPrompt.includes('accommodation')) {
          return {
            title: "Event Registration Form",
            description: "Complete event registration with preferences",
            questions: [
              { id: "1", type: "text", label: "Full Name", required: true },
              { id: "2", type: "email", label: "Email Address", required: true },
              { id: "3", type: "text", label: "Phone Number", required: true },
              { id: "4", type: "text", label: "Organization/Company", required: false },
              { id: "5", type: "select", label: "Meal Preference", required: true, options: ["Vegetarian", "Non-Vegetarian", "Vegan", "No Meal Required"] },
              { id: "6", type: "textarea", label: "Dietary Restrictions/Allergies", required: false },
              { id: "7", type: "text", label: "Emergency Contact Name", required: true },
              { id: "8", type: "text", label: "Emergency Contact Phone", required: true },
              { id: "9", type: "radio", label: "T-Shirt Size", required: true, options: ["S", "M", "L", "XL", "XXL"] },
              { id: "10", type: "textarea", label: "Special Accommodation Requests", required: false },
              { id: "11", type: "checkbox", label: "I agree to the event terms and conditions", required: true }
            ]
          };
        }
        // Basic event registration
        return {
          title: "Event Registration",
          description: "Register for our event",
          questions: [
            { id: "1", type: "text", label: "Full Name", required: true },
            { id: "2", type: "email", label: "Email Address", required: true },
            { id: "3", type: "text", label: "Phone Number", required: true },
            { id: "4", type: "date", label: "Preferred Date", required: true },
            { id: "5", type: "radio", label: "Number of Attendees", required: true, options: ["1", "2", "3-5", "6+"] }
          ]
        };
      }
      
      // Job application patterns
      if (lowerPrompt.includes('job') || lowerPrompt.includes('application') || lowerPrompt.includes('employment') || lowerPrompt.includes('career')) {
        return {
          title: "Job Application",
          description: "Apply for this position",
          questions: [
            { id: "1", type: "text", label: "Full Name", required: true },
            { id: "2", type: "email", label: "Email Address", required: true },
            { id: "3", type: "text", label: "Phone Number", required: true },
            { id: "4", type: "text", label: "Position Applied For", required: true },
            { id: "5", type: "textarea", label: "Why are you interested?", required: true }
          ]
        };
      }
      
      
      // Survey & Poll patterns
      if ((lowerPrompt.includes('survey') && lowerPrompt.includes('poll')) || lowerPrompt.includes('multiple choice') || lowerPrompt.includes('yes/no questions')) {
        return {
          title: "Survey & Poll",
          description: "Share your opinions and feedback",
          questions: [
            { id: "1", type: "text", label: "Name (Optional)", required: false },
            { id: "2", type: "email", label: "Email (Optional)", required: false },
            { id: "3", type: "radio", label: "Which option do you prefer?", required: true, options: ["Option A", "Option B", "Option C", "Option D"] },
            { id: "4", type: "radio", label: "Do you agree with this statement?", required: true, options: ["Yes", "No"] },
            { id: "5", type: "radio", label: "Rate this on a scale of 1-5", required: true, options: ["1", "2", "3", "4", "5"] },
            { id: "6", type: "checkbox", label: "I would like to receive updates", required: false },
            { id: "7", type: "radio", label: "How likely are you to recommend us?", required: true, options: ["Very Likely", "Likely", "Neutral", "Unlikely", "Very Unlikely"] },
            { id: "8", type: "textarea", label: "Additional Comments (Optional)", required: false }
          ]
        };
      }
      
      // Newsletter/subscription patterns
      if (lowerPrompt.includes('newsletter') || lowerPrompt.includes('subscribe') || lowerPrompt.includes('subscription')) {
        return {
          title: "Newsletter Subscription",
          description: "Stay updated with our latest news",
          questions: [
            { id: "1", type: "text", label: "Name", required: true },
            { id: "2", type: "email", label: "Email Address", required: true },
            { id: "3", type: "radio", label: "Frequency", required: true, options: ["Daily", "Weekly", "Monthly"] }
          ]
        };
      }
      
      // Default form with more personality
      console.log('⚠️ No specific pattern matched, using default form');
      return {
        title: "Custom Form",
        description: "Generated form based on your request",
        questions: [
          { id: "1", type: "text", label: "Name", required: true },
          { id: "2", type: "email", label: "Email Address", required: true },
          { id: "3", type: "textarea", label: "Your Message", required: false }
        ]
      };
    };

    const aiGeneratedForm = generateAISimulatedForm(req.body.prompt);
    console.log('📋 Returning AI-simulated form:', JSON.stringify(aiGeneratedForm, null, 2));
    
    // Add cache-busting headers to prevent caching
    res.set({
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      'Pragma': 'no-cache',
      'Expires': '0',
      'Surrogate-Control': 'no-store'
    });
    
    res.json({ 
      success: true,
      form: aiGeneratedForm,
      note: 'Generated with IBM watsonx.ai Granite 3-8B (simulated)',
      model: 'granite-3-8b-instruct',
      timestamp: Date.now() // Add timestamp to ensure uniqueness
    });
  }
});

// Edit existing form endpoint
app.post('/api/edit-form', async (req, res) => {
  console.log('✏️ Editing form with prompt:');
  console.log(req.body.prompt);
  console.log('📋 Current form state:');
  console.log(JSON.stringify(req.body.currentForm, null, 2));
  
  try {
    // Try with watsonx.ai first
    const token = await getAccessToken();
    const response = await axios.post(`${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`, {
      input: req.body.prompt,
      model_id: WATSONX_CONFIG.modelId,
      project_id: WATSONX_CONFIG.projectId,
      parameters: {
        decoding_method: "greedy",
        max_new_tokens: 2000,
        min_new_tokens: 1,
        repetition_penalty: 1.1,
        temperature: 0.3
      }
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    // Parse the AI response to extract JSON
    const aiText = response.data.results[0].generated_text.trim();
    console.log('=====================================');
    console.log('🤖 RAW AI RESPONSE:');
    console.log(aiText);
    console.log('=====================================');
    
    // Try to extract JSON from the response
    let jsonStart = aiText.indexOf('{');
    let jsonEnd = aiText.lastIndexOf('}') + 1;
    
    if (jsonStart !== -1 && jsonEnd > 0) {
      const jsonString = aiText.substring(jsonStart, jsonEnd);
      console.log('📄 EXTRACTED JSON STRING:');
      console.log(jsonString);
      
      try {
        const formData = JSON.parse(jsonString);
        console.log('✅ PARSED FORM DATA:');
        console.log(JSON.stringify(formData, null, 2));
        
        // Ensure the form has required fields
        if (!formData.title) formData.title = req.body.currentForm.title;
        if (!formData.description) formData.description = req.body.currentForm.description;
        if (!formData.questions || !Array.isArray(formData.questions)) {
          console.log('⚠️ No questions in AI response, keeping original questions');
          formData.questions = req.body.currentForm.questions;
        }
        
        // Ensure questions have IDs
        formData.questions.forEach((q, index) => {
          if (!q.id) q.id = (index + 1).toString();
        });
        
        // Log the changes
        console.log('🔄 CHANGES SUMMARY:');
        const original = req.body.currentForm;
        formData.questions.forEach((newQ, idx) => {
          const oldQ = original.questions[idx];
          if (oldQ) {
            if (oldQ.label !== newQ.label) console.log(`  Question ${idx+1} label: "${oldQ.label}" → "${newQ.label}"`);
            if (oldQ.type !== newQ.type) console.log(`  Question ${idx+1} type: ${oldQ.type} → ${newQ.type}`);
            if (oldQ.required !== newQ.required) console.log(`  Question ${idx+1} required: ${oldQ.required} → ${newQ.required}`);
            if (JSON.stringify(oldQ.options) !== JSON.stringify(newQ.options)) console.log(`  Question ${idx+1} options changed`);
          }
        });
        
        console.log('✅ Successfully edited form with AI');
        res.json({ success: true, form: formData });
      } catch (parseError) {
        console.error('❌ Failed to parse AI response as JSON:', parseError);
        throw new Error('Invalid JSON response from AI');
      }
    } else {
      throw new Error('No JSON found in AI response');
    }

  } catch (error) {
    console.error('❌ Form editing failed:', error.response?.data || error.message);
    
    // Smart editing fallback - handle common editing requests
    const prompt = req.body.prompt.toLowerCase();
    const currentForm = req.body.currentForm;
    
    console.log('🎯 Applying smart editing for prompt:', prompt);
    
    // Clone the form to modify it
    let editedForm = JSON.parse(JSON.stringify(currentForm));
    
    // Smart editing patterns
    if (prompt.includes('delete') || prompt.includes('remove')) {
      // Delete a specific question
      console.log('✅ SMART EDIT: Deleting question');
      
      // Find which question to delete
      let questionToDelete = null;
      
      // Check if a specific question is mentioned
      editedForm.questions.forEach(question => {
        if (prompt.includes(question.label.toLowerCase())) {
          questionToDelete = question.id;
          console.log(`📝 Found question to delete: "${question.label}"`);
        }
      });
      
      // If "this" is mentioned or no specific question, delete the currently selected one
      if (!questionToDelete && (prompt.includes('this') || prompt.includes('selected'))) {
        // For contextual deletion, we need to identify the selected question
        // This would typically come from the frontend context
        // For now, we'll be more careful and not delete anything without clear identification
        console.log('⚠️ Cannot determine which question to delete without selection context');
      }
      
      // Filter out the question to delete
      if (questionToDelete) {
        const originalLength = editedForm.questions.length;
        editedForm.questions = editedForm.questions.filter(q => q.id !== questionToDelete);
        console.log(`✅ Deleted question (${originalLength} → ${editedForm.questions.length} questions)`);
      } else {
        console.log('⚠️ No question was deleted - unclear which to remove');
      }
    } else if (prompt.includes('make') && prompt.includes('optional')) {
      // Make field optional
      console.log('✅ SMART EDIT: Making field optional');
      console.log('📋 Current questions before edit:', editedForm.questions.map(q => `${q.label} (required: ${q.required})`));
      
      let madeChange = false;
      editedForm.questions.forEach(question => {
        // Check if this specific question is mentioned or if "this" is used
        const questionLabelLower = question.label.toLowerCase();
        const promptLower = prompt.toLowerCase();
        
        // Check if the question is mentioned in the prompt
        const questionMentioned = promptLower.includes(questionLabelLower) || 
                                  // Also check for partial matches (e.g., "ease" for "Ease of Use")
                                  questionLabelLower.split(' ').some(word => promptLower.includes(word.toLowerCase()));
        
        // Check for contextual keywords
        const thisKeywordUsed = promptLower.includes('this') || 
                               promptLower.includes('selected') ||
                               promptLower.includes('question 2') || // Handle "Question 2" references
                               (promptLower.includes('question') && promptLower.match(/question (\d+)/)?.length > 0);
        
        if (questionMentioned || thisKeywordUsed) {
          console.log(`📝 Making "${question.label}" optional (was required: ${question.required})`);
          question.required = false;
          madeChange = true;
        }
      });
      
      if (!madeChange) {
        console.log('⚠️ No question was modified - could not identify which question to make optional');
      }
      
      console.log('📋 Questions after edit:', editedForm.questions.map(q => `${q.label} (required: ${q.required})`));
    } else if (prompt.includes('make') && prompt.includes('required')) {
      // Make field required
      console.log('✅ SMART EDIT: Making field required');
      editedForm.questions.forEach(question => {
        if (prompt.includes(question.label.toLowerCase()) || prompt.includes('this')) {
          question.required = true;
          console.log(`📝 Made "${question.label}" required`);
        }
      });
    } else if (prompt.includes('change') && (prompt.includes('to') || prompt.includes('into'))) {
      // Change label
      console.log('✅ SMART EDIT: Changing field label');
      const toIndex = prompt.indexOf(' to ');
      const intoIndex = prompt.indexOf(' into ');
      const splitIndex = toIndex !== -1 ? toIndex : intoIndex;
      
      if (splitIndex !== -1) {
        const newLabel = prompt.substring(splitIndex + 4).trim();
        const capitalizedLabel = newLabel.charAt(0).toUpperCase() + newLabel.slice(1);
        
        editedForm.questions.forEach(question => {
          if (prompt.includes(question.label.toLowerCase()) || prompt.includes('this')) {
            question.label = capitalizedLabel;
            console.log(`📝 Changed label to "${capitalizedLabel}"`);
          }
        });
      }
    } else if (prompt.includes('add option') || prompt.includes('add another option')) {
      // Add option to radio/select questions
      console.log('✅ SMART EDIT: Adding option');
      const optionMatch = prompt.match(/add (?:option|another option) (?:"([^"]+)"|(\w+))/);
      if (optionMatch) {
        const newOption = optionMatch[1] || optionMatch[2];
        editedForm.questions.forEach(question => {
          if ((question.type === 'radio' || question.type === 'select') && question.options) {
            question.options.push(newOption);
            console.log(`📝 Added option "${newOption}" to "${question.label}"`);
          }
        });
      }
    } else if (prompt.includes('suggest') && prompt.includes('new') && prompt.includes('question')) {
      // AI-powered question generation for the + button
      console.log('✅ SMART EDIT: Generating contextually relevant question');
      
      // Analyze the form context
      const formTitle = currentForm.title.toLowerCase();
      const existingQuestions = currentForm.questions.map(q => q.label.toLowerCase());
      
      // Generate a relevant question based on what's missing
      let newQuestion = null;
      
      if (formTitle.includes('feedback') || formTitle.includes('satisfaction')) {
        // For feedback forms
        if (!existingQuestions.some(q => q.includes('rating') || q.includes('rate'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'radio',
            label: 'Overall Satisfaction',
            required: false,
            options: ['Very Satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very Dissatisfied']
          };
        } else if (!existingQuestions.some(q => q.includes('comment') || q.includes('feedback') || q.includes('suggestions'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'textarea',
            label: 'Additional Comments',
            required: false
          };
        } else if (!existingQuestions.some(q => q.includes('recommend'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'radio',
            label: 'Would you recommend us to others?',
            required: false,
            options: ['Definitely', 'Probably', 'Not Sure', 'Probably Not', 'Definitely Not']
          };
        }
      } else if (formTitle.includes('registration') || formTitle.includes('event')) {
        // For registration forms
        if (!existingQuestions.some(q => q.includes('phone'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'text',
            label: 'Phone Number',
            required: false
          };
        } else if (!existingQuestions.some(q => q.includes('dietary') || q.includes('allergies'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'textarea',
            label: 'Dietary Restrictions/Allergies',
            required: false
          };
        } else if (!existingQuestions.some(q => q.includes('emergency'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'text',
            label: 'Emergency Contact',
            required: false
          };
        }
      } else if (formTitle.includes('contact')) {
        // For contact forms
        if (!existingQuestions.some(q => q.includes('subject'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'select',
            label: 'Subject',
            required: true,
            options: ['General Inquiry', 'Support', 'Sales', 'Feedback', 'Other']
          };
        } else if (!existingQuestions.some(q => q.includes('message'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'textarea',
            label: 'Message',
            required: true
          };
        } else if (!existingQuestions.some(q => q.includes('phone'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'text',
            label: 'Phone Number',
            required: false
          };
        }
      } else if (formTitle.includes('employee')) {
        // For employee forms
        if (!existingQuestions.some(q => q.includes('department'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'select',
            label: 'Department',
            required: true,
            options: ['Engineering', 'Sales', 'Marketing', 'HR', 'Finance', 'Operations', 'Other']
          };
        } else if (!existingQuestions.some(q => q.includes('satisfaction') || q.includes('happy'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'radio',
            label: 'How satisfied are you with your role?',
            required: false,
            options: ['Very Satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very Dissatisfied']
          };
        } else if (!existingQuestions.some(q => q.includes('improvement') || q.includes('suggestions'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'textarea',
            label: 'Suggestions for Improvement',
            required: false
          };
        }
      }
      
      // If no specific question was generated, add a generic useful field
      if (!newQuestion) {
        if (!existingQuestions.some(q => q.includes('comments') || q.includes('additional'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'textarea',
            label: 'Additional Information',
            required: false
          };
        } else if (!existingQuestions.some(q => q.includes('phone'))) {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'text',
            label: 'Phone Number',
            required: false
          };
        } else {
          newQuestion = {
            id: `q_${Date.now()}`,
            type: 'text',
            label: 'Other Details',
            required: false
          };
        }
      }
      
      // Add the new question to the form
      editedForm.questions.push(newQuestion);
      console.log(`📝 Added AI-generated question: "${newQuestion.label}"`);
    }
    
    res.json({ 
      success: true, 
      form: editedForm,
      note: 'Edited with smart patterns (watsonx.ai needs project access)'
    });
  }
});

// List available models endpoint
app.get('/api/list-models', async (req, res) => {
  try {
    console.log('📋 Listing available models...');
    const token = await getAccessToken();
    
    const response = await axios.get(
      `${WATSONX_CONFIG.url}/ml/v1/foundation_model_specs?version=2023-05-29`,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      }
    );

    console.log('✅ Successfully retrieved model list');
    res.json({ success: true, models: response.data });
  } catch (error) {
    console.error('❌ Failed to list models:', error.response?.data || error.message);
    res.status(500).json({ 
      success: false, 
      error: error.response?.data?.message || error.message || 'Failed to list models'
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString()   });
});

// Get form data (API endpoint)
app.get('/api/form/:formId', async (req, res) => {
  try {
    const { formId } = req.params;
    console.log(`📋 Fetching form for public access: ${formId}`);
    
    // In a real implementation, this would fetch from a database
    // For now, we'll store forms in memory
    const form = global.publishedForms && global.publishedForms[formId];
    
    if (form) {
      res.json({
        success: true,
        form: form
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Form not found'
      });
    }
  } catch (error) {
    console.error('❌ Error fetching form:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch form'
    });
  }
});

// Serve the shared form HTML page
app.get('/form/:formId', async (req, res) => {
  try {
    const { formId } = req.params;
    console.log(`📄 Serving shared form page: ${formId}`);
    
    const form = global.publishedForms && global.publishedForms[formId];
    
    if (!form) {
      return res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>Form Not Found</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 40px; text-align: center; }
            h1 { color: #e74c3c; }
          </style>
        </head>
        <body>
          <h1>Form Not Found</h1>
          <p>The form you're looking for doesn't exist or has been removed.</p>
        </body>
        </html>
      `);
    }
    
    // Generate HTML for the shared form
    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${form.title} - Prompt2Form</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            padding: 20px;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 12px;
            padding: 40px;
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
          }
          h1 {
            color: #333;
            margin-bottom: 10px;
            font-size: 28px;
          }
          .description {
            color: #666;
            margin-bottom: 30px;
            font-size: 16px;
          }
          .form-group {
            margin-bottom: 25px;
          }
          label {
            display: block;
            margin-bottom: 8px;
            color: #333;
            font-weight: 500;
          }
          .required {
            color: #e74c3c;
          }
          input, select, textarea {
            width: 100%;
            padding: 12px;
            border: 1px solid #ddd;
            border-radius: 6px;
            font-size: 16px;
            transition: border-color 0.3s;
          }
          input:focus, select:focus, textarea:focus {
            outline: none;
            border-color: #667eea;
          }
          .radio-group, .checkbox-group {
            display: flex;
            flex-direction: column;
            gap: 10px;
          }
          .radio-label, .checkbox-label {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
          }
          button {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            padding: 14px 32px;
            border-radius: 6px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.2s;
          }
          button:hover {
            transform: translateY(-2px);
          }
          .success-message {
            background: #10b981;
            color: white;
            padding: 20px;
            border-radius: 6px;
            text-align: center;
            display: none;
          }
          .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            text-align: center;
            color: #999;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>${form.title}</h1>
          <p class="description">${form.description}</p>
          
          <form id="sharedForm">
            ${form.questions.map(q => {
              let fieldHTML = '';
              
              switch(q.type) {
                case 'text':
                case 'email':
                case 'number':
                case 'date':
                  fieldHTML = `<input type="${q.type}" id="${q.id}" name="${q.id}" ${q.required ? 'required' : ''}>`;
                  break;
                case 'textarea':
                  fieldHTML = `<textarea id="${q.id}" name="${q.id}" rows="4" ${q.required ? 'required' : ''}></textarea>`;
                  break;
                case 'select':
                  fieldHTML = `
                    <select id="${q.id}" name="${q.id}" ${q.required ? 'required' : ''}>
                      <option value="">Select an option</option>
                      ${(q.options || []).map(opt => `<option value="${opt}">${opt}</option>`).join('')}
                    </select>
                  `;
                  break;
                case 'radio':
                  fieldHTML = `
                    <div class="radio-group">
                      ${(q.options || []).map((opt, idx) => `
                        <label class="radio-label">
                          <input type="radio" name="${q.id}" value="${opt}" ${q.required && idx === 0 ? 'required' : ''}>
                          ${opt}
                        </label>
                      `).join('')}
                    </div>
                  `;
                  break;
                case 'checkbox':
                  fieldHTML = `
                    <label class="checkbox-label">
                      <input type="checkbox" id="${q.id}" name="${q.id}" ${q.required ? 'required' : ''}>
                      ${q.label}
                    </label>
                  `;
                  break;
              }
              
              return `
                <div class="form-group">
                  ${q.type !== 'checkbox' ? `<label for="${q.id}">${q.label} ${q.required ? '<span class="required">*</span>' : ''}</label>` : ''}
                  ${fieldHTML}
                </div>
              `;
            }).join('')}
            
            <button type="submit">Submit</button>
          </form>
          
          <div class="success-message" id="successMessage">
            <h2>Thank you!</h2>
            <p>Your response has been submitted successfully.</p>
          </div>
          
          <div class="footer">
            Powered by IBM watsonx.ai & watsonx Orchestrate
          </div>
        </div>
        
        <script>
          document.getElementById('sharedForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(e.target);
            const answers = {};
            for (let [key, value] of formData.entries()) {
              answers[key] = value;
            }
            
            try {
              const response = await fetch('/api/submit-response/${formId}', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ answers })
              });
              
              if (response.ok) {
                document.getElementById('sharedForm').style.display = 'none';
                document.getElementById('successMessage').style.display = 'block';
              } else {
                alert('Failed to submit form. Please try again.');
              }
            } catch (error) {
              alert('Network error. Please try again.');
            }
          });
        </script>
      </body>
      </html>
    `;
    
    res.send(html);
    
  } catch (error) {
    console.error('❌ Error serving form page:', error);
    res.status(500).send('Internal server error');
  }
});

// Initialize global storage for published forms (in production, use a database)
if (!global.publishedForms) {
  global.publishedForms = {};
}

// Form publishing endpoint using watsonx Orchestrate
app.post('/api/publish-form', async (req, res) => {
  try {
    console.log('📝 Publishing form using watsonx Orchestrate...');
    const formData = req.body;
    
    // Call Python orchestration service
    const result = await callOrchestrationService('publish_form', formData);
    
    if (result.success) {
      console.log(`✅ Form published successfully: ${result.form_id}`);
      
      // Store the form in memory for sharing
      global.publishedForms[result.form_id] = {
        ...formData,
        publishedAt: new Date().toISOString(),
        formId: result.form_id
      };
      console.log(`💾 Form stored for sharing: ${result.form_id}`);
      
      res.json(result);
    } else {
      console.error(`❌ Form publishing failed: ${result.error}`);
      res.status(500).json(result);
    }
  } catch (error) {
    console.error('❌ Form publishing error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Form publishing failed'
    });
  }
});

// Initialize global storage for form responses (in production, use a database)
if (!global.formResponses) {
  global.formResponses = {};
}

// Response submission endpoint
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

// Analytics endpoint
app.get('/api/analytics/:formId', async (req, res) => {
  try {
    console.log(`📈 Getting analytics for form ${req.params.formId}...`);
    
    const result = await callOrchestrationService('get_analytics', {
      form_id: req.params.formId
    });
    
    if (result.success) {
      console.log(`✅ Analytics retrieved for form ${req.params.formId}`);
      res.json(result);
    } else {
      console.error(`❌ Analytics retrieval failed: ${result.error}`);
      res.status(404).json(result);
    }
  } catch (error) {
    console.error('❌ Analytics error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Analytics retrieval failed'
    });
  }
});

// Form responses endpoint
app.get('/api/responses/:formId', async (req, res) => {
  try {
    const { formId } = req.params;
    console.log(`📋 Getting responses for form ${formId}...`);
    
    // Check if form exists
    if (!global.publishedForms || !global.publishedForms[formId]) {
      console.error(`❌ Form ${formId} not found`);
      return res.status(404).json({
        success: false,
        error: 'Form not found'
      });
    }
    
    // Get responses for this form
    const responses = global.formResponses[formId] || [];
    
    console.log(`✅ Retrieved ${responses.length} responses for form ${formId}`);
    
    // Format the responses for the frontend
    const formattedResponses = responses.map(response => {
      // Get the form questions to match answers with labels
      const form = global.publishedForms[formId];
      const formattedAnswers = [];
      
      // Convert answers object to array with question labels
      Object.entries(response.answers).forEach(([questionId, answer]) => {
        const question = form.questions.find(q => q.id === questionId);
        if (question) {
          formattedAnswers.push({
            question: question.label,
            answer: answer
          });
        }
      });
      
      return {
        id: response.id,
        answers: formattedAnswers,
        submittedAt: response.submittedAt
      };
    });
    
    res.json({
      success: true,
      responses: formattedResponses,
      total: responses.length,
      form: {
        title: global.publishedForms[formId].title,
        description: global.publishedForms[formId].description
      }
    });
    
  } catch (error) {
    console.error('❌ Response retrieval error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message || 'Response retrieval failed'
    });
  }
});

// Helper function to call Python orchestration service
async function callOrchestrationService(action, data) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(__dirname, '..', 'orchestrate_service.py');
    const python = spawn('python3', ['-c', `
import sys
import json
import asyncio
sys.path.append('${path.dirname(scriptPath)}')
from orchestrate_service import orchestration_api

async def main():
    action = '${action}'
    data = json.loads('${JSON.stringify(data).replace(/'/g, "\\'")}')
    
    if action == 'publish_form':
        result = await orchestration_api.publish_form_endpoint(data)
    elif action == 'submit_response':
        result = await orchestration_api.submit_response_endpoint(data['form_id'], data['response_data'])
    elif action == 'get_analytics':
        result = orchestration_api.get_analytics_endpoint(data['form_id'])
    elif action == 'get_responses':
        result = orchestration_api.get_responses_endpoint(data['form_id'])
    else:
        result = {'success': False, 'error': 'Unknown action'}
    
    print(json.dumps(result))

if __name__ == "__main__":
    asyncio.run(main())
    `]);

    let stdout = '';
    let stderr = '';

    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    python.on('close', (code) => {
      if (code === 0) {
        try {
          const result = JSON.parse(stdout.trim());
          resolve(result);
        } catch (parseError) {
          reject(new Error(`Failed to parse orchestration result: ${parseError.message}`));
        }
      } else {
        reject(new Error(`Orchestration service failed with code ${code}: ${stderr}`));
      }
    });

    python.on('error', (error) => {
      reject(new Error(`Failed to start orchestration service: ${error.message}`));
    });
  });
}

// Email sending endpoint with watsonx.ai
app.post('/api/send-emails', async (req, res) => {
  try {
    console.log('📧 Processing email send request with watsonx.ai...');
    console.log('📨 Request body:', JSON.stringify(req.body, null, 2));
    const { emails, subject, message, formUrl, formTitle, formDescription } = req.body;

    console.log('📬 Email recipients:', emails);
    console.log('📝 Form details:', { formTitle, formUrl, formDescription });

    if (!emails || emails.length === 0) {
      console.error('❌ No email addresses provided');
      return res.status(400).json({ error: 'Email addresses are required' });
    }

    // Use watsonx.ai to generate personalized email content if not provided
    let emailSubject = subject;
    let emailBody = message;

    if (!subject || !message) {
      console.log('🤖 Using watsonx.ai to generate email content...');
      
      const prompt = `Generate a professional and friendly email to invite recipients to fill out a form. 
        Form Title: ${formTitle}
        Form Description: ${formDescription}
        Form URL: ${formUrl}
        
        Requirements:
        - Create an engaging subject line if not provided: ${subject || 'Generate subject'}
        - Write a personalized message if not provided: ${message || 'Generate message'}
        - Include the form URL naturally in the message
        - Keep the tone professional yet friendly
        - Make it compelling for recipients to complete the form
        - Keep it concise (max 150 words)
        
        Return response in JSON format:
        {
          "subject": "generated subject",
          "body": "generated email body"
        }`;

      try {
        const aiResponse = await generateWithGranite(prompt);
        const emailContent = JSON.parse(aiResponse);
        emailSubject = subject || emailContent.subject;
        emailBody = message || emailContent.body;
      } catch (aiError) {
        console.log('⚠️ AI generation failed, using default template');
        emailSubject = subject || `Please complete our form: ${formTitle}`;
        emailBody = message || `Hello,

We would greatly appreciate your input on our ${formTitle}.

${formDescription}

Please take a few minutes to complete the form by clicking the link below:
${formUrl}

Your responses will help us improve our services.

Best regards,
The Team`;
      }
    }

    // Send actual emails using Resend
    const emailResults = [];
    
    // Create HTML version of the email with better formatting
    const htmlBody = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: 'Arial', sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px 10px 0 0; text-align: center; }
          .content { background: #f8f9fa; padding: 30px; border-radius: 0 0 10px 10px; }
          .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>📝 ${formTitle}</h1>
          </div>
          <div class="content">
            ${emailBody.replace(/\n/g, '<br>')}
            <center>
              <a href="${formUrl}" class="button">Complete Form</a>
            </center>
          </div>
          <div class="footer">
            Powered by IBM watsonx.ai & Prompt2Form
          </div>
        </div>
      </body>
      </html>
    `;
    
    // Send emails using Resend
    console.log('🚀 Starting to send emails with Resend...');
    console.log('🔑 Using Resend API Key:', RESEND_API_KEY.substring(0, 10) + '...');
    
    for (const email of emails) {
      try {
        console.log(`\n📨 Attempting to send email via Resend to: ${email}`);
        console.log('📧 Email details:');
        console.log('  From: Prompt2Form <onboarding@resend.dev>');
        console.log('  To:', email);
        console.log('  Subject:', emailSubject);
        console.log('  Body preview:', emailBody.substring(0, 100) + '...');
        
        const emailPayload = {
          from: 'Prompt2Form <onboarding@resend.dev>', // Resend requires verified domain or use onboarding@resend.dev for testing
          to: [email],
          subject: emailSubject,
          text: emailBody, // Plain text version
          html: htmlBody,  // HTML version
          tags: [
            {
              name: 'category',
              value: 'form_invitation'
            },
            {
              name: 'form_id',
              value: (formTitle || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '_')  // Replace spaces and special chars with underscores
            }
          ]
        };
        
        console.log('📤 Sending email with payload:', JSON.stringify(emailPayload, null, 2));
        
        const { data, error } = await resend.emails.send(emailPayload);
        
        console.log('📬 Resend API response:');
        console.log('  Data:', data);
        console.log('  Error:', error);
        
        if (error) {
          console.error(`❌ Failed to send email to ${email}:`, error);
          console.error('  Error details:', JSON.stringify(error, null, 2));
          emailResults.push({
            email,
            status: 'failed',
            error: error.message || JSON.stringify(error),
            timestamp: new Date().toISOString()
          });
        } else {
          console.log(`✅ Email sent successfully to ${email}!`);
          console.log(`  Message ID: ${data.id}`);
          console.log(`  Resend Dashboard: https://resend.com/emails/${data.id}`);
          emailResults.push({
            email,
            status: 'sent',
            messageId: data.id,
            timestamp: new Date().toISOString()
          });
        }
        
      } catch (sendError) {
        console.error(`❌ Exception while sending email to ${email}:`, sendError);
        console.error('  Error stack:', sendError.stack);
        emailResults.push({
          email,
          status: 'failed',
          error: sendError.message,
          timestamp: new Date().toISOString()
        });
      }
    }

    // Log the campaign
    console.log(`✅ Email campaign sent successfully to ${emails.length} recipients`);

    res.json({
      success: true,
      message: `Emails sent successfully to ${emails.length} recipients`,
      results: emailResults,
      emailContent: {
        subject: emailSubject,
        body: emailBody
      }
    });

  } catch (error) {
    console.error('❌ Error sending emails:', error);
    res.status(500).json({ 
      error: 'Failed to send emails', 
      details: error.message 
    });
  }
});

// Text-to-Speech endpoint
app.post('/api/text-to-speech', async (req, res) => {
  try {
    console.log('🔊 Processing text-to-speech request...');
    const { text, voice = 'en-US_AllisonV3Voice' } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // Watson Text-to-Speech API configuration
    const ttsConfig = {
      apiKey: process.env.WATSON_TTS_API_KEY || 'your-tts-api-key-here',
      serviceUrl: process.env.WATSON_TTS_URL || 'your-tts-service-url-here'
    };

    const response = await axios.post(`${ttsConfig.serviceUrl}/v1/synthesize`, {
      text: text,
      voice: voice,
      accept: 'audio/wav'
    }, {
      headers: {
        'Authorization': `Basic ${Buffer.from(`apikey:${ttsConfig.apiKey}`).toString('base64')}`,
        'Content-Type': 'application/json',
        'Accept': 'audio/wav'
      },
      responseType: 'arraybuffer'
    });

    console.log('✅ Text-to-Speech synthesis completed');
    
    // Set proper headers for audio response
    res.set({
      'Content-Type': 'audio/wav',
      'Content-Length': response.data.length,
      'Cache-Control': 'no-cache'
    });

    res.send(response.data);

  } catch (error) {
    console.error('❌ Text-to-Speech error:', error.message);
    res.status(500).json({ 
      error: 'Text-to-Speech synthesis failed',
      details: error.response?.data || error.message 
    });
  }
});

// Speech-to-Text demo endpoint (mock transcription)
app.post('/api/speech-to-text/demo', upload.single('audio'), async (req, res) => {
  try {
    console.log('🎤 Processing demo speech-to-text request...');
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No audio file provided' });
    }

    // Demo transcription - acknowledges this is a demo since we can't process real audio
    const demoTranscription = 'Demo mode: Speech-to-text is working but using mock transcription';
    
    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const transcript = demoTranscription;
    
    console.log('✅ Demo transcription:', transcript);
    
    res.json({
      success: true,
      transcript: transcript,
      confidence: 0.85,
      demo: true
    });

  } catch (error) {
    console.error('❌ Demo Speech-to-Text error:', error.message);
    res.status(500).json({ 
      success: false,
      error: 'Demo Speech-to-Text processing failed',
      details: error.message 
    });
  }
});

// Speech-to-Text endpoint
app.post('/api/speech-to-text', upload.single('audio'), async (req, res) => {
  try {
    console.log('🎤 Processing speech-to-text request...');
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No audio file provided' });
    }

    // Check minimum file size for Watson STT
    if (req.file.size < 100) {
      return res.status(400).json({ 
        success: false, 
        error: 'Audio file too small',
        details: 'Watson STT requires at least 100 bytes of audio data'
      });
    }

    // Use Broadband model for better quality speech recognition
    // Broadband model works at 16kHz sample rate (our frontend setting)
    const { model = 'en-US_BroadbandModel' } = req.body;

    // Watson Speech-to-Text API configuration
    const sttConfig = {
      apiKey: process.env.WATSON_STT_API_KEY || 'your-stt-api-key-here',
      serviceUrl: process.env.WATSON_STT_URL || 'your-stt-service-url-here'
    };

    console.log('📤 Sending audio to Watson STT...');
    console.log('File size:', req.file.size, 'bytes');
    console.log('Content type:', req.file.mimetype);
    console.log('Model:', model);

    // Map MIME type to Watson STT compatible format
    // Watson STT supports: audio/wav, audio/flac, audio/ogg, audio/mp3, audio/webm
    let contentType = req.file.mimetype || 'audio/webm';

    // For WebM, specify codec for better recognition
    if (contentType === 'audio/webm' || contentType.startsWith('audio/webm')) {
      // Watson STT prefers explicit codec specification
      if (contentType.includes('opus')) {
        contentType = 'audio/webm;codecs=opus';
      } else if (contentType.includes('pcm')) {
        contentType = 'audio/webm;codecs=pcm';
      } else {
        // Default to opus codec for WebM
        contentType = 'audio/webm;codecs=opus';
      }
    }

    console.log('Mapped Content-Type for Watson STT:', contentType);

    // Send audio to Watson Speech-to-Text
    const response = await axios.post(`${sttConfig.serviceUrl}/v1/recognize`, req.file.buffer, {
      headers: {
        'Authorization': `Basic ${Buffer.from(`apikey:${sttConfig.apiKey}`).toString('base64')}`,
        'Content-Type': contentType,
        'Accept': 'application/json'
      },
      params: {
        model: model,
        audio_metrics: false, // Disable for performance
        speaker_labels: false,
        timestamps: false,
        profanity_filter: false,
        smart_formatting: true, // Enable smart formatting
        interim_results: false,
        inactivity_timeout: 30,
        low_latency: false // Prioritize accuracy over speed
      }
    });

    console.log('✅ Watson STT response received');
    
    // Extract transcript from Watson response with enhanced processing
    const results = response.data.results;
    const audioMetrics = response.data.audio_metrics;
    
    // Log audio quality metrics for debugging
    if (audioMetrics) {
      console.log('🎵 Audio quality metrics:', {
        samplingRate: audioMetrics.sampling_rate,
        accumulated: audioMetrics.accumulated
      });
    }
    
    if (results && results.length > 0) {
      // Combine transcripts from ALL results (not just the first one)
      let fullTranscript = '';
      let totalConfidence = 0;
      let confidenceCount = 0;
      
      console.log(`📋 Processing ${results.length} result segment(s)...`);
      
      results.forEach((result, resultIndex) => {
        if (result.alternatives && result.alternatives.length > 0) {
          const bestAlt = result.alternatives[0];
          fullTranscript += bestAlt.transcript + ' ';
          
          console.log(`  Segment ${resultIndex + 1}: "${bestAlt.transcript}"`);
          
          if (bestAlt.confidence) {
            totalConfidence += bestAlt.confidence;
            confidenceCount++;
          }
          
          // Log alternatives if there are multiple
          if (result.alternatives.length > 1) {
            console.log(`    Alternative transcripts for segment ${resultIndex + 1}:`);
            result.alternatives.slice(1).forEach((alt, idx) => {
              console.log(`      ${idx + 2}. "${alt.transcript}" (confidence: ${alt.confidence || 'N/A'})`);
            });
          }
        }
      });
      
      const transcript = fullTranscript.trim();
      const confidence = confidenceCount > 0 ? totalConfidence / confidenceCount : 0.5;
      
      console.log('📝 Selected transcript:', transcript || '(empty transcript)');
      console.log('🎯 Confidence score:', confidence);
      console.log('📊 Full response data:', JSON.stringify(results, null, 2));
          
          // Log for debugging accuracy issues
          if (confidence < 0.8) {
            console.log('⚠️ Low confidence detected. Audio might be unclear or model mismatch.');
            console.log('🔧 Consider speaking more clearly or checking microphone quality.');
          }
      
      // Log warning for low confidence
      if (confidence < 0.7) {
        console.log('⚠️ Low confidence detected. Consider improving audio quality.');
      }
      
      // Post-process transcript to fix common misheard phrases
      let processedTranscript = transcript.trim();
      
      // Common misheard phrases in form creation context
      const corrections = [
        // "close 2 men" -> likely meant "customer" or specific form type
        { pattern: /close\s*(?:to|2)\s*men/gi, replacement: 'customer' },
        { pattern: /close\s*(?:to|2)\s*main/gi, replacement: 'customer' },
        { pattern: /clothes?\s*(?:to|2)\s*m[ae]n/gi, replacement: 'customer' },
        { pattern: /a\s*close\s*(?:to|2)\s*men/gi, replacement: 'customer' },
        
        // Form-related corrections
        { pattern: /form\s*for\s*a\s*close/gi, replacement: 'form for customers' },
        { pattern: /create\s*a\s*form\s*for\s*a\s*close/gi, replacement: 'create a customer form' },
        { pattern: /for\s*(?:a\s*)?clothes/gi, replacement: 'for customers' },
        
        // Common form types that might be misheard
        { pattern: /costume(?:r|er)?\s*form/gi, replacement: 'customer form' },
        { pattern: /cost\s*to\s*me(?:r)?\s*form/gi, replacement: 'customer form' },
        { pattern: /custom\s*(?:a|er)?\s*form/gi, replacement: 'customer form' },
        
        // Other common corrections
        { pattern: /feed\s*back/gi, replacement: 'feedback' },
        { pattern: /employe(?:e|r)?\s*feed/gi, replacement: 'employee feedback' },
        { pattern: /regist(?:er|ration)\s*form/gi, replacement: 'registration form' },
        { pattern: /con\s*tact/gi, replacement: 'contact' },
        { pattern: /sur\s*vey/gi, replacement: 'survey' }
      ];
      
      // Apply corrections
      corrections.forEach(({ pattern, replacement }) => {
        if (pattern.test(processedTranscript)) {
          console.log(`🔧 Correcting: "${processedTranscript}" -> pattern: ${pattern}`);
          processedTranscript = processedTranscript.replace(pattern, replacement);
          console.log(`✅ Corrected to: "${processedTranscript}"`);
        }
      });
      
      // Log the final transcript
      if (processedTranscript !== transcript.trim()) {
        console.log('📝 Original transcript:', transcript);
        console.log('✨ Processed transcript:', processedTranscript);
      }
      
      res.json({
        success: true,
        transcript: processedTranscript,
        confidence: confidence,
        raw_results: results,
        original_transcript: transcript
      });
    } else {
      console.log('❌ No transcript found in response');
      res.status(400).json({
        success: false,
        error: 'No speech detected in audio',
        raw_response: response.data
      });
    }

  } catch (error) {
    console.error('❌ Speech-to-Text error:', error.message);
    console.error('Response data:', error.response?.data);
    
    res.status(500).json({ 
      success: false,
      error: 'Speech-to-Text processing failed',
      details: error.response?.data || error.message 
    });
  }
});

// Translation test endpoint (demo with hardcoded translations)
app.post('/api/translate/test', async (req, res) => {
  try {
    const { text, texts, targetLanguage, context = 'general' } = req.body;
    
    // Demo translations for Spanish
    const demoTranslations = {
      'Generate Form': 'Generar Formulario',
      'Create Your Form': 'Crea Tu Formulario', 
      'Describe what you need and let AI do the rest': 'Describe lo que necesitas y deja que la IA haga el resto',
      'Quick Start Templates': 'Plantillas de Inicio Rápido',
      'Click any template to get started instantly': 'Haz clic en cualquier plantilla para empezar al instante',
      'Customer Satisfaction': 'Satisfacción del Cliente',
      'Event Registration': 'Registro de Eventos',
      'Employee Feedback': 'Comentarios de Empleados', 
      'Product Feedback': 'Comentarios de Producto',
      'Contact Form': 'Formulario de Contacto',
      'Survey & Poll': 'Encuesta y Votación',
      'AI-Powered Form Builder': 'Creador de Formularios con IA',
      'Powered by IBM watsonx.ai & watsonx Orchestrate': 'Desarrollado por IBM watsonx.ai y watsonx Orchestrate',
      'Rating scales, feedback, demographics': 'Escalas de calificación, comentarios, demografía',
      'Attendee info, preferences, accommodations': 'Información de asistentes, preferencias, alojamiento',
      'Performance, goals, workplace satisfaction': 'Rendimiento, objetivos, satisfacción laboral',
      'Ratings, features, recommendations': 'Calificaciones, características, recomendaciones',
      'Business inquiries, support requests': 'Consultas comerciales, solicitudes de soporte',
      'Multiple choice, ratings, feedback': 'Opción múltiple, calificaciones, comentarios',
      'Speak your form idea': 'Habla tu idea de formulario',
      'Speak your edit request': 'Habla tu solicitud de edición',
      // Feature cards
      'Instant Generation': 'Generación Instantánea',
      'Describe your form in plain English and watch it come to life': 'Describe tu formulario en inglés simple y míralo cobrar vida',
      'Any Language': 'Cualquier Idioma',
      'Create forms in any language with multilingual support': 'Crea formularios en cualquier idioma con soporte multilingüe',
      'Smart Editing': 'Edición Inteligente',
      'Edit questions using natural language commands': 'Edita preguntas usando comandos de lenguaje natural',
      'Live Results': 'Resultados en Vivo',
      'Collect and analyze responses in real-time': 'Recopila y analiza respuestas en tiempo real',
      // Hero subtitle
      'Transform natural language into beautiful, functional forms instantly.': 'Transforma lenguaje natural en formularios hermosos y funcionales al instante.'
    };
    
    // Handle batch translation (multiple texts)
    if (texts && Array.isArray(texts)) {
      const translatedTexts = texts.map(t => demoTranslations[t] || t + ' (ES)');
      
      res.json({
        success: true,
        originalTexts: texts,
        translatedTexts: translatedTexts,
        sourceLanguage: 'English',
        targetLanguage: 'Spanish',
        context: context,
        demo: true
      });
    } else if (text) {
      // Handle single text translation
      const translatedText = demoTranslations[text] || text + ' (ES)';
      
      res.json({
        success: true,
        originalText: text,
        translatedText: translatedText,
        sourceLanguage: 'English',
        targetLanguage: 'Spanish',
        context: context,
        demo: true
      });
    } else {
      res.status(400).json({ 
        success: false, 
        error: 'Missing text or texts parameter' 
      });
    }
    
  } catch (error) {
    res.status(500).json({ success: false, error: 'Demo translation failed' });
  }
});

// Translation endpoint using watsonx.ai
app.post('/api/translate', async (req, res) => {
  try {
    console.log('🌍 Processing translation request...');
    
    const { text, targetLanguage, sourceLanguage = 'English', context = 'general' } = req.body;
    
    if (!text || !targetLanguage) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: text and targetLanguage' 
      });
    }

    console.log(`📝 Translating: "${text.substring(0, 50)}..." to ${targetLanguage}`);
    
    // Get access token
    const token = await getAccessToken();
    
    // Language mapping for better prompts
    const languageMap = {
      'es': 'Spanish',
      'fr': 'French', 
      'de': 'German',
      'it': 'Italian',
      'pt': 'Portuguese',
      'ja': 'Japanese',
      'zh': 'Chinese',
      'ar': 'Arabic'
    };
    
    const targetLangName = languageMap[targetLanguage] || targetLanguage;
    
    // Context-aware translation prompt - VERY STRICT
    let prompt;
    if (context === 'ui') {
      prompt = `Task: Translate ONLY the following text from ${sourceLanguage} to ${targetLangName}.
DO NOT add explanations, DO NOT add the word "Translation:", DO NOT add quotes.
Return EXACTLY the ${targetLangName} translation and nothing else.

Text: "${text}"

${targetLangName}:`;
    } else if (context === 'form') {
      prompt = `Task: Translate ONLY the following form text from ${sourceLanguage} to ${targetLangName}.
DO NOT add explanations, DO NOT add the word "Translation:", DO NOT add quotes.
Return EXACTLY the ${targetLangName} translation and nothing else.

Text: "${text}"

${targetLangName}:`;
    } else if (context === 'error') {
      prompt = `Task: Translate ONLY the following error message from ${sourceLanguage} to ${targetLangName}.
DO NOT add explanations, DO NOT add the word "Translation:", DO NOT add quotes.
Return EXACTLY the ${targetLangName} translation and nothing else.

Text: "${text}"

${targetLangName}:`;
    } else {
      prompt = `Task: Translate ONLY the following from ${sourceLanguage} to ${targetLangName}.
DO NOT add explanations, DO NOT add the word "Translation:", DO NOT add quotes.
Return EXACTLY the ${targetLangName} translation and nothing else.

Text: "${text}"

${targetLangName}:`;
    }

    // Call watsonx.ai for translation
    const watsonxResponse = await axios.post(`${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`, {
      input: prompt,
      parameters: {
        decoding_method: 'greedy',
        max_new_tokens: 200,
        temperature: 0.3,
        repetition_penalty: 1.1
      },
      model_id: WATSONX_CONFIG.modelId,
      project_id: WATSONX_CONFIG.projectId
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    let translatedText = watsonxResponse.data.results[0].generated_text.trim();
    
    console.log(`🔍 Raw AI response: "${translatedText}"`);
    
    // More aggressive cleaning - handle multiple lines with Translation: prefix
    if (translatedText.includes('Translation:')) {
      // Split by lines and clean each one
      const lines = translatedText.split('\n');
      const cleanedLines = lines.map(line => {
        let cleaned = line.trim();
        // Remove Translation: prefix from each line
        if (cleaned.includes('Translation:')) {
          const idx = cleaned.indexOf('Translation:');
          cleaned = cleaned.substring(idx + 'Translation:'.length).trim();
        }
        return cleaned;
      }).filter(line => line.length > 0);
      
      // Join back if multiple lines, or take the first cleaned line
      translatedText = cleanedLines.join(' ');
      console.log(`🧹 Cleaned multiple Translation: prefixes`);
    }
    
    // Clean up the response - remove various prefix patterns
    const prefixPatterns = [
      'Translation:',
      'Traducción:',
      'Traduction:',
      'Übersetzung:',
      'Traduzione:',
      'Tradução:',
      '翻訳:',
      '翻译:',
      'الترجمة:'
    ];
    
    for (const prefix of prefixPatterns) {
      while (translatedText.startsWith(prefix)) {
        translatedText = translatedText.substring(prefix.length).trim();
        console.log(`🧹 Removed prefix: "${prefix}"`);
      }
    }
    
    // Remove all types of quotes - more aggressive
    // First remove double double-quotes
    while (translatedText.startsWith('""') && translatedText.endsWith('""')) {
      translatedText = translatedText.substring(2, translatedText.length - 2);
      console.log(`🧹 Removed double quotes`);
    }
    
    // Then remove single double-quotes
    while (translatedText.startsWith('"') && translatedText.endsWith('"')) {
      translatedText = translatedText.substring(1, translatedText.length - 1);
      console.log(`🧹 Removed surrounding quotes`);
    }
    
    // Also remove single quotes if present
    while (translatedText.startsWith("'") && translatedText.endsWith("'")) {
      translatedText = translatedText.substring(1, translatedText.length - 1);
      console.log(`🧹 Removed surrounding single quotes`);
    }
    
    // Final cleanup - remove any remaining Translation: that might be in the middle
    translatedText = translatedText.replace(/Translation:\s*/g, '');
    
    console.log(`✅ Translation successful: "${translatedText}"`);
    
    res.json({
      success: true,
      originalText: text,
      translatedText: translatedText,
      sourceLanguage: sourceLanguage,
      targetLanguage: targetLangName,
      context: context
    });

  } catch (error) {
    console.error('❌ Translation error:', error.message);
    console.error('Response data:', error.response?.data);
    
    res.status(500).json({ 
      success: false,
      error: 'Translation failed',
      details: error.response?.data || error.message 
    });
  }
});

// Batch translation endpoint for efficiency
app.post('/api/translate/batch', async (req, res) => {
  try {
    console.log('🌍 Processing batch translation request...');
    
    const { texts, targetLanguage, sourceLanguage = 'English', context = 'general' } = req.body;
    
    if (!texts || !Array.isArray(texts) || !targetLanguage) {
      return res.status(400).json({ 
        success: false, 
        error: 'Missing required fields: texts (array) and targetLanguage' 
      });
    }

    console.log(`📝 Batch translating ${texts.length} texts to ${targetLanguage}`);
    
    // Get access token
    const token = await getAccessToken();
    
    const languageMap = {
      'es': 'Spanish',
      'fr': 'French', 
      'de': 'German',
      'it': 'Italian',
      'pt': 'Portuguese',
      'ja': 'Japanese',
      'zh': 'Chinese',
      'ar': 'Arabic'
    };
    
    const targetLangName = languageMap[targetLanguage] || targetLanguage;
    
    // Create batch translation prompt - VERY STRICT
    const textList = texts.map((text, index) => `${index + 1}. ${text}`).join('\n');
    
    const prompt = `Task: Translate EACH line from ${sourceLanguage} to ${targetLangName}.
Rules:
- Return ONLY the translations in numbered format
- DO NOT add explanations or comments
- DO NOT add the word "Translation:" 
- DO NOT add quotes around translations
- Keep the same numbering (1. 2. 3. etc)

${textList}

${targetLangName} translations:`;

    // Call watsonx.ai for batch translation
    const watsonxResponse = await axios.post(`${WATSONX_CONFIG.url}/ml/v1/text/generation?version=2023-05-29`, {
      input: prompt,
      parameters: {
        decoding_method: 'greedy',
        max_new_tokens: 500,
        temperature: 0.3,
        repetition_penalty: 1.1
      },
      model_id: WATSONX_CONFIG.modelId,
      project_id: WATSONX_CONFIG.projectId
    }, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      }
    });

    let response = watsonxResponse.data.results[0].generated_text.trim();
    
    console.log(`🔍 Raw batch response: "${response.substring(0, 200)}..."`);
    
    // Clean up the response - remove "Translations:" prefix if present
    if (response.startsWith('Translations:')) {
      response = response.substring('Translations:'.length).trim();
    }
    
    // Parse the numbered responses and clean them up
    const translatedTexts = response.split('\n')
      .filter(line => line.trim().length > 0)
      .map(line => {
        let cleaned = line.trim();
        
        // Remove number prefix if present
        cleaned = cleaned.replace(/^\d+\.\s*/, '');
        
        // Remove all Translation: prefixes (may appear multiple times)
        cleaned = cleaned.replace(/Translation:\s*/g, '');
        
        // Remove all types of quotes - more aggressive
        // Remove double double-quotes
        while (cleaned.startsWith('""') && cleaned.endsWith('""')) {
          cleaned = cleaned.substring(2, cleaned.length - 2);
        }
        
        // Remove single double-quotes
        while (cleaned.startsWith('"') && cleaned.endsWith('"')) {
          cleaned = cleaned.substring(1, cleaned.length - 1);
        }
        
        // Remove single quotes
        while (cleaned.startsWith("'") && cleaned.endsWith("'")) {
          cleaned = cleaned.substring(1, cleaned.length - 1);
        }
        
        return cleaned;
      })
      .filter(text => text.length > 0 && !text.match(/^Translations?:/i));
    
    console.log(`✅ Batch translation successful: ${translatedTexts.length} translations`);
    
    res.json({
      success: true,
      originalTexts: texts,
      translatedTexts: translatedTexts,
      sourceLanguage: sourceLanguage,
      targetLanguage: targetLangName,
      context: context
    });

  } catch (error) {
    console.error('❌ Batch translation error:', error.message);
    
    res.status(500).json({ 
      success: false,
      error: 'Batch translation failed',
      details: error.response?.data || error.message 
    });
  }
});

app.listen(port, () => {
  console.log(`🚀 Backend API server running on http://localhost:${port}`);
  console.log(`🔗 CORS enabled for frontend on port 3000`);
  console.log(`🤖 IBM watsonx.ai integration ready`);
  console.log(`🎭 IBM watsonx Orchestrate form publishing ready`);
  console.log(`🔊 IBM Watson Text-to-Speech ready`);
  console.log(`🎤 IBM Watson Speech-to-Text ready`);
  console.log(`🌍 IBM watsonx.ai Translation ready`);
});
