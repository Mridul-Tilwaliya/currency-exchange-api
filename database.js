const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'currency_exchange.db');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Create tables for caching and logging
db.exec(`
  CREATE TABLE IF NOT EXISTS quotes_cache (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    currency TEXT NOT NULL,
    source TEXT NOT NULL,
    buy_price REAL NOT NULL,
    sell_price REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    UNIQUE(currency, source)
  );

  CREATE TABLE IF NOT EXISTS quotes_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    currency TEXT NOT NULL,
    source TEXT NOT NULL,
    buy_price REAL NOT NULL,
    sell_price REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_cache_currency_expires ON quotes_cache(currency, expires_at);
  CREATE INDEX IF NOT EXISTS idx_log_currency_date ON quotes_log(currency, created_at);
`);

// Prepared statements for better performance
const stmt = {
  insertCache: db.prepare(`
    INSERT OR REPLACE INTO quotes_cache (currency, source, buy_price, sell_price, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `),
  
  getCached: db.prepare(`
    SELECT source, buy_price, sell_price 
    FROM quotes_cache 
    WHERE currency = ? AND expires_at > datetime('now')
    ORDER BY source
  `),
  
  insertLog: db.prepare(`
    INSERT INTO quotes_log (currency, source, buy_price, sell_price)
    VALUES (?, ?, ?, ?)
  `),
  
  clearExpired: db.prepare(`
    DELETE FROM quotes_cache WHERE expires_at <= datetime('now')
  `)
};

// Clear expired cache entries periodically
setInterval(() => {
  stmt.clearExpired.run();
}, 60000); // Every minute

module.exports = {
  db,
  stmt
};

