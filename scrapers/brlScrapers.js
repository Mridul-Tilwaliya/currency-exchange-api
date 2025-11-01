const axios = require('axios');
const cheerio = require('cheerio');

// Common headers to mimic browser requests
const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8',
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
 * Scrape Wise.com for USD/BRL rates
 */
async function scrapeWise() {
  try {
    // Wise uses an API endpoint that we can try to access
    // Alternatively, we scrape the converter page
    const url = 'https://wise.com/es/currency-converter/brl-to-usd-rate';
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

    // Wise typically shows rates in specific elements
    const rateSelectors = [
      '[data-testid="rate"]',
      '.rate',
      '.converter-rate',
      '[class*="rate"]',
      '[data-rate]'
    ];

    for (const selector of rateSelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        const rateText = elem.text();
        const rate = extractNumber(rateText);
        if (rate && rate > 0.1 && rate < 10) { // BRL/USD is typically 0.15-0.25, but we need USD/BRL which is inverse
          // If we get BRL/USD, convert to USD/BRL
          buyPrice = 1 / rate;
          sellPrice = buyPrice * 1.02; // Approximate spread
          break;
        }
      }
    }

    // Alternative: look for USD/BRL directly
    if (!buyPrice) {
      const text = $.text();
      // Look for patterns like "1 USD = 5.2 BRL" or similar
      const usdBrlMatch = text.match(/1\s*USD\s*=\s*([\d.,]+)\s*BRL/i);
      if (usdBrlMatch) {
        buyPrice = extractNumber(usdBrlMatch[1]);
        sellPrice = buyPrice * 1.02;
      } else {
        // Look for BRL/USD and invert
        const brlUsdMatch = text.match(/([\d.,]+)\s*BRL\s*=\s*1\s*USD/i);
        if (brlUsdMatch) {
          const brlAmount = extractNumber(brlUsdMatch[1]);
          if (brlAmount) {
            buyPrice = brlAmount;
            sellPrice = buyPrice * 1.02;
          }
        }
      }
    }

    // Try script tags for JSON data
    if (!buyPrice) {
      $('script').each((i, elem) => {
        const scriptContent = $(elem).html();
        if (scriptContent && (scriptContent.includes('rate') || scriptContent.includes('BRL'))) {
          // Try to find rate values
          const rateMatch = scriptContent.match(/"rate":\s*([\d.,]+)/i);
          if (rateMatch) {
            const rate = extractNumber(rateMatch[1]);
            if (rate && rate > 0.1 && rate < 10) {
              buyPrice = 1 / rate; // Assuming it's BRL/USD
              sellPrice = buyPrice * 1.02;
            } else if (rate && rate > 1) {
              buyPrice = rate; // Assuming it's USD/BRL
              sellPrice = buyPrice * 1.02;
            }
          }
        }
      });
    }

    if (!buyPrice || !sellPrice) {
      throw new Error('Could not extract prices from Wise');
    }

    return {
      buy_price: buyPrice,
      sell_price: sellPrice,
      source: url
    };
  } catch (error) {
    console.error('Error scraping Wise:', error.message);
    throw error;
  }
}

/**
 * Scrape Nubank.com.br for USD/BRL rates
 */
async function scrapeNubank() {
  try {
    const url = 'https://nubank.com.br/taxas-conversao/';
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

    // Nubank might display rates in tables or specific elements
    const rateSelectors = [
      '[data-conversion-rate]',
      '.conversion-rate',
      '.rate',
      '[class*="taxa"]',
      '[class*="conversao"]'
    ];

    for (const selector of rateSelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        const rateText = elem.text();
        const rate = extractNumber(rateText);
        if (rate && rate > 1 && rate < 10) { // USD/BRL typically 4.5-6.0
          buyPrice = rate;
          sellPrice = rate * 1.02;
          break;
        }
      }
    }

    // Search for USD to BRL patterns
    if (!buyPrice) {
      const text = $.text();
      const usdBrlMatch = text.match(/USD.*?([\d.,]{3,6})/i);
      if (usdBrlMatch) {
        buyPrice = extractNumber(usdBrlMatch[1]);
        if (buyPrice && buyPrice > 1 && buyPrice < 10) {
          sellPrice = buyPrice * 1.02;
        } else {
          buyPrice = null;
        }
      }
    }

    // Look in tables
    if (!buyPrice) {
      $('table tr').each((i, row) => {
        const rowText = $(row).text();
        if (rowText.includes('USD') || rowText.includes('BRL')) {
          const numbers = rowText.match(/[\d.,]{3,6}/g) || [];
          const validNumbers = numbers.map(n => extractNumber(n)).filter(n => n && n > 1 && n < 10);
          if (validNumbers.length > 0) {
            buyPrice = validNumbers[0];
            sellPrice = buyPrice * 1.02;
            return false; // break
          }
        }
      });
    }

    if (!buyPrice || !sellPrice) {
      throw new Error('Could not extract prices from Nubank');
    }

    return {
      buy_price: buyPrice,
      sell_price: sellPrice,
      source: url
    };
  } catch (error) {
    console.error('Error scraping Nubank:', error.message);
    throw error;
  }
}

/**
 * Scrape NomadGlobal.com for USD/BRL rates
 */
async function scrapeNomad() {
  try {
    const url = 'https://www.nomadglobal.com';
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

    // Nomad might have exchange rate display
    const rateSelectors = [
      '[data-rate]',
      '.exchange-rate',
      '.rate',
      '[class*="rate"]',
      '[class*="cotacao"]'
    ];

    for (const selector of rateSelectors) {
      const elem = $(selector).first();
      if (elem.length) {
        const rateText = elem.text();
        const rate = extractNumber(rateText);
        if (rate && rate > 1 && rate < 10) {
          buyPrice = rate;
          sellPrice = rate * 1.02;
          break;
        }
      }
    }

    // Search page content
    if (!buyPrice) {
      const text = $.text();
      // Look for USD/BRL or BRL patterns
      const usdBrlMatch = text.match(/(?:USD|dólar).*?([\d.,]{3,6})/i);
      if (usdBrlMatch) {
        buyPrice = extractNumber(usdBrlMatch[1]);
        if (buyPrice && buyPrice > 1 && buyPrice < 10) {
          sellPrice = buyPrice * 1.02;
        } else {
          buyPrice = null;
        }
      }
    }

    // Try script tags
    if (!buyPrice) {
      $('script').each((i, elem) => {
        const scriptContent = $(elem).html();
        if (scriptContent && scriptContent.includes('BRL')) {
          const rateMatch = scriptContent.match(/[\d.]{3,6}/g);
          if (rateMatch) {
            const rates = rateMatch.map(r => extractNumber(r)).filter(r => r && r > 1 && r < 10);
            if (rates.length > 0) {
              buyPrice = rates[0];
              sellPrice = buyPrice * 1.02;
              return false;
            }
          }
        }
      });
    }

    if (!buyPrice || !sellPrice) {
      throw new Error('Could not extract prices from Nomad');
    }

    return {
      buy_price: buyPrice,
      sell_price: sellPrice,
      source: url
    };
  } catch (error) {
    console.error('Error scraping Nomad:', error.message);
    throw error;
  }
}

/**
 * Get all BRL quotes from all sources
 * Returns array of successful quotes, even if some fail
 */
async function getAllBRLQuotes() {
  const results = [];
  const sources = [
    { name: 'Wise', fn: scrapeWise },
    { name: 'Nubank', fn: scrapeNubank },
    { name: 'Nomad', fn: scrapeNomad }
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
  scrapeWise,
  scrapeNubank,
  scrapeNomad,
  getAllBRLQuotes
};

