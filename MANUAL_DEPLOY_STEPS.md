# 🚀 MANUAL DEPLOYMENT STEPS - Copy & Paste Each Command

Since I can't run the deployment script directly, here are the **exact commands** you need to run in your Terminal.

## 📋 Step-by-Step Instructions

### **Step 1: Open Terminal**
1. Press `Cmd + Space`
2. Type "Terminal"
3. Press Enter

---

### **Step 2: Navigate to Project**

Copy and paste this into Terminal:

```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
```

---

### **Step 3: Install Vercel CLI**

```bash
npm install -g vercel
```

Wait for installation to complete (~30 seconds)

---

### **Step 4: Initialize Git (if needed)**

```bash
# Check if Git is initialized
if [ ! -d ".git" ]; then
  git init
  git add .
  git commit -m "🚀 Prompt2Form - IBM Hackathon 2025"
fi
```

---

### **Step 5: Login to Vercel**

```bash
vercel login
```

This will:
1. Open your browser
2. Ask you to sign in/sign up
3. Authenticate your CLI

**Choose one:**
- Continue with GitHub (recommended)
- Continue with Email

---

### **Step 6: Deploy to Vercel**

**Option A: Automatic (Recommended)**

```bash
vercel --prod --yes
```

**Option B: Interactive**

```bash
vercel
```

Then answer:
- Set up and deploy? → `Y`
- Which scope? → Select your account
- Link to existing project? → `N`
- What's your project's name? → `prompt2form`
- In which directory? → Press Enter (use `./`)

---

### **Step 7: Get Your Deployment URL**

After deployment, Vercel will show:
```
✅ Production: https://prompt2form-xxxxx.vercel.app
```

**Copy this URL!** This is your live app.

---

### **Step 8: Add Environment Variables**

#### Method A: Via CLI (Automatic)

```bash
# Set these one by one
echo "2zNEHMGL85g4DGGeWPT-qhB29D9Lbp9MStSa01Ffla0g" | vercel env add IBM_CLOUD_API_KEY production

echo "cc97c8be-8f89-45a8-85c9-510ec0e19979" | vercel env add IBM_PROJECT_ID production

echo "re_H8rNnGR2_HRNuuhfwFfTAsFTupwttMh7M" | vercel env add RESEND_API_KEY production

echo "production" | vercel env add NODE_ENV production
```

#### Method B: Via Dashboard (Easier)

1. Go to: https://vercel.com/dashboard
2. Click your `prompt2form` project
3. Click "Settings" tab
4. Click "Environment Variables"
5. Add these variables:

| Name | Value |
|------|-------|
| `IBM_CLOUD_API_KEY` | `2zNEHMGL85g4DGGeWPT-qhB29D9Lbp9MStSa01Ffla0g` |
| `IBM_PROJECT_ID` | `cc97c8be-8f89-45a8-85c9-510ec0e19979` |
| `RESEND_API_KEY` | `re_H8rNnGR2_HRNuuhfwFfTAsFTupwttMh7M` |
| `NODE_ENV` | `production` |

**Optional (for voice features):**

| Name | Value |
|------|-------|
| `WATSON_STT_API_KEY` | `ML9KzpKD1-m6ZzM_fVDSgiDxFtqBf39F-ZsGUNx4UKYX` |
| `WATSON_STT_URL` | `https://api.au-syd.speech-to-text.watson.cloud.ibm.com/instances/ba65a7bd-8002-427a-8c78-5432c38b421f` |
| `WATSON_TTS_API_KEY` | `HvAOy1xEr9aK-JNAELlckM4E76qknEfS0yi3iBDoM5qY` |
| `WATSON_TTS_URL` | `https://api.us-south.text-to-speech.watson.cloud.ibm.com/instances/11fe0ea0-287b-4a98-8c32-db5c440e87e0` |

**For each variable:**
- Click "Add"
- Enter Name
- Enter Value
- Select "Production" checkbox
- Click "Save"

---

### **Step 9: Redeploy with Environment Variables**

```bash
vercel --prod
```

This redeploys your app with the new environment variables.

---

### **Step 10: Test Your Deployment**

Visit your deployment URL and test:

```bash
# Open in browser
open https://your-app-url.vercel.app

# Or test API
curl https://your-app-url.vercel.app/api/health
```

---

## ✅ Quick Command Summary

**For those who just want to copy-paste everything:**

```bash
# 1. Navigate to project
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"

# 2. Install Vercel CLI
npm install -g vercel

# 3. Login to Vercel
vercel login

# 4. Initialize Git (if needed)
git init 2>/dev/null && git add . && git commit -m "Deploy Prompt2Form" || echo "Git already initialized"

# 5. Deploy to production
vercel --prod

# 6. Add environment variables via dashboard:
# https://vercel.com/dashboard → Your Project → Settings → Environment Variables

# 7. Redeploy
vercel --prod
```

---

## 🎯 Alternative: Use Automated Script

If you prefer, you can run the automated script I created:

```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
./auto-deploy.sh
```

This will guide you through everything with a nice interface!

---

## 🐛 Troubleshooting

### Error: "command not found: npm"
**Solution:** Install Node.js from https://nodejs.org

### Error: "command not found: git"
**Solution:** Install Xcode Command Line Tools:
```bash
xcode-select --install
```

### Error: "Permission denied"
**Solution:** Make script executable:
```bash
chmod +x auto-deploy.sh
```

### Error: "Deployment failed"
**Solution:**
1. Check Vercel dashboard logs
2. Verify environment variables
3. Try deploying again: `vercel --prod`

---

## 📊 What Success Looks Like

After Step 9, you should see:

```
✅ Production: https://prompt2form-xxxxx.vercel.app [copied to clipboard]

🔍 Inspect: https://vercel.com/your-username/prompt2form/xxxxx
```

---

## 🎉 You're Done!

Your app is now:
- ✅ Live on the internet
- ✅ Accessible via HTTPS
- ✅ Auto-scales with traffic
- ✅ Auto-deploys on Git push (if connected to GitHub)
- ✅ Has SSL certificate
- ✅ Served from global CDN

**Share your URL with the hackathon judges!** 🏆

---

## 📱 Next Steps

1. **Test your app** - Visit the URL and try creating forms
2. **Monitor** - Check Vercel dashboard for logs
3. **Share** - Give the URL to hackathon judges
4. **Iterate** - Make changes and push to deploy automatically

---

## 🆘 Still Need Help?

Run the automated script with visual guidance:
```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
./auto-deploy.sh
```

Or see detailed documentation:
- **Quick Start:** [DEPLOY_NOW.md](DEPLOY_NOW.md)
- **Full Guide:** [VERCEL_DEPLOYMENT_GUIDE.md](VERCEL_DEPLOYMENT_GUIDE.md)
- **Summary:** [VERCEL_SUMMARY.md](VERCEL_SUMMARY.md)

---

**Time Required:** 5-10 minutes
**Difficulty:** Easy
**Cost:** FREE

Good luck! 🚀
