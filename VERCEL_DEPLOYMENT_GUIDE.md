# Vercel Deployment Guide - Prompt2Form

Complete guide to deploy your Prompt2Form app on Vercel.

## 📋 Prerequisites

Before deploying, make sure you have:
- ✅ A GitHub account
- ✅ Your code pushed to a GitHub repository
- ✅ A Vercel account (free tier works)
- ✅ IBM Cloud API keys and credentials
- ✅ Resend API key for email functionality

## 🚀 Quick Deploy (5 Steps)

### Step 1: Push Code to GitHub

```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"

# Initialize git if not already done
git init
git add .
git commit -m "Initial commit - Prompt2Form for IBM Hackathon"

# Create a new repository on GitHub, then:
git remote add origin https://github.com/YOUR_USERNAME/prompt2form.git
git branch -M main
git push -u origin main
```

### Step 2: Sign Up for Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Sign Up"
3. Choose "Continue with GitHub"
4. Authorize Vercel to access your GitHub account

### Step 3: Import Your Project

1. Click "Add New..." → "Project"
2. Find your `prompt2form` repository
3. Click "Import"

### Step 4: Configure Build Settings

Vercel should auto-detect the settings, but verify:

**Framework Preset:** Other
**Root Directory:** `./` (leave as is)
**Build Command:** `cd form-builder && npm install && npm run build`
**Output Directory:** `form-builder/dist`
**Install Command:** Custom (see vercel.json)

### Step 5: Add Environment Variables

Click "Environment Variables" and add these from your `.env` file:

#### Required Variables:

```env
IBM_CLOUD_API_KEY=2zNEHMGL85g4DGGeWPT-qhB29D9Lbp9MStSa01Ffla0g
IBM_PROJECT_ID=cc97c8be-8f89-45a8-85c9-510ec0e19979
NODE_ENV=production
```

#### Optional but Recommended:

```env
ORCHESTRATE_API_KEY=t5Y7_KAUIs1jAd2NtlJ-Bh5jY05Ms63iXfUQFWlBjgi4
ORCHESTRATE_URL=https://api.jp-tok.watson-orchestrate.cloud.ibm.com/instances/d7a5bc2f-2b7c-48a2-9e37-5b14bfa312df

FORM_GENERATOR_AGENT_ID=256cf8ae-b2b0-477a-bd19-d337767da0a2
FORM_EDITOR_AGENT_ID=046386fb-20e1-4b31-95e2-8e0878cd3d9c
EMAIL_DISTRIBUTION_AGENT_ID=c5583b99-45ac-4a8b-967f-45a8757e52b1
RESPONSE_COLLECTION_AGENT_ID=7600b39f-9bbd-44b5-88e1-c2b5c2ed0c15
ANALYTICS_AGENT_ID=27e33579-7501-4718-b5cc-5569b5890619

WATSON_STT_API_KEY=ML9KzpKD1-m6ZzM_fVDSgiDxFtqBf39F-ZsGUNx4UKYX
WATSON_STT_URL=https://api.au-syd.speech-to-text.watson.cloud.ibm.com/instances/ba65a7bd-8002-427a-8c78-5432c38b421f

WATSON_TTS_API_KEY=HvAOy1xEr9aK-JNAELlckM4E76qknEfS0yi3iBDoM5qY
WATSON_TTS_URL=https://api.us-south.text-to-speech.watson.cloud.ibm.com/instances/11fe0ea0-287b-4a98-8c32-db5c440e87e0

RESEND_API_KEY=re_H8rNnGR2_HRNuuhfwFfTAsFTupwttMh7M
```

**Important:**
- Add ALL variables at once
- Select "Production", "Preview", and "Development" for each variable
- Click "Add" after each variable

### Step 6: Deploy!

1. Click "Deploy"
2. Wait 2-5 minutes for the build to complete
3. Vercel will provide you with a URL like: `https://prompt2form.vercel.app`

## 🎯 Post-Deployment Steps

### Test Your Deployment

1. Visit your Vercel URL
2. Test the form generation feature
3. Check the browser console for any errors
4. Verify API endpoints are working:
   - `https://your-app.vercel.app/api/health`
   - `https://your-app.vercel.app/api/test-connection`

### Set Up Custom Domain (Optional)

1. Go to your project settings in Vercel
2. Click "Domains"
3. Add your custom domain
4. Follow DNS configuration instructions

## 📁 Project Structure for Vercel

```
Prompt2Form-main/
├── api/
│   └── index.js              # Vercel serverless entry point
├── backend/
│   ├── vercel-server.js      # Serverless-optimized backend
│   ├── server.js             # Original server (not used in Vercel)
│   └── package.json
├── form-builder/
│   ├── src/                  # React source
│   ├── dist/                 # Build output (auto-generated)
│   └── package.json
├── vercel.json               # Vercel configuration
└── .vercelignore            # Files to ignore during deployment
```

## ⚙️ How It Works

### Architecture on Vercel:

1. **Frontend (Static):** React app served from `form-builder/dist/`
2. **Backend (Serverless):** Express app runs as serverless functions in `/api/`
3. **API Routes:** All `/api/*` requests go to serverless functions
4. **Static Routes:** All other routes serve the React app

### Key Differences from Traditional Hosting:

| Feature | Traditional | Vercel Serverless |
|---------|------------|-------------------|
| Server | Always running | Runs on-demand |
| State | Persistent | Reset on cold starts |
| File uploads | Local disk | Memory only (4.5MB limit) |
| Execution time | Unlimited | 60 seconds max |
| Scaling | Manual | Automatic |

## ⚠️ Known Limitations on Vercel

### 1. File Upload Size
- **Limit:** 4.5MB per request (free tier)
- **Impact:** Large audio files for STT may fail
- **Solution:** Consider using external storage (AWS S3, Cloudinary)

### 2. Execution Timeout
- **Limit:** 60 seconds (free tier), 300 seconds (pro)
- **Impact:** Long-running AI operations may timeout
- **Solution:** Already configured to 60s in vercel.json

### 3. Cold Starts
- **Issue:** First request after inactivity takes 2-5 seconds
- **Impact:** Occasional slow responses
- **Solution:** Use Vercel Pro or keep-alive pings

### 4. No Persistent Storage
- **Issue:** Can't store files permanently
- **Impact:** Form responses must use external database
- **Solution:** Implement MongoDB/PostgreSQL for production

## 🐛 Troubleshooting

### Build Fails

**Error:** "Module not found"
```bash
# Solution: Make sure all dependencies are in package.json
cd backend && npm install
cd ../form-builder && npm install
```

**Error:** "Build exceeded maximum duration"
```bash
# Solution: Optimize build or upgrade Vercel plan
```

### API Not Working

**Error:** 500 Internal Server Error
- Check Vercel Function Logs (Project → Deployments → Click deployment → Functions)
- Verify environment variables are set correctly
- Check that IBM Cloud credentials are valid

**Error:** CORS errors
- Already configured in vercel.json
- If still happening, check browser console for specific error

### Environment Variables Not Loading

1. Go to Project Settings → Environment Variables
2. Make sure variables are set for "Production"
3. Redeploy the project

### AI Responses Timing Out

- Reduce `max_new_tokens` in API calls
- Consider upgrading to Vercel Pro for 300s timeout
- Optimize prompts to be more concise

## 📊 Monitoring Your App

### View Logs

1. Go to Vercel Dashboard
2. Select your project
3. Click "Deployments"
4. Click on latest deployment
5. Click "Functions" to see logs

### Analytics

1. Enable Vercel Analytics (free)
2. View real-time traffic
3. Monitor performance metrics

## 🔄 Continuous Deployment

Vercel automatically deploys when you push to GitHub:

```bash
# Make changes to your code
git add .
git commit -m "Update form generation logic"
git push origin main

# Vercel automatically detects and deploys!
```

### Branch Previews

- Push to any branch to get a preview URL
- Perfect for testing before merging to main
- Each PR gets its own deployment URL

## 💰 Pricing

### Free Tier Includes:
- ✅ Unlimited deployments
- ✅ 100GB bandwidth/month
- ✅ Serverless functions (100GB-hours)
- ✅ SSL certificates
- ✅ Global CDN

### Pro Tier ($20/month):
- ✅ Everything in Free
- ✅ 1TB bandwidth
- ✅ 1000GB-hours functions
- ✅ 300s function timeout (vs 60s)
- ✅ Analytics
- ✅ Password protection

**For hackathon:** Free tier is sufficient!

## 🎓 Best Practices

### 1. Environment Variables
- Never commit `.env` file
- Use Vercel's environment variable feature
- Different values for Preview/Production if needed

### 2. API Optimization
- Keep function execution time under 10s when possible
- Cache responses where appropriate
- Use streaming for large responses

### 3. Error Handling
- Always return proper HTTP status codes
- Log errors to Vercel for debugging
- Provide user-friendly error messages

### 4. Security
- Rotate API keys regularly
- Use HTTPS only (automatic on Vercel)
- Validate all user inputs
- Rate limit API endpoints

## 🆘 Getting Help

### Vercel Support
- [Documentation](https://vercel.com/docs)
- [Community](https://github.com/vercel/vercel/discussions)
- [Status Page](https://www.vercel-status.com/)

### Common Issues
- [Function Timeout](https://vercel.com/docs/errors/application/function-invocation-timeout)
- [Build Errors](https://vercel.com/docs/errors/builds)
- [Environment Variables](https://vercel.com/docs/environment-variables)

## 🎉 Success Checklist

After deployment, verify:
- ✅ App loads at Vercel URL
- ✅ Form generation works
- ✅ API endpoints respond
- ✅ No console errors
- ✅ Environment variables loaded
- ✅ Custom domain configured (if applicable)

## 🚀 Next Steps

1. **Share your URL** with the hackathon judges
2. **Set up monitoring** to track usage
3. **Add custom domain** for professional look
4. **Implement analytics** to track user behavior
5. **Consider adding** a database for persistent storage

---

**Deployed for:** IBM watsonx Hackathon 2025
**Last Updated:** November 23, 2025
**Questions?** Check Vercel docs or GitHub issues
