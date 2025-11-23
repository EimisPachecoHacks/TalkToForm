# 🚀 Prompt2Form - Vercel Deployment Guide

Your Prompt2Form app is **ready to deploy** to Vercel! Choose your preferred method below.

---

## 🎯 THREE WAYS TO DEPLOY

### **Method 1: Automated Script** ⭐ **RECOMMENDED**

Run this in Terminal:

```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
./auto-deploy.sh
```

**What it does:**
- ✅ Checks prerequisites
- ✅ Installs Vercel CLI
- ✅ Commits your code
- ✅ Deploys to Vercel
- ✅ Adds environment variables
- ✅ Shows success message

**Time:** 3-5 minutes | **Difficulty:** Easy

---

### **Method 2: Manual Commands**

Follow step-by-step: **[MANUAL_DEPLOY_STEPS.md](MANUAL_DEPLOY_STEPS.md)**

Quick commands:
```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
npm install -g vercel
vercel login
vercel --prod
# Then add env vars in dashboard
vercel --prod
```

**Time:** 5-10 minutes | **Difficulty:** Easy

---

### **Method 3: Web Interface**

No terminal needed!

1. **Push to GitHub:**
   - Create repo on GitHub
   - Push your code

2. **Import to Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repo
   - Click "Deploy"

3. **Add Environment Variables:**
   - Settings → Environment Variables
   - Add all from `backend/.env`
   - Redeploy

**Time:** 10-15 minutes | **Difficulty:** Very Easy

---

## 📚 Documentation Files

I've created comprehensive documentation for you:

### Quick Start Guides:
- **[DEPLOY_NOW.md](DEPLOY_NOW.md)** - One-command deployment
- **[MANUAL_DEPLOY_STEPS.md](MANUAL_DEPLOY_STEPS.md)** - Step-by-step manual guide
- **[DEPLOYMENT_QUICK_START.md](DEPLOYMENT_QUICK_START.md)** - 5-minute quick start

### Detailed Documentation:
- **[VERCEL_DEPLOYMENT_GUIDE.md](VERCEL_DEPLOYMENT_GUIDE.md)** - Complete guide (20+ pages)
- **[VERCEL_SUMMARY.md](VERCEL_SUMMARY.md)** - Overview and summary
- **This file** - Quick reference

### Configuration Files:
- **[vercel.json](vercel.json)** - Vercel configuration
- **[api/index.js](api/index.js)** - Serverless entry point
- **[backend/vercel-server.js](backend/vercel-server.js)** - Serverless backend
- **[.vercelignore](.vercelignore)** - Files to ignore

### Automation Scripts:
- **[auto-deploy.sh](auto-deploy.sh)** - Fully automated deployment
- **[deploy-to-vercel.sh](deploy-to-vercel.sh)** - Simple deployment helper

---

## 🔑 Environment Variables Needed

Your `backend/.env` already has these configured:

### Required (Core):
```env
IBM_CLOUD_API_KEY=2zNEHMGL85g4DGGeWPT-qhB29D9Lbp9MStSa01Ffla0g
IBM_PROJECT_ID=cc97c8be-8f89-45a8-85c9-510ec0e19979
NODE_ENV=production
```

### Optional (Full Features):
```env
RESEND_API_KEY=re_H8rNnGR2_HRNuuhfwFfTAsFTupwttMh7M
WATSON_STT_API_KEY=ML9KzpKD1-m6ZzM_fVDSgiDxFtqBf39F-ZsGUNx4UKYX
WATSON_STT_URL=https://api.au-syd.speech-to-text.watson.cloud.ibm.com/...
WATSON_TTS_API_KEY=HvAOy1xEr9aK-JNAELlckM4E76qknEfS0yi3iBDoM5qY
WATSON_TTS_URL=https://api.us-south.text-to-speech.watson.cloud.ibm.com/...
```

**Add these in:** Vercel Dashboard → Settings → Environment Variables

---

## ✅ Deployment Checklist

Before deploying:
- [x] All deployment files created
- [x] Environment variables in `backend/.env`
- [x] Frontend built successfully
- [x] Backend code optimized for serverless
- [ ] **Choose deployment method** (above)
- [ ] **Run deployment** (5-10 minutes)
- [ ] **Test live app**

---

## 🎯 Quickest Deploy (1 Command)

**Just want to deploy NOW?** Run this:

```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main" && ./auto-deploy.sh
```

That's it! Follow the prompts.

---

## 📊 What You Get After Deployment

- ✅ **Live URL:** `https://prompt2form-xxx.vercel.app`
- ✅ **SSL Certificate:** Automatic HTTPS
- ✅ **Global CDN:** Fast worldwide
- ✅ **Auto-scaling:** Handles traffic spikes
- ✅ **CI/CD:** Auto-deploys on Git push
- ✅ **Free Tier:** No cost for hackathon

---

## 🐛 Common Issues

### "Vercel CLI not found"
```bash
npm install -g vercel
```

### "Build failed"
```bash
cd form-builder && npm install && npm run build
```

### "Environment variables not working"
1. Add them in Vercel dashboard
2. Select "Production" environment
3. Redeploy: `vercel --prod`

### "API timing out"
- Already optimized for 60s max
- Check Vercel Function logs
- Verify IBM credentials

---

## 📱 Test Your Deployment

After deploying, test these URLs:

```bash
# Your app
https://your-app.vercel.app

# Health check
https://your-app.vercel.app/api/health

# Test connection
https://your-app.vercel.app/api/test-connection
```

---

## 🎓 What Was Configured

### Frontend:
- ✅ React app built with Vite
- ✅ Optimized for production
- ✅ Served from CDN
- ✅ TypeScript compiled

### Backend:
- ✅ Express converted to serverless
- ✅ API routes configured
- ✅ File upload handling
- ✅ CORS configured
- ✅ IBM watsonx.ai integration

### Deployment:
- ✅ Vercel configuration
- ✅ Environment variables
- ✅ SSL certificate
- ✅ Global distribution

---

## 🎉 Ready to Deploy!

**Pick your method:**

1. **Fastest:** `./auto-deploy.sh`
2. **Manual:** See [MANUAL_DEPLOY_STEPS.md](MANUAL_DEPLOY_STEPS.md)
3. **Web UI:** See [DEPLOYMENT_QUICK_START.md](DEPLOYMENT_QUICK_START.md)

---

## 💡 Pro Tips

### After First Deploy:
- Save your Vercel URL
- Bookmark Vercel dashboard
- Connect to GitHub for auto-deploys
- Enable Vercel Analytics (free)

### For Hackathon:
- Deploy early, iterate often
- Test all features before presenting
- Show judges the live URL
- Mention serverless architecture

### Future Updates:
```bash
# Make changes, then:
git add .
git commit -m "Update feature"
git push origin main
# Vercel auto-deploys!
```

---

## 🆘 Need Help?

1. **Check documentation** in this folder
2. **View Vercel logs** in dashboard
3. **Read error messages** - they're usually clear
4. **Try manual steps** if script fails

---

## 📞 Quick Support

**Documentation Files:**
- Quick: [DEPLOY_NOW.md](DEPLOY_NOW.md)
- Detailed: [VERCEL_DEPLOYMENT_GUIDE.md](VERCEL_DEPLOYMENT_GUIDE.md)
- Manual: [MANUAL_DEPLOY_STEPS.md](MANUAL_DEPLOY_STEPS.md)

**Official Resources:**
- [Vercel Docs](https://vercel.com/docs)
- [Vercel Discord](https://vercel.com/discord)
- [GitHub Issues](https://github.com/vercel/vercel/issues)

---

## 🏆 For IBM Hackathon Judges

**Deployment Features:**
- Serverless architecture using Vercel
- IBM watsonx.ai integration
- Global CDN distribution
- Auto-scaling infrastructure
- Production-ready deployment
- CI/CD pipeline

**Live Demo:** [Your Vercel URL after deployment]

---

**Created for:** IBM watsonx Hackathon 2025
**Project:** Prompt2Form - AI-Powered Form Builder
**Deployment:** Vercel (Free Tier)
**Time to Deploy:** 5-10 minutes

## 🚀 START DEPLOYING NOW!

```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
./auto-deploy.sh
```

**Good luck with the hackathon! 🎉**
