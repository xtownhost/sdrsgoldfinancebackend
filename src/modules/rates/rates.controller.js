const goldRateService = require('../../services/goldRate.service');

const getLiveRates = async (req, res) => {
  try {
    const ratesResponse = await goldRateService.getLiveRates();
    // The service already returns the { status, data } structure
    res.status(200).json(ratesResponse);
  } catch (error) {
    res.status(503).json({
      status: 'error',
      message: error.message
    });
  }
};

module.exports = {
  getLiveRates
};
