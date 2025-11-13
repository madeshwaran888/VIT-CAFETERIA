#!/bin/bash

# Cafeteria App Deployment Script

echo "🚀 Starting deployment process..."

# Check if we're in the right directory
if [ ! -d "apps/frontend" ]; then
    echo "❌ Error: apps/frontend directory not found"
    exit 1
fi

# Navigate to frontend
cd apps/frontend

echo "📦 Installing dependencies..."
npm install

echo "🔨 Building application..."
npm run build

if [ $? -eq 0 ]; then
    echo "✅ Build successful!"
    echo ""
    echo "Next steps:"
    echo "1. For Vercel: Run 'vercel' or 'vercel --prod'"
    echo "2. For Firebase: Run 'firebase deploy --only hosting'"
    echo "3. For manual: Copy .next folder to your server"
else
    echo "❌ Build failed!"
    exit 1
fi