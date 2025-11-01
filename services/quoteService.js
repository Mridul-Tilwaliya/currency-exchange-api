const { stmt } = require('../database');
const { getAllARSQuotes } = require('../scrapers/arsScrapers');
const { getAllBRLQuotes } = require('../scrapers/brlScrapers');

const CACHE_TTL_SECONDS = 60;

/**
 * Get quotes for a currency, using cache if available
 */
async function getQuotes(currency) {
  const currencyUpper = currency.toUpperCase();
  
  if (!['ARS', 'BRL'].includes(currencyUpper)) {
    throw new Error('Invalid currency. Must be ARS or BRL');
  }

  // Try to get from cache first
  const cached = stmt.getCached.all(currencyUpper);
  
  if (cached.length > 0) {
    console.log(`Returning cached quotes for ${currencyUpper}`);
    return cached.map(row => ({
      buy_price: row.buy_price,
      sell_price: row.sell_price,
      source: row.source
    }));
  }

  // Cache miss - fetch fresh data
  console.log(`Fetching fresh quotes for ${currencyUpper}`);
  let quotes = [];

  try {
    if (currencyUpper === 'ARS') {
      quotes = await getAllARSQuotes();
    } else {
      quotes = await getAllBRLQuotes();
    }
  } catch (error) {
    console.error(`Error fetching quotes for ${currencyUpper}:`, error.message);
    throw error;
  }

  // Store in cache and log
  const expiresAt = new Date(Date.now() + CACHE_TTL_SECONDS * 1000).toISOString();
  
  quotes.forEach(quote => {
    try {
      // Store in cache
      stmt.insertCache.run(
        currencyUpper,
        quote.source,
        quote.buy_price,
        quote.sell_price,
        expiresAt
      );

      // Log to history
      stmt.insertLog.run(
        currencyUpper,
        quote.source,
        quote.buy_price,
        quote.sell_price
      );
    } catch (error) {
      console.error(`Error storing quote for ${quote.source}:`, error.message);
    }
  });

  return quotes;
}

/**
 * Get average buy and sell prices
 */
async function getAverage(currency) {
  const quotes = await getQuotes(currency);
  
  if (quotes.length === 0) {
    throw new Error('No quotes available to calculate average');
  }

  const totalBuy = quotes.reduce((sum, q) => sum + q.buy_price, 0);
  const totalSell = quotes.reduce((sum, q) => sum + q.sell_price, 0);

  return {
    average_buy_price: parseFloat((totalBuy / quotes.length).toFixed(2)),
    average_sell_price: parseFloat((totalSell / quotes.length).toFixed(2))
  };
}

/**
 * Get slippage for each source
 */
async function getSlippage(currency) {
  const quotes = await getQuotes(currency);
  const average = await getAverage(currency);

  if (quotes.length === 0) {
    throw new Error('No quotes available to calculate slippage');
  }

  return quotes.map(quote => {
    const buySlippage = parseFloat(
      (((quote.buy_price - average.average_buy_price) / average.average_buy_price) * 100).toFixed(2)
    );
    const sellSlippage = parseFloat(
      (((quote.sell_price - average.average_sell_price) / average.average_sell_price) * 100).toFixed(2)
    );

    return {
      buy_price_slippage: buySlippage,
      sell_price_slippage: sellSlippage,
      source: quote.source
    };
  });
}

module.exports = {
  getQuotes,
  getAverage,
  getSlippage
};

