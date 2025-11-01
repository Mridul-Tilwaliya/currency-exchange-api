require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { db } = require('./database');
const { getQuotes, getAverage, getSlippage } = require('./services/quoteService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Orange-themed simple HTML page for root
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Currency Exchange API</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
          background: linear-gradient(135deg, #ff6b35 0%, #f7931e 100%);
          color: #333;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }
        .container {
          background: white;
          border-radius: 20px;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          max-width: 800px;
          width: 100%;
          padding: 40px;
        }
        h1 {
          color: #ff6b35;
          margin-bottom: 10px;
          font-size: 2.5em;
        }
        .subtitle {
          color: #666;
          margin-bottom: 30px;
          font-size: 1.1em;
        }
        .endpoint {
          background: #fff5f0;
          border-left: 4px solid #ff6b35;
          padding: 20px;
          margin-bottom: 20px;
          border-radius: 8px;
        }
        .endpoint h3 {
          color: #ff6b35;
          margin-bottom: 10px;
        }
        .endpoint code {
          background: #ffe8de;
          padding: 4px 8px;
          border-radius: 4px;
          font-size: 0.9em;
          color: #d84315;
        }
        .method {
          display: inline-block;
          background: #ff6b35;
          color: white;
          padding: 4px 12px;
          border-radius: 4px;
          font-weight: bold;
          font-size: 0.85em;
          margin-right: 10px;
        }
        .info {
          background: #fff9e6;
          border-left: 4px solid #ffa726;
          padding: 15px;
          margin-top: 20px;
          border-radius: 8px;
        }
        .info strong {
          color: #ff6b35;
        }
        a {
          color: #ff6b35;
          text-decoration: none;
        }
        a:hover {
          text-decoration: underline;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>💱 Currency Exchange API</h1>
        <p class="subtitle">Real-time USD to ARS/BRL exchange rates from multiple sources</p>
        
        <div class="endpoint">
          <h3><span class="method">GET</span> /quotes</h3>
          <p>Returns currency quotes from multiple sources</p>
          <p><strong>Query params:</strong> <code>currency</code> (optional, ARS or BRL)</p>
          <p><code>GET /quotes?currency=ARS</code></p>
        </div>

        <div class="endpoint">
          <h3><span class="method">GET</span> /average</h3>
          <p>Returns average buy and sell prices across all sources</p>
          <p><strong>Query params:</strong> <code>currency</code> (optional, ARS or BRL)</p>
          <p><code>GET /average?currency=ARS</code></p>
        </div>

        <div class="endpoint">
          <h3><span class="method">GET</span> /slippage</h3>
          <p>Returns slippage percentage for each source compared to average</p>
          <p><strong>Query params:</strong> <code>currency</code> (optional, ARS or BRL)</p>
          <p><code>GET /slippage?currency=ARS</code></p>
        </div>

        <div class="info">
          <p><strong>Supported currencies:</strong> ARS (Argentine Peso), BRL (Brazilian Real)</p>
          <p><strong>Cache TTL:</strong> 60 seconds</p>
          <p><strong>Sources:</strong> 3 sources per currency, with graceful error handling</p>
          <p><strong>GitHub:</strong> <a href="https://github.com/Mridul-Tilwaliya/currency-exchange-api" target="_blank">View Repository</a></p>
        </div>
      </div>
    </body>
    </html>
  `);
});

// GET /quotes endpoint
app.get('/quotes', async (req, res) => {
  try {
    const currency = req.query.currency || 'ARS'; // Default to ARS
    const quotes = await getQuotes(currency);
    
    if (quotes.length === 0) {
      return res.status(503).json({
        error: 'No quotes available',
        message: 'Unable to fetch quotes from any source. Please try again later.'
      });
    }

    res.json(quotes);
  } catch (error) {
    console.error('Error in /quotes:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /average endpoint
app.get('/average', async (req, res) => {
  try {
    const currency = req.query.currency || 'ARS'; // Default to ARS
    const average = await getAverage(currency);
    res.json(average);
  } catch (error) {
    console.error('Error in /average:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// GET /slippage endpoint
app.get('/slippage', async (req, res) => {
  try {
    const currency = req.query.currency || 'ARS'; // Default to ARS
    const slippage = await getSlippage(currency);
    
    if (slippage.length === 0) {
      return res.status(503).json({
        error: 'No slippage data available',
        message: 'Unable to calculate slippage. Please try again later.'
      });
    }

    res.json(slippage);
  } catch (error) {
    console.error('Error in /slippage:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    database: 'connected'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Currency Exchange API running on port ${PORT}`);
  console.log(`📊 Database initialized`);
  console.log(`💱 Endpoints available:`);
  console.log(`   GET /quotes?currency=ARS|BRL`);
  console.log(`   GET /average?currency=ARS|BRL`);
  console.log(`   GET /slippage?currency=ARS|BRL`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing database...');
  db.close();
  process.exit(0);
});

module.exports = app;

