# WSU Tendering System - Deployment Guide

This guide explains how to deploy the WSU Tendering System to a Linux server (Ubuntu/Debian).

## Prerequisites
- A VPS (Virtual Private Server) with Ubuntu 20.04 or later.
- Node.js (v18+) and npm installed.
- MongoDB installed and running (or a MongoDB Atlas connection string).
- Nginx (for reverse proxy).
- PM2 (for process management).

## 1. Server Setup

### Install Node.js
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

### Install MongoDB (if hosting locally)
Follow official MongoDB installation instructions for your OS.

### Install PM2
```bash
sudo npm install -g pm2
```

## 2. Project Setup

Clone your repository or copy the files to `/var/www/wsu-tendering-system`.

```bash
cd /var/www/wsu-tendering-system
```

### Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your production secrets
nano .env
```

**Important .env variables:**
- `NODE_ENV=production`
- `PORT=5000`
- `MONGODB_URI=mongodb://localhost:27017/wsutendering` (or your Atlas URI)
- `JWT_SECRET=your_super_secret_key`

### Frontend Setup
```bash
cd ../frontend
npm install
npm run build
```

## 3. Running the Application

We will use PM2 to keep the backend running.

```bash
cd ../backend
pm2 start server.js --name "wsu-backend"
pm2 save
pm2 startup
```

## 4. Nginx Configuration

Install Nginx:
```bash
sudo apt install nginx
```

Create a configuration file:
```bash
sudo nano /etc/nginx/sites-available/wsu-tender
```

Add the following content:

```nginx
server {
    listen 80;
    server_name your-domain.com; # Replace with your domain or IP

    # Frontend (Serve Static Files)
    location / {
        root /var/www/wsu-tendering-system/frontend/build;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
    }

    # Backend API Proxy
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
sudo ln -s /etc/nginx/sites-available/wsu-tender /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

## 5. Verification
- Visit `http://your-domain.com` to see the frontend.
- API requests will be routed to the backend.

## 6. AI Anti-Corruption System
The AI system runs automatically as part of the backend. No extra configuration is needed unless you switch to a real LLM provider in `backend/services/AIService.js`.
