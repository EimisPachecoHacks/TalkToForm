# Security Configuration Guide

## ⚠️ IMPORTANT: Protecting Your API Keys

This application uses several API keys that MUST be kept secret. Follow these guidelines to ensure your keys are never exposed.

## Quick Setup

1. **Copy the example environment file:**
   ```bash
   cp .env.example backend/.env
   ```

2. **Add your actual API keys to `backend/.env`:**
   - This file is already in `.gitignore` and will NOT be committed
   - Never share this file or its contents

3. **Verify `.gitignore` is working:**
   ```bash
   git status
   # The .env file should NOT appear in the list
   ```

## Required API Keys

You need to set these environment variables in your `backend/.env` file:

### IBM watsonx.ai
- `IBM_CLOUD_API_KEY` - Your IBM Cloud API key
- `IBM_PROJECT_ID` - Your watsonx.ai project ID

### Watson Services
- `WATSON_STT_API_KEY` - Speech-to-Text API key
- `WATSON_STT_URL` - Speech-to-Text service URL
- `WATSON_TTS_API_KEY` - Text-to-Speech API key  
- `WATSON_TTS_URL` - Text-to-Speech service URL

### Email Service
- `RESEND_API_KEY` - Resend email service API key

## Security Best Practices

### ✅ DO:
- Store all sensitive keys in `.env` files
- Use environment variables in production
- Rotate API keys regularly
- Use different keys for development and production
- Check that `.env` is in `.gitignore`

### ❌ DON'T:
- Commit `.env` files to git
- Share API keys in documentation
- Hardcode keys in source code
- Post keys in GitHub issues or pull requests
- Include keys in Docker images

## Deployment Security

### IBM Cloud Deployment

When deploying to IBM Cloud, set environment variables using the CLI:

```bash
# Set each environment variable
ibmcloud cf set-env prompt2form IBM_CLOUD_API_KEY "your-key-here"
ibmcloud cf set-env prompt2form IBM_PROJECT_ID "your-project-id"
ibmcloud cf set-env prompt2form RESEND_API_KEY "your-resend-key"
ibmcloud cf set-env prompt2form WATSON_STT_API_KEY "your-stt-key"
ibmcloud cf set-env prompt2form WATSON_STT_URL "your-stt-url"
ibmcloud cf set-env prompt2form WATSON_TTS_API_KEY "your-tts-key"
ibmcloud cf set-env prompt2form WATSON_TTS_URL "your-tts-url"

# Restart the application
ibmcloud cf restart prompt2form
```

Or use the IBM Cloud dashboard:
1. Go to your application
2. Navigate to "Runtime" → "Environment variables"
3. Add each key-value pair
4. Save and restart

### Docker Deployment

For Docker, use a separate `.env` file or pass variables at runtime:

```bash
# Using env file
docker run --env-file=.env prompt2form

# Or pass individually
docker run \
  -e IBM_CLOUD_API_KEY="your-key" \
  -e IBM_PROJECT_ID="your-project-id" \
  -e RESEND_API_KEY="your-resend-key" \
  prompt2form
```

## Checking for Exposed Keys

### Before Every Commit

Run this command to check for exposed keys:

```bash
# Search for potential keys in staged files
git diff --staged | grep -E "(api[_-]?key|secret|token|password|IBM_CLOUD_API_KEY|RESEND_API_KEY|WATSON)" -i
```

### Using Git Hooks

Create a pre-commit hook to prevent accidental key commits:

```bash
# Create the hook file
cat > .git/hooks/pre-commit << 'EOF'
#!/bin/sh
# Check for API keys
if git diff --staged | grep -qE "(re_[A-Za-z0-9_-]{20,}|[A-Za-z0-9_-]{30,})" ; then
    echo "⚠️  WARNING: Possible API key detected in staged files!"
    echo "Please review your changes and remove any sensitive data."
    exit 1
fi
EOF

# Make it executable
chmod +x .git/hooks/pre-commit
```

## If Keys Are Accidentally Exposed

If you accidentally commit API keys:

1. **Immediately revoke the exposed keys** in their respective dashboards
2. **Generate new API keys**
3. **Update your `.env` file with new keys**
4. **Remove the commit from history** (if not pushed):
   ```bash
   git reset --hard HEAD~1
   ```
5. **If already pushed**, consider the keys compromised and rotate them immediately

## Environment Variable Reference

```bash
# backend/.env template
IBM_CLOUD_API_KEY=your-key-here
IBM_PROJECT_ID=your-project-id-here
WATSON_STT_API_KEY=your-stt-key-here
WATSON_STT_URL=your-stt-url-here
WATSON_TTS_API_KEY=your-tts-key-here
WATSON_TTS_URL=your-tts-url-here
RESEND_API_KEY=your-resend-key-here
NODE_ENV=development
PORT=8000
```

## Additional Security Measures

### API Key Rotation Schedule
- Rotate production keys every 90 days
- Rotate development keys every 180 days
- Update keys immediately if exposed

### Access Control
- Limit API key permissions to minimum required
- Use service-specific keys (not master keys)
- Enable IP whitelisting where available

### Monitoring
- Monitor API usage for anomalies
- Set up alerts for unusual activity
- Review access logs regularly

## Contact

If you discover a security vulnerability, please email the maintainers directly instead of opening a public issue.