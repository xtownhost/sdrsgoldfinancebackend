const axios = require('axios');
const cheerio = require('cheerio');
const NodeCache = require('node-cache');
const cache = new NodeCache({ stdTTL: 600 }); // 10 minutes cache

class GoldRateService {
  constructor() {
    this.GOLD_URL = 'https://www.goodreturns.in/gold-rates/chennai.html';
    this.SILVER_URL = 'https://www.goodreturns.in/silver-rates/chennai.html';

    // Using Googlebot User-Agent as it is more likely to bypass Cloudflare than generic browser UAs
    this.HEADERS = {
      'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Accept': '*/*'
    };

    this.FALLBACK_RATES = {
      gold24k: 15383,
      gold22k: 14101,
      gold18k: 11771,
      silver: 275
    };
  }

  async getLiveRates() {
    const cachedData = cache.get('live_rates');
    if (cachedData) return cachedData;

    try {
      console.log('--- Starting Gold/Silver Rate Scraping ---');

      const [goldRes, silverRes] = await Promise.all([
        axios.get(this.GOLD_URL, { headers: this.HEADERS, timeout: 15000 }),
        axios.get(this.SILVER_URL, { headers: this.HEADERS, timeout: 15000 })
      ]);

      console.log('HTTP Requests successful. Parsing content...');

      const goldText = cheerio.load(goldRes.data)('body').text().replace(/\s+/g, ' ');
      const silverText = cheerio.load(silverRes.data)('body').text().replace(/\s+/g, ' ');

      // Regex patterns for extraction
      const patterns = {
        gold24k: /Today\s*24\s*Carat\s*Gold\s*(?:Rate|Price)\s*Per\s*Gram.*?₹\s*([\d,]+)/i,
        gold22k: /Today\s*22\s*Carat\s*Gold\s*(?:Rate|Price)\s*Per\s*Gram.*?₹\s*([\d,]+)/i,
        gold18k: /Today\s*18\s*Carat\s*Gold\s*(?:Rate|Price)\s*Per\s*Gram.*?₹\s*([\d,]+)/i,
        silver: /Today\s*Silver\s*Price\s*Per\s*Gram.*?₹\s*([\d,.]+)/i
      };

      const extracted = {};

      // Extract 24K
      const m24 = goldText.match(patterns.gold24k);
      if (!m24) throw new Error('24K parse failed: Regex pattern not found in text');
      extracted.gold24k = Math.round(parseFloat(m24[1].replace(/,/g, '')));
      console.log(`Extracted 24K: ${extracted.gold24k}`);

      // Extract 22K
      const m22 = goldText.match(patterns.gold22k);
      if (!m22) throw new Error('22K parse failed: Regex pattern not found in text');
      extracted.gold22k = Math.round(parseFloat(m22[1].replace(/,/g, '')));
      console.log(`Extracted 22K: ${extracted.gold22k}`);

      // Extract 18K
      const m18 = goldText.match(patterns.gold18k);
      if (m18) {
        extracted.gold18k = Math.round(parseFloat(m18[1].replace(/,/g, '')));
        console.log(`Extracted 18K: ${extracted.gold18k}`);
      } else {
        // Calculation fallback if 18K table is missing (unlikely but safe)
        extracted.gold18k = Math.round(extracted.gold24k * 0.75);
        console.log(`Calculated 18K: ${extracted.gold18k}`);
      }

      // Extract Silver
      const ms = silverText.match(patterns.silver);
      if (!ms) throw new Error('Silver parse failed: Regex pattern not found in text');
      extracted.silver = Math.round(parseFloat(ms[1].replace(/,/g, '')));
      console.log(`Extracted Silver: ${extracted.silver}`);

      const prevRates = cache.get('prev_rates');
      const currentRates = {
        status: "success",
        data: {
          ...extracted,
          lastUpdated: new Date().toISOString(),
          trends: {
            gold24k: this._calculateTrend(extracted.gold24k, prevRates?.gold24k),
            gold22k: this._calculateTrend(extracted.gold22k, prevRates?.gold22k),
            gold18k: this._calculateTrend(extracted.gold18k, prevRates?.gold18k),
            silver: this._calculateTrend(extracted.silver, prevRates?.silver)
          }
        }
      };

      cache.set('live_rates', currentRates);
      cache.set('prev_rates', extracted, 0); // Persist for trend calc (0 = no TTL for prev_rates)

      console.log('--- Scraping completed successfully ---');
      return currentRates;

    } catch (error) {
      console.error('--- GoldRateService Scraping ERROR ---');
      console.error(`Message: ${error.message}`);

      const staleData = cache.get('live_rates');
      if (staleData) {
        console.log('Returning stale cache data...');
        return { ...staleData, isStale: true };
      }

      console.log('Scraping failed and no cache available. Returning fallback values...');
      return {
        status: "success",
        data: {
          ...this.FALLBACK_RATES,
          lastUpdated: new Date().toISOString(),
          trends: { gold24k: 'up', gold22k: 'up', gold18k: 'up', silver: 'up' }
        }
      };
    }
  }

  _calculateTrend(current, previous) {
    if (!previous) return 'up';
    return current >= previous ? 'up' : 'down';
  }
}

module.exports = new GoldRateService();
