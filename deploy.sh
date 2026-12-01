#!/bin/bash

# WSU Tendering System - Auto Deploy Script

echo "🚀 Starting Deployment..."

# 1. Backend
echo "📦 Installing Backend Dependencies..."
cd backend
npm install
echo "✅ Backend Dependencies Installed"

# 2. Frontend
echo "🎨 Installing Frontend Dependencies..."
cd ../frontend
npm install
echo "🏗️ Building Frontend..."
npm run build
echo "✅ Frontend Built"

# 3. Start Backend with PM2
cd ../backend
if pm2 list | grep -q "wsu-backend"; then
    echo "🔄 Restarting Backend..."
    pm2 restart wsu-backend
else
    echo "▶️ Starting Backend..."
    pm2 start server.js --name "wsu-backend"
fi

echo "🎉 Deployment Complete! Make sure Nginx is configured to serve 'frontend/build' and proxy '/api' to port 5000."
