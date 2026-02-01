#!/bin/bash

# Quick script to set Vercel environment variables
# Run this after adding your env vars manually or use it as reference

echo "🔧 Setting up Vercel Environment Variables"
echo ""
echo "Copy these commands to add env vars to Vercel:"
echo ""
echo "vercel env add IBM_CLOUD_API_KEY production"
echo "vercel env add IBM_PROJECT_ID production"
echo "vercel env add ORCHESTRATE_API_KEY production"
echo "vercel env add ORCHESTRATE_URL production"
echo "vercel env add WATSON_STT_API_KEY production"
echo "vercel env add WATSON_STT_URL production"
echo "vercel env add WATSON_TTS_API_KEY production"
echo "vercel env add WATSON_TTS_URL production"
echo ""
echo "Or visit:"
echo "https://vercel.com/eimis-projects/prompt2form-ibm-hackathon/settings/environment-variables"
echo ""
echo "After adding all variables, redeploy with:"
echo "vercel --prod"
