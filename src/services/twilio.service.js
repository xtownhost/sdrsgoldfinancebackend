const twilio = require('twilio');

class TwilioService {
  constructor() {
    this.client = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );
    this.whatsappNumber = process.env.TWILIO_WHATSAPP_NUMBER;

    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_WHATSAPP_NUMBER) {
      console.warn('⚠️ Twilio WhatsApp environment variables are missing! Bot will not be able to send messages.');
    }
  }

  /**
   * Send WhatsApp message via Twilio
   * @param {string} to - Recipient phone number (e.g., 'whatsapp:+919876543210')
   * @param {string} message - Message text to send
   * @returns {Promise<Object>}
   */
  async sendWhatsAppMessage(to, message) {
    try {
      const response = await this.client.messages.create({
        body: message,
        from: this.whatsappNumber,
        to: to
      });
      return response;
    } catch (error) {
      console.error('Twilio Send Error:', error.message);
      throw error;
    }
  }
}

module.exports = new TwilioService();
