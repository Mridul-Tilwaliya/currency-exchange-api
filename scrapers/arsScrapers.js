const axios = require('axios');
const cheerio = require('cheerio');

// Common headers to mimic browser requests
const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'es-AR,es;q=0.9,en;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Upgrade-Insecure-Requests': '1'
};

// Helper function to extract number from text
function extractNumber(text) {
  if (!text) return null;
  const cleaned = text.replace(/[^\d,.-]/g, '').replace(',', '.');
  const number = parseFloat(cleaned);
  return isNaN(number) ? null : number;
}

/**
 * Scrape Ambito.com for USD/ARS rates
 */
async function scrapeAmbito() {
  try {
    const url = 'https://www.ambito.com/contenidos/dolar.html';
    const response = await axios.get(url, { 
      headers: DEFAULT_HEADERS,
      timeout: 10000,
      validateStatus: () => true // Don't throw on any status
    });

    if (response.status !== 200) {
      throw new Error(`HTTP ${response.status}`);
    }

    const $ = cheerio.load(response.data);
    
    // Try multiple selectors as Ambito might change their HTML
    const selectors = [
      '.data-valor-compra', '.data-valor-venta',
      '[data-compra]', '[data-venta]',
      '.compra', '.venta',
      '#compra', '#venta'
    ];

    let buyPrice = null;
    let sellPrice = null;

    // Try to find buy/sell prices in various ways
    const text = $.text();
    
    // Look for common patterns
    const buyMatch = text.match(/compra[:\s]+[\d.,]+/i);
    const sellMatch = text.match(/venta[:\s]+[\d.,]+/i);
    
    if (buyMatch) {
      buyPrice = extractNumber(buyMatch[0]);
    }
    if (sellMatch) {
      sellPrice = extractNumber(sellMatch[0]);
    }

    // Try finding in script tags (often contains JSON data)
    $('script').each((i, elem) => {
      const scriptContent = $(elem).html();
      if (scriptContent) {
        // Look for JSON data
        const jsonMatch = scriptContent.match(/["']compra["']\s*:\s*([\d.,]+)/i);
        const jsonMatch2 = scriptContent.match(/["']venta["']\s*:\s*([\d.,]+)/i);
        if (jsonMatch && !buyPrice) buyPrice = extractNumber(jsonMatch[1]);
        if (jsonMatch2 && !sellPrice) sellPrice = extractNumber(jsonMatch2[1]);
      }
    });

    // Try data attributes
    $('[data-compra], [data-buy]').each((i, elem) => {
      if (!buyPrice) buyPrice = extractNumber($(elem).attr('data-compra') || $(elem).attr('data-buy'));
    });
    
    $('[data-venta], [data-sell]').each((i, elem) => {
      if (!sellPrice) sellPrice = extractNumber($(elem).attr('data-venta') || $(elem).attr('data-sell'));
    });

    // Fallback: look for large numbers that could be exchange rates (typically 100-1000 for ARS)
    if (!buyPrice || !sellPrice) {
      const numbers = text.match(/[\d]{3,6}[.,]?[\d]{0,2}/g) || [];
      const validNumbers = numbers.map(n => extractNumber(n)).filter(n => n && n > 50 && n < 10000);
      if (validNumbers.length >= 2) {
        if (!buyPrice) buyPrice = Math.min(...validNumbers);
        if (!sellPrice) sellPrice = Math.max(...validNumbers);
      }
    }

    if (!buyPrice || !sellPrice) {
      throw new Error('Could not extract prices from Ambito');
    }

    return {
      buy_price: buyPrice,
      sell_price: sellPrice,
      source: url
    };
  } catch (error) {
    console.error('Error scraping Ambito:', error.message);
    throw error;
  }
}

/**
 * Scrape DolarHoy.com for USD/ARS rates
 */
async function scrapeDolarHoy() {
  try {
    const url = 'https://www.dolarhoy.com';
    const response = await axios.get(url, { 
      headers: DEFAULT_HEADERS,
      timeout: 10000,
      validateStatus: () => true
    });

    if (response.status !== 200) {
      throw new Error(`HTTP ${response.status}`);
    }

    const $ = cheerio.load(response.data);
    
    let buyPrice = null;
    let sellPrice = null;

    // DolarHoy typically uses specific classes
    const buySelectors = ['.compra .val', '.buy .val', '[data-compra]', '.precio-compra'];
    const sellSelectors = ['.venta .val', '.sell .val', '[data-venta]', '.precio-venta'];

    for (const selector of buySelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        buyPrice = extractNumber(elem.text());
        if (buyPrice) break;
      }
    }

    for (const selector of sellSelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        sellPrice = extractNumber(elem.text());
        if (sellPrice) break;
      }
    }

    // Fallback: search in text content
    if (!buyPrice || !sellPrice) {
      const text = $.text();
      const numbers = text.match(/[\d]{3,6}[.,]?[\d]{0,2}/g) || [];
      const validNumbers = numbers.map(n => extractNumber(n)).filter(n => n && n > 50 && n < 10000);
      
      if (validNumbers.length >= 2) {
        if (!buyPrice) buyPrice = Math.min(...validNumbers);
        if (!sellPrice) sellPrice = Math.max(...validNumbers);
      }
    }

    if (!buyPrice || !sellPrice) {
      throw new Error('Could not extract prices from DolarHoy');
    }

    return {
      buy_price: buyPrice,
      sell_price: sellPrice,
      source: url
    };
  } catch (error) {
    console.error('Error scraping DolarHoy:', error.message);
    throw error;
  }
}

/**
 * Scrape Cronista.com for USD/ARS rates
 */
async function scrapeCronista() {
  try {
    const url = 'https://www.cronista.com/MercadosOnline/moneda.html?id=ARSB';
    const response = await axios.get(url, { 
      headers: DEFAULT_HEADERS,
      timeout: 10000,
      validateStatus: () => true
    });

    if (response.status !== 200) {
      throw new Error(`HTTP ${response.status}`);
    }

    const $ = cheerio.load(response.data);
    
    let buyPrice = null;
    let sellPrice = null;

    // Cronista selectors
    const buySelectors = ['.buy-price', '.compra', '[data-buy]', '.precio-compra'];
    const sellSelectors = ['.sell-price', '.venta', '[data-sell]', '.precio-venta'];

    for (const selector of buySelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        buyPrice = extractNumber(elem.text());
        if (buyPrice) break;
      }
    }

    for (const selector of sellSelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        sellPrice = extractNumber(elem.text());
        if (sellPrice) break;
      }
    }

    // Try to find in script tags with JSON
    if (!buyPrice || !sellPrice) {
      $('script').each((i, elem) => {
        const scriptContent = $(elem).html();
        if (scriptContent && (scriptContent.includes('compra') || scriptContent.includes('buy'))) {
          const numbers = scriptContent.match(/[\d]{3,6}[.,]?[\d]{0,2}/g) || [];
          const validNumbers = numbers.map(n => extractNumber(n)).filter(n => n && n > 50 && n < 10000);
          if (validNumbers.length >= 2) {
            if (!buyPrice) buyPrice = Math.min(...validNumbers);
            if (!sellPrice) sellPrice = Math.max(...validNumbers);
          }
        }
      });
    }

    // Last resort: extract from page text
    if (!buyPrice || !sellPrice) {
      const text = $.text();
      const numbers = text.match(/[\d]{3,6}[.,]?[\d]{0,2}/g) || [];
      const validNumbers = numbers.map(n => extractNumber(n)).filter(n => n && n > 50 && n < 10000);
      
      if (validNumbers.length >= 2) {
        if (!buyPrice) buyPrice = Math.min(...validNumbers);
        if (!sellPrice) sellPrice = Math.max(...validNumbers);
      }
    }

    if (!buyPrice || !sellPrice) {
      throw new Error('Could not extract prices from Cronista');
    }

    return {
      buy_price: buyPrice,
      sell_price: sellPrice,
      source: url
    };
  } catch (error) {
    console.error('Error scraping Cronista:', error.message);
    throw error;
  }
}

/**
 * Get all ARS quotes from all sources
 * Returns array of successful quotes, even if some fail
 */
async function getAllARSQuotes() {
  const results = [];
  const sources = [
    { name: 'Ambito', fn: scrapeAmbito },
    { name: 'DolarHoy', fn: scrapeDolarHoy },
    { name: 'Cronista', fn: scrapeCronista }
  ];

  // Run all scrapers in parallel with error handling
  const promises = sources.map(async (source) => {
    try {
      const quote = await source.fn();
      return quote;
    } catch (error) {
      console.error(`Failed to scrape ${source.name}:`, error.message);
      return null;
    }
  });

  const quotes = await Promise.all(promises);
  return quotes.filter(q => q !== null);
}

module.exports = {
  scrapeAmbito,
  scrapeDolarHoy,
  scrapeCronista,
  getAllARSQuotes
};

