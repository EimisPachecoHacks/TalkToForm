// Minimal test server to verify Express is working
const express = require('express');
const cors = require('cors');

const app = express();
const port = 8001; // Different port to avoid conflict

// Middleware
app.use(cors());
app.use(express.json());

// Simple test routes
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'Test server is working!' });
});

app.post('/api/test', (req, res) => {
  res.json({ success: true, message: 'POST endpoint works!', body: req.body });
});

app.post('/api/generate-form', (req, res) => {
  res.json({
    success: true,
    form: {
      title: "Test Form",
      description: "This is a test",
      questions: [
        { id: "1", type: "text", label: "Name", required: true }
      ]
    }
  });
});

// Start server
app.listen(port, () => {
  console.log(`✅ Test server running on http://localhost:${port}`);
  console.log(`📍 Test endpoints:`);
  console.log(`   GET  http://localhost:${port}/health`);
  console.log(`   POST http://localhost:${port}/api/test`);
  console.log(`   POST http://localhost:${port}/api/generate-form`);
});
