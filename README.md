# Currency Exchange API

[![GitHub Repository](https://img.shields.io/badge/GitHub-Repository-blue)](https://github.com/Mridul-Tilwaliya/currency-exchange-api)

A Node.js API that provides USD to ARS/BRL exchange rates from multiple sources with real-time quotes, averages, and slippage calculations.

**Repository:** [https://github.com/Mridul-Tilwaliya/currency-exchange-api](https://github.com/Mridul-Tilwaliya/currency-exchange-api)

## Features

- ✅ GET `/quotes` - Returns quotes from 3 different sources
- ✅ GET `/average` - Returns average buy/sell prices
- ✅ GET `/slippage` - Returns slippage percentage for each source
- ✅ Supports both ARS (Argentine Peso) and BRL (Brazilian Real)
- ✅ Auto-detects currency or accepts query parameter
- ✅ 60-second cache with database persistence
- ✅ Graceful error handling with partial results support

## Tech Stack

- Node.js
- Express.js
- SQLite (caching & logging)
- Cheerio & Axios (web scraping)

## Installation

```bash
npm install
```

## Usage

```bash
# Development
npm run dev

# Production
npm start
```

## API Endpoints

### GET /quotes

Returns currency quotes from multiple sources.

**Query Parameters:**
- `currency` (optional): `ARS` or `BRL` (default: auto-detects based on request)

**Example:**
```bash
GET /quotes?currency=ARS
GET /quotes?currency=BRL
```

**Response:**
```json
[
  {
    "buy_price": 140.3,
    "sell_price": 144,
    "source": "https://www.ambito.com/contenidos/dolar.html"
  }
]
```

### GET /average

Returns average buy and sell prices across all sources.

**Query Parameters:**
- `currency` (optional): `ARS` or `BRL`

**Response:**
```json
{
  "average_buy_price": 142.3,
  "average_sell_price": 147.4
}
```

### GET /slippage

Returns slippage percentage for each source compared to average.

**Query Parameters:**
- `currency` (optional): `ARS` or `BRL`

**Response:**
```json
[
  {
    "buy_price_slippage": 0.04,
    "sell_price_slippage": -0.06,
    "source": "https://www.ambito.com/contenidos/dolar.html"
  }
]
```

## Deployment

This project is configured for deployment on **Railway** (recommended - free tier available) or **Render**.

### Railway Deployment (Recommended - Free Tier)

Railway offers a free tier that's perfect for this project:

1. **Sign up** at [railway.app](https://railway.app) (free tier available)
2. **Create a new project** and select "Deploy from GitHub repo"
3. **Connect your GitHub repository**: [https://github.com/Mridul-Tilwaliya/currency-exchange-api](https://github.com/Mridul-Tilwaliya/currency-exchange-api)
4. Railway will automatically:
   - Detect Node.js project
   - Run `npm install`
   - Start with `npm start`
5. **Get your public URL** from Railway dashboard

**Benefits:**
- ✅ Free tier with $5 credit/month
- ✅ Automatic deployments from GitHub
- ✅ Environment variable management
- ✅ Built-in HTTPS
- ✅ No credit card required for free tier

### Render Deployment (Free Tier)

1. **Sign up** at [render.com](https://render.com) (free tier available)
2. **Create new Web Service**
3. **Connect GitHub repository**: [https://github.com/Mridul-Tilwaliya/currency-exchange-api](https://github.com/Mridul-Tilwaliya/currency-exchange-api)
4. Configure:
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Environment:** `Node`
   - **Plan:** `Free`
5. **Deploy**

**Note:** Render free tier spins down after 15 minutes of inactivity, so first request may be slow.

### Environment Variables

Both platforms allow you to set environment variables:
- `PORT` (usually set automatically by platform)
- `NODE_ENV=production`

For local development, create a `.env` file:
```
PORT=3000
NODE_ENV=development
```

## License

ISC

