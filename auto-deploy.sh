#!/bin/bash

################################################################################
# AUTOMATED DEPLOYMENT SCRIPT FOR PROMPT2FORM
# This script will:
# 1. Initialize Git repository
# 2. Create GitHub repository (optional)
# 3. Install Vercel CLI
# 4. Deploy to Vercel
# 5. Configure environment variables
################################################################################

set -e  # Exit on any error

# Color codes
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# ASCII Art Banner
echo -e "${CYAN}"
cat << "EOF"
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ██████╗ ██████╗  ██████╗ ███╗   ███╗██████╗ ████████╗  ║
║   ██╔══██╗██╔══██╗██╔═══██╗████╗ ████║██╔══██╗╚══██╔══╝  ║
║   ██████╔╝██████╔╝██║   ██║██╔████╔██║██████╔╝   ██║     ║
║   ██╔═══╝ ██╔══██╗██║   ██║██║╚██╔╝██║██╔═══╝    ██║     ║
║   ██║     ██║  ██║╚██████╔╝██║ ╚═╝ ██║██║        ██║     ║
║   ╚═╝     ╚═╝  ╚═╝ ╚═════╝ ╚═╝     ╚═╝╚═╝        ╚═╝     ║
║                                                           ║
║            🚀 AUTOMATED DEPLOYMENT SCRIPT 🚀              ║
║               IBM watsonx Hackathon 2025                 ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}              AUTOMATED DEPLOYMENT WIZARD                  ${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

# Function to print step headers
print_step() {
    echo ""
    echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${MAGENTA}▶ STEP $1: $2${NC}"
    echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
}

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to install Vercel CLI
install_vercel_cli() {
    if command_exists vercel; then
        echo -e "${GREEN}✅ Vercel CLI is already installed${NC}"
        vercel --version
    else
        echo -e "${YELLOW}📦 Installing Vercel CLI...${NC}"
        npm install -g vercel
        if [ $? -eq 0 ]; then
            echo -e "${GREEN}✅ Vercel CLI installed successfully${NC}"
        else
            echo -e "${RED}❌ Failed to install Vercel CLI${NC}"
            echo -e "${YELLOW}Please run: npm install -g vercel${NC}"
            exit 1
        fi
    fi
}

# Function to check Git installation
check_git() {
    if ! command_exists git; then
        echo -e "${RED}❌ Git is not installed${NC}"
        echo -e "${YELLOW}Please install Git from: https://git-scm.com${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Git is installed${NC}"
}

# Function to check Node.js
check_node() {
    if ! command_exists node; then
        echo -e "${RED}❌ Node.js is not installed${NC}"
        echo -e "${YELLOW}Please install Node.js from: https://nodejs.org${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ Node.js is installed ($(node --version))${NC}"
}

# Function to check npm
check_npm() {
    if ! command_exists npm; then
        echo -e "${RED}❌ npm is not installed${NC}"
        exit 1
    fi
    echo -e "${GREEN}✅ npm is installed ($(npm --version))${NC}"
}

# Function to read environment variables
read_env_vars() {
    if [ -f "backend/.env" ]; then
        echo -e "${GREEN}✅ Found backend/.env file${NC}"

        # Read environment variables
        export $(cat backend/.env | grep -v '^#' | xargs)

        # Check required variables
        if [ -z "$IBM_CLOUD_API_KEY" ] || [ -z "$IBM_PROJECT_ID" ]; then
            echo -e "${RED}❌ Missing required environment variables${NC}"
            echo -e "${YELLOW}Please ensure IBM_CLOUD_API_KEY and IBM_PROJECT_ID are set in backend/.env${NC}"
            exit 1
        fi

        echo -e "${GREEN}✅ Environment variables loaded${NC}"
        echo -e "${CYAN}   • IBM_CLOUD_API_KEY: ${IBM_CLOUD_API_KEY:0:8}...${NC}"
        echo -e "${CYAN}   • IBM_PROJECT_ID: ${IBM_PROJECT_ID}${NC}"

        if [ ! -z "$RESEND_API_KEY" ]; then
            echo -e "${CYAN}   • RESEND_API_KEY: ${RESEND_API_KEY:0:8}...${NC}"
        fi
    else
        echo -e "${RED}❌ backend/.env file not found!${NC}"
        echo ""
        echo -e "${YELLOW}Please create backend/.env with your credentials:${NC}"
        echo ""
        echo "IBM_CLOUD_API_KEY=your_key_here"
        echo "IBM_PROJECT_ID=your_project_id_here"
        echo "RESEND_API_KEY=your_resend_key_here"
        echo ""
        exit 1
    fi
}

# Function to initialize Git repository
init_git() {
    if [ -d ".git" ]; then
        echo -e "${GREEN}✅ Git repository already initialized${NC}"
    else
        echo -e "${YELLOW}📝 Initializing Git repository...${NC}"
        git init
        echo -e "${GREEN}✅ Git repository initialized${NC}"
    fi

    # Create .gitignore if it doesn't exist
    if [ ! -f ".gitignore" ]; then
        echo -e "${YELLOW}📝 Creating .gitignore...${NC}"
        cat > .gitignore << 'EOL'
# Dependencies
node_modules/
package-lock.json
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# Environment variables
.env
.env.local
.env.*.local
backend/.env

# Build outputs
dist/
build/
.vite/
backend/public/

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Logs
*.log

# Vercel
.vercel

# Temporary files
*.tmp
.cache/
EOL
        echo -e "${GREEN}✅ .gitignore created${NC}"
    fi
}

# Function to commit changes
commit_changes() {
    echo -e "${YELLOW}📝 Staging all files...${NC}"
    git add .

    if git diff --staged --quiet; then
        echo -e "${YELLOW}⚠️  No changes to commit${NC}"
    else
        echo -e "${YELLOW}📝 Committing changes...${NC}"
        git commit -m "🚀 Deploy Prompt2Form to Vercel - IBM Hackathon 2025

- Added Vercel deployment configuration
- Serverless-optimized backend
- Environment variable setup
- Complete documentation

Ready for deployment! 🎉"
        echo -e "${GREEN}✅ Changes committed${NC}"
    fi
}

# Function to setup GitHub (optional)
setup_github() {
    echo ""
    echo -e "${CYAN}Would you like to push to GitHub?${NC}"
    echo -e "${YELLOW}(This is optional - you can deploy directly to Vercel without GitHub)${NC}"
    echo ""
    read -p "Push to GitHub? (y/n): " -n 1 -r
    echo ""

    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo ""
        echo -e "${CYAN}Enter your GitHub repository URL${NC}"
        echo -e "${YELLOW}(e.g., https://github.com/username/prompt2form.git)${NC}"
        read -p "Repository URL: " GITHUB_URL

        if [ ! -z "$GITHUB_URL" ]; then
            # Check if remote already exists
            if git remote | grep -q "origin"; then
                echo -e "${YELLOW}📝 Updating origin remote...${NC}"
                git remote set-url origin "$GITHUB_URL"
            else
                echo -e "${YELLOW}📝 Adding origin remote...${NC}"
                git remote add origin "$GITHUB_URL"
            fi

            echo -e "${YELLOW}📤 Pushing to GitHub...${NC}"
            git branch -M main
            git push -u origin main --force

            if [ $? -eq 0 ]; then
                echo -e "${GREEN}✅ Successfully pushed to GitHub${NC}"
            else
                echo -e "${RED}❌ Failed to push to GitHub${NC}"
                echo -e "${YELLOW}⚠️  Continuing with Vercel deployment anyway...${NC}"
            fi
        fi
    else
        echo -e "${CYAN}ℹ️  Skipping GitHub setup${NC}"
    fi
}

# Function to deploy to Vercel
deploy_vercel() {
    echo -e "${YELLOW}🚀 Starting Vercel deployment...${NC}"
    echo ""

    # Check if already logged in
    if vercel whoami >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Already logged in to Vercel${NC}"
    else
        echo -e "${YELLOW}🔐 Please log in to Vercel...${NC}"
        vercel login
    fi

    echo ""
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}                VERCEL DEPLOYMENT OPTIONS                ${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo "1. Deploy with automatic configuration (Recommended)"
    echo "2. Deploy with interactive prompts"
    echo ""
    read -p "Choose option (1-2): " DEPLOY_OPTION

    if [ "$DEPLOY_OPTION" = "1" ]; then
        echo ""
        echo -e "${YELLOW}🚀 Deploying with automatic configuration...${NC}"
        echo ""

        # Deploy to production automatically
        vercel --prod --yes --name prompt2form

    else
        echo ""
        echo -e "${YELLOW}🚀 Starting interactive deployment...${NC}"
        echo ""
        echo -e "${CYAN}Vercel will ask you:${NC}"
        echo "  1. Set up and deploy? → Press Y"
        echo "  2. Which scope? → Select your account"
        echo "  3. Link to existing project? → Press N"
        echo "  4. What's your project's name? → prompt2form (or your choice)"
        echo "  5. In which directory? → Press Enter (./)"
        echo ""
        read -p "Press Enter to continue..."

        vercel --prod
    fi

    DEPLOY_EXIT_CODE=$?

    if [ $DEPLOY_EXIT_CODE -eq 0 ]; then
        echo ""
        echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${GREEN}           ✅ DEPLOYMENT SUCCESSFUL! ✅                  ${NC}"
        echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        return 0
    else
        echo ""
        echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        echo -e "${RED}           ❌ DEPLOYMENT FAILED ❌                      ${NC}"
        echo -e "${RED}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
        return 1
    fi
}

# Function to configure environment variables on Vercel
configure_vercel_env() {
    echo ""
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${CYAN}          ENVIRONMENT VARIABLE CONFIGURATION             ${NC}"
    echo -e "${CYAN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "${YELLOW}Would you like to automatically add environment variables?${NC}"
    echo -e "${CYAN}(This will add variables from backend/.env to Vercel)${NC}"
    echo ""
    read -p "Add environment variables automatically? (y/n): " -n 1 -r
    echo ""

    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo ""
        echo -e "${YELLOW}📝 Adding environment variables to Vercel...${NC}"
        echo ""

        # Add variables using Vercel CLI
        if [ ! -z "$IBM_CLOUD_API_KEY" ]; then
            echo -e "${CYAN}Adding IBM_CLOUD_API_KEY...${NC}"
            echo "$IBM_CLOUD_API_KEY" | vercel env add IBM_CLOUD_API_KEY production
        fi

        if [ ! -z "$IBM_PROJECT_ID" ]; then
            echo -e "${CYAN}Adding IBM_PROJECT_ID...${NC}"
            echo "$IBM_PROJECT_ID" | vercel env add IBM_PROJECT_ID production
        fi

        if [ ! -z "$RESEND_API_KEY" ]; then
            echo -e "${CYAN}Adding RESEND_API_KEY...${NC}"
            echo "$RESEND_API_KEY" | vercel env add RESEND_API_KEY production
        fi

        if [ ! -z "$WATSON_STT_API_KEY" ]; then
            echo -e "${CYAN}Adding WATSON_STT_API_KEY...${NC}"
            echo "$WATSON_STT_API_KEY" | vercel env add WATSON_STT_API_KEY production
        fi

        if [ ! -z "$WATSON_STT_URL" ]; then
            echo -e "${CYAN}Adding WATSON_STT_URL...${NC}"
            echo "$WATSON_STT_URL" | vercel env add WATSON_STT_URL production
        fi

        if [ ! -z "$WATSON_TTS_API_KEY" ]; then
            echo -e "${CYAN}Adding WATSON_TTS_API_KEY...${NC}"
            echo "$WATSON_TTS_API_KEY" | vercel env add WATSON_TTS_API_KEY production
        fi

        if [ ! -z "$WATSON_TTS_URL" ]; then
            echo -e "${CYAN}Adding WATSON_TTS_URL...${NC}"
            echo "$WATSON_TTS_URL" | vercel env add WATSON_TTS_URL production
        fi

        # Always add NODE_ENV
        echo -e "${CYAN}Adding NODE_ENV...${NC}"
        echo "production" | vercel env add NODE_ENV production

        echo ""
        echo -e "${GREEN}✅ Environment variables added!${NC}"
        echo ""
        echo -e "${YELLOW}🔄 Redeploying with environment variables...${NC}"
        vercel --prod

    else
        echo ""
        echo -e "${YELLOW}⚠️  Skipping automatic environment variable setup${NC}"
        echo ""
        echo -e "${CYAN}📝 Manual setup required:${NC}"
        echo "1. Go to: https://vercel.com/dashboard"
        echo "2. Select your project"
        echo "3. Settings → Environment Variables"
        echo "4. Add all variables from backend/.env"
        echo "5. Redeploy the project"
        echo ""
    fi
}

# Function to display final information
display_final_info() {
    echo ""
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${GREEN}                    🎉 DEPLOYMENT COMPLETE! 🎉                      ${NC}"
    echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
    echo -e "${CYAN}📊 Deployment Summary:${NC}"
    echo ""
    echo -e "${YELLOW}✅ Project deployed to Vercel${NC}"
    echo -e "${YELLOW}✅ Frontend built and deployed${NC}"
    echo -e "${YELLOW}✅ API endpoints configured${NC}"
    echo -e "${YELLOW}✅ SSL certificate issued${NC}"
    echo ""
    echo -e "${CYAN}🔗 Quick Links:${NC}"
    echo ""
    echo -e "${GREEN}   Vercel Dashboard:${NC} https://vercel.com/dashboard"
    echo -e "${GREEN}   View Deployments:${NC} https://vercel.com/dashboard"
    echo ""
    echo -e "${CYAN}🧪 Test Your Deployment:${NC}"
    echo ""
    echo "Visit your deployment URL and test:"
    echo "  • Form generation"
    echo "  • Language translation"
    echo "  • Voice features (if enabled)"
    echo "  • Email distribution"
    echo ""
    echo -e "${CYAN}📝 Next Steps:${NC}"
    echo ""
    echo "1. Visit your Vercel dashboard"
    echo "2. Check deployment logs"
    echo "3. Verify environment variables"
    echo "4. Test all features"
    echo "5. Share your URL with the hackathon judges!"
    echo ""
    echo -e "${CYAN}🐛 Troubleshooting:${NC}"
    echo ""
    echo "If something doesn't work:"
    echo "  • Check Vercel Function logs"
    echo "  • Verify environment variables"
    echo "  • Read: VERCEL_DEPLOYMENT_GUIDE.md"
    echo ""
    echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo -e "${MAGENTA}              Good luck with the IBM Hackathon! 🚀                  ${NC}"
    echo -e "${MAGENTA}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
    echo ""
}

# Main execution flow
main() {
    # Step 1: Check prerequisites
    print_step "1" "Checking Prerequisites"
    check_git
    check_node
    check_npm

    # Step 2: Install Vercel CLI
    print_step "2" "Installing Vercel CLI"
    install_vercel_cli

    # Step 3: Load environment variables
    print_step "3" "Loading Environment Variables"
    read_env_vars

    # Step 4: Initialize Git
    print_step "4" "Initializing Git Repository"
    init_git
    commit_changes

    # Step 5: Optional GitHub setup
    print_step "5" "GitHub Setup (Optional)"
    setup_github

    # Step 6: Deploy to Vercel
    print_step "6" "Deploying to Vercel"
    if deploy_vercel; then
        # Step 7: Configure environment variables
        print_step "7" "Configuring Environment Variables"
        configure_vercel_env

        # Step 8: Display final information
        display_final_info
    else
        echo ""
        echo -e "${RED}Deployment failed. Please check the errors above.${NC}"
        echo -e "${YELLOW}You can also try deploying manually:${NC}"
        echo "  vercel --prod"
        echo ""
        exit 1
    fi
}

# Run main function
main
