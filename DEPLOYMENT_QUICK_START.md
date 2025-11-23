# Vercel Deployment - Quick Start

Deploy Prompt2Form to Vercel in **5 minutes**! ⚡

## 🎯 Option 1: Automated Script (Recommended)

### Step 1: Install Vercel CLI
```bash
npm install -g vercel
```

### Step 2: Run Deployment Script
```bash
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"
bash deploy-to-vercel.sh
```

### Step 3: Follow Prompts
- Choose option 1 for first-time deployment
- Answer Vercel's questions
- Wait for deployment to complete

### Step 4: Add Environment Variables
1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Select your project
3. Settings → Environment Variables
4. Add all variables from `backend/.env`

### Step 5: Redeploy
```bash
vercel --prod
```

**Done!** 🎉 Your app is live!

---

## 🖱️ Option 2: Web Interface (No CLI)

### Step 1: Push to GitHub
```bash
git init
git add .
git commit -m "Prompt2Form - IBM Hackathon 2025"
git remote add origin https://github.com/YOUR_USERNAME/prompt2form.git
git push -u origin main
```

### Step 2: Import to Vercel
1. Go to [vercel.com](https://vercel.com)
2. Sign up/Login with GitHub
3. Click "New Project"
4. Import your `prompt2form` repository
5. Click "Deploy"

### Step 3: Configure Environment
1. After first deployment, go to Settings → Environment Variables
2. Add these variables:

```env
IBM_CLOUD_API_KEY=your_key_here
IBM_PROJECT_ID=your_project_id_here
RESEND_API_KEY=your_resend_key_here
NODE_ENV=production
```

(Copy all values from `backend/.env`)

### Step 4: Redeploy
1. Go to Deployments tab
2. Click "..." on latest deployment
3. Click "Redeploy"

**Done!** 🎉 Your app is live!

---

## ✅ Verify Deployment

Visit these URLs (replace with your Vercel URL):

- **Frontend:** https://your-app.vercel.app
- **Health Check:** https://your-app.vercel.app/api/health
- **Test Connection:** https://your-app.vercel.app/api/test-connection

---

## 🐛 Quick Troubleshooting

### Build Failed?
- Check build logs in Vercel dashboard
- Make sure all `package.json` files have correct dependencies
- Try: `npm install` in both `backend/` and `form-builder/`

### API Not Working?
- Verify environment variables are set
- Check they're set for "Production" environment
- Look at Function logs in Vercel dashboard

### Form Generation Fails?
- Verify IBM Cloud credentials are correct
- Check API key has correct permissions
- Test connection endpoint first

---

## 📚 Need More Details?

See the complete guide: [VERCEL_DEPLOYMENT_GUIDE.md](VERCEL_DEPLOYMENT_GUIDE.md)

---

## 🎓 Deployment Checklist

- [ ] Code pushed to GitHub
- [ ] Vercel account created
- [ ] Project imported to Vercel
- [ ] Environment variables added
- [ ] Deployment successful
- [ ] Frontend loads correctly
- [ ] API endpoints work
- [ ] Form generation tested
- [ ] No console errors

---

**Time to Deploy:** ~5 minutes
**Difficulty:** Easy ⭐
**Cost:** Free (Vercel Free Tier)

Good luck with the hackathon! 🚀
