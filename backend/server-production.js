const express = require('express');
const path = require('path');
const cors = require('cors');

// Import the existing server configuration
const server = require('./server');

// Serve static files from the React build
const app = server.app || express();
const buildPath = path.join(__dirname, 'public');

// Serve static files
app.use(express.static(buildPath));

// Handle React routing - serve index.html for all non-API routes
app.get('*', (req, res) => {
  // Don't serve index.html for API routes
  if (!req.path.startsWith('/api') && !req.path.startsWith('/form')) {
    res.sendFile(path.join(buildPath, 'index.html'));
  }
});

// Production error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`🚀 Production server running on port ${PORT}`);
  console.log(`📦 Serving static files from ${buildPath}`);
  console.log(`🌐 Application URL: http://localhost:${PORT}`);
});