const goldRateService = require('../src/services/goldRate.service');

async function verify() {
  console.log('Testing GoldRateService.getLiveRates()...');
  try {
    const result = await goldRateService.getLiveRates();
    console.log('Result:', JSON.stringify(result, null, 2));
    
    if (result.data.gold24k > 0 && result.data.gold22k > 0 && result.data.silver > 0) {
      console.log('\n✅ Service test passed! Extracted live rates successfully.');
    } else {
      console.log('\n❌ Service test failed! Extracted values are invalid.');
    }
  } catch (error) {
    console.error('\n❌ CRITICAL ERROR in service:', error.message);
  }
}

verify();
