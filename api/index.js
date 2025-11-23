// Vercel serverless function wrapper for Express app
const app = require('../backend/vercel-server');

// Export as both default and named export for Vercel compatibility
module.exports = app;
module.exports.default = app;
