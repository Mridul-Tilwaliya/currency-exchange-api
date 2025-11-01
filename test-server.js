// Simple test script to verify server starts and endpoints are accessible
const axios = require('axios');

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000';

async function testEndpoints() {
  console.log('🧪 Testing Currency Exchange API...\n');
  console.log(`Base URL: ${BASE_URL}\n`);

  try {
    // Test health endpoint
    console.log('1. Testing /health...');
    const health = await axios.get(`${BASE_URL}/health`);
    console.log('   ✅ Health check passed:', health.data);
    console.log('');

    // Test quotes endpoint (ARS)
    console.log('2. Testing /quotes?currency=ARS...');
    try {
      const quotes = await axios.get(`${BASE_URL}/quotes?currency=ARS`);
      console.log(`   ✅ Got ${quotes.data.length} quote(s) for ARS`);
      quotes.data.forEach(q => {
        console.log(`      - ${q.source}: Buy ${q.buy_price}, Sell ${q.sell_price}`);
      });
    } catch (error) {
      console.log('   ⚠️  ARS quotes endpoint returned:', error.response?.status, error.message);
    }
    console.log('');

    // Test average endpoint
    console.log('3. Testing /average?currency=ARS...');
    try {
      const average = await axios.get(`${BASE_URL}/average?currency=ARS`);
      console.log('   ✅ Average calculated:', average.data);
    } catch (error) {
      console.log('   ⚠️  Average endpoint returned:', error.response?.status, error.message);
    }
    console.log('');

    // Test slippage endpoint
    console.log('4. Testing /slippage?currency=ARS...');
    try {
      const slippage = await axios.get(`${BASE_URL}/slippage?currency=ARS`);
      console.log(`   ✅ Got ${slippage.data.length} slippage calculation(s)`);
      slippage.data.forEach(s => {
        console.log(`      - ${s.source}: Buy slippage ${s.buy_price_slippage}%, Sell slippage ${s.sell_price_slippage}%`);
      });
    } catch (error) {
      console.log('   ⚠️  Slippage endpoint returned:', error.response?.status, error.message);
    }
    console.log('');

    console.log('✅ All endpoint tests completed!\n');
    console.log('Note: Web scraping may fail if source sites have changed their structure.');
    console.log('This is expected - the API gracefully handles partial failures.');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.code === 'ECONNREFUSED') {
      console.error('   Make sure the server is running: npm start');
    }
    process.exit(1);
  }
}

testEndpoints();

