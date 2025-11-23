#!/bin/bash

################################################################################
# Quick Vercel Deployment Script for Prompt2Form
# This script helps you deploy to Vercel quickly
################################################################################

# Color codes
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}🚀 Prompt2Form Vercel Deployer${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

# Check if Vercel CLI is installed
if ! command -v vercel &> /dev/null; then
    echo -e "${YELLOW}⚠️  Vercel CLI not found. Installing...${NC}"
    npm install -g vercel
    if [ $? -ne 0 ]; then
        echo -e "${RED}❌ Failed to install Vercel CLI${NC}"
        echo "Please install manually: npm install -g vercel"
        exit 1
    fi
    echo -e "${GREEN}✅ Vercel CLI installed successfully${NC}"
fi

echo ""
echo -e "${GREEN}✅ Vercel CLI is ready${NC}"
echo ""

# Check if .env file exists
if [ -f "backend/.env" ]; then
    echo -e "${GREEN}✅ Found backend/.env file${NC}"
    echo ""
    echo -e "${YELLOW}📋 Environment Variables to Add in Vercel:${NC}"
    echo ""

    # Parse and display environment variables (hide sensitive values)
    while IFS='=' read -r key value; do
        # Skip comments and empty lines
        if [[ ! $key =~ ^#.*$ ]] && [[ -n $key ]]; then
            # Mask the value for security
            masked_value="${value:0:4}***${value: -4}"
            echo -e "  ${BLUE}$key${NC} = ${masked_value}"
        fi
    done < backend/.env

    echo ""
else
    echo -e "${RED}⚠️  backend/.env file not found!${NC}"
    echo "Please create it with your IBM Cloud and Resend credentials."
    echo ""
fi

echo -e "${YELLOW}Choose deployment option:${NC}"
echo ""
echo "1. First-time deployment (interactive setup)"
echo "2. Redeploy existing project"
echo "3. Just show me the command (manual deployment)"
echo ""
read -p "Enter choice (1-3): " choice

case $choice in
    1)
        echo ""
        echo -e "${BLUE}🔧 Starting first-time deployment...${NC}"
        echo ""
        echo "Vercel will ask you:"
        echo "  - Set up and deploy? (Y)"
        echo "  - Which scope? (Select your account)"
        echo "  - Link to existing project? (N)"
        echo "  - Project name? (prompt2form or your choice)"
        echo "  - Directory? (Press Enter for ./)"
        echo ""
        echo -e "${YELLOW}After deployment, remember to:${NC}"
        echo "  1. Go to vercel.com → Your Project → Settings → Environment Variables"
        echo "  2. Add all variables from your .env file"
        echo "  3. Redeploy the project"
        echo ""
        read -p "Press Enter to continue..."
        vercel
        ;;
    2)
        echo ""
        echo -e "${BLUE}🔄 Redeploying existing project...${NC}"
        echo ""
        vercel --prod
        ;;
    3)
        echo ""
        echo -e "${BLUE}📝 Manual Deployment Commands:${NC}"
        echo ""
        echo "First-time deployment:"
        echo -e "${GREEN}  vercel${NC}"
        echo ""
        echo "Production deployment:"
        echo -e "${GREEN}  vercel --prod${NC}"
        echo ""
        echo "Preview deployment:"
        echo -e "${GREEN}  vercel${NC}"
        echo ""
        echo "Deploy specific branch:"
        echo -e "${GREEN}  git checkout feature-branch${NC}"
        echo -e "${GREEN}  vercel${NC}"
        echo ""
        ;;
    *)
        echo -e "${RED}Invalid choice. Exiting.${NC}"
        exit 1
        ;;
esac

echo ""
echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}✨ Deployment process completed!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Visit your Vercel dashboard: https://vercel.com/dashboard"
echo "2. Check deployment status and logs"
echo "3. Add environment variables if not done already"
echo "4. Test your live application"
echo ""
echo -e "${BLUE}📚 For detailed guide, see: VERCEL_DEPLOYMENT_GUIDE.md${NC}"
echo ""
