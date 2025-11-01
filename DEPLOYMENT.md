# Deployment Guide

**GitHub Repository:** [https://github.com/Mridul-Tilwaliya/currency-exchange-api](https://github.com/Mridul-Tilwaliya/currency-exchange-api)

## Quick Deploy Options

### Option 1: Railway (Recommended - Easiest & Free)

Railway is the easiest platform for this project:

1. **Create Railway Account**
   - Go to [railway.app](https://railway.app)
   - Sign up with GitHub (free tier available)

2. **Deploy Project**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Select repository: [https://github.com/Mridul-Tilwaliya/currency-exchange-api](https://github.com/Mridul-Tilwaliya/currency-exchange-api)
   - Railway auto-detects Node.js and deploys!

3. **Get Your URL**
   - Railway provides a public URL automatically
   - Example: `https://currency-exchange-api-production.up.railway.app`

**That's it!** Your API is live. Railway handles everything.

---

### Option 2: Render (Free Tier)

1. **Create Render Account**
   - Go to [render.com](https://render.com)
   - Sign up with GitHub

2. **Create Web Service**
   - Click "New" → "Web Service"
   - Connect GitHub repository: [https://github.com/Mridul-Tilwaliya/currency-exchange-api](https://github.com/Mridul-Tilwaliya/currency-exchange-api)

3. **Configure Settings**
   - **Name:** `currency-exchange-api`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** `Free`

4. **Deploy**
   - Click "Create Web Service"
   - Wait for deployment (takes 2-3 minutes)

**Note:** Free tier has cold starts after 15 min inactivity.

---

## Testing Your Deployment

Once deployed, test your endpoints:

```bash
# Test quotes endpoint
curl https://your-app-url.com/quotes?currency=ARS

# Test average endpoint
curl https://your-app-url.com/average?currency=ARS

# Test slippage endpoint
curl https://your-app-url.com/slippage?currency=ARS
```

## Important Notes

- ✅ Database (SQLite) persists on Railway/Render file system
- ✅ Cache TTL is 60 seconds (as per requirements)
- ✅ All endpoints support both ARS and BRL currencies
- ✅ Graceful error handling - returns partial results if some sources fail
- ⚠️ Web scraping may need updates if source websites change their HTML structure

