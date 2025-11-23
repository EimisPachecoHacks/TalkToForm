#!/bin/bash

# Fix and Run Script for Prompt2Form
# This script fixes common issues and starts the development servers

echo "🔧 Fixing Prompt2Form Development Environment..."
echo ""

# Navigate to project root
cd "/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main"

# Fix Frontend
echo "📦 Fixing Frontend..."
cd form-builder

# Remove problematic dependencies
echo "   Removing node_modules and lock files..."
rm -rf node_modules
rm -f package-lock.json

# Clean npm cache
echo "   Cleaning npm cache..."
npm cache clean --force

# Reinstall dependencies
echo "   Reinstalling dependencies..."
npm install

# Verify esbuild is installed correctly
echo "   Verifying esbuild installation..."
npm install esbuild@latest --save-dev

echo ""
echo "✅ Frontend fixed!"
echo ""

# Fix Backend
echo "📦 Fixing Backend..."
cd ../backend

# Remove and reinstall backend dependencies too
echo "   Removing node_modules..."
rm -rf node_modules
rm -f package-lock.json

echo "   Reinstalling dependencies..."
npm install

echo ""
echo "✅ Backend fixed!"
echo ""

# Done
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "✨ All dependencies fixed and ready!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "Now run these commands in TWO separate terminals:"
echo ""
echo "Terminal 1 (Backend):"
echo "  cd '/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main/backend' && npm start"
echo ""
echo "Terminal 2 (Frontend):"
echo "  cd '/Users/eimis/Documents/HACKTHONS-2025/IBM HACKTHON /Prompt2Form-main/form-builder' && npm run dev"
echo ""
