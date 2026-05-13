const twilioService = require('../../services/twilio.service');
const goldRateService = require('../../services/goldRate.service');
const WhatsappChat = require('../../models/whatsappChat.model');

const generateReplies = async (message) => {
  const text = message.toLowerCase().trim();

  // Robust greeting check: matches "hi", "hello", "hey", "hola" as whole words
  const isGreeting = /\b(hi|hello|hey|hola|vanakkam|namaste)\b/i.test(text);

  if (isGreeting) {
    const welcomeMessage = "👋 Welcome to SDRS Gold Finance!\nGet today’s live gold rates instantly below.";
    
    try {
      const rates = await goldRateService.getLiveRates();
      const rateMessage = `
💰 Today's Live Gold & Silver Rates:

🔸 Gold 24K: ₹${rates.gold24k} / gram
🔸 Gold 22K: ₹${rates.gold22k} / gram
🔸 Gold 18K: ₹${rates.gold18k} / gram
🔸 Silver: ₹${rates.silver} / gram

✅ Live Market Rate
📞 9843257757
`.trim();
      return [welcomeMessage, rateMessage];
    } catch (error) {
      const errorMessage = "⚠️ Live rates unavailable right now. Please try again later.";
      return [welcomeMessage, errorMessage];
    }
  }

  if (text.includes('price')) {
    try {
      const rates = await goldRateService.getLiveRates();
      return [`*Live Market Rates (Chennai):*\n\n24K Gold: ₹${rates.gold24k}/g\n22K Gold: ₹${rates.gold22k}/g\n18K Gold: ₹${rates.gold18k}/g\nSilver: ₹${rates.silver}/g\n\n*Updated:* ${new Date(rates.lastUpdated).toLocaleString()}`];
    } catch (error) {
      return ["Sorry, we're currently unable to fetch the live prices. Please try again later or call us directly."];
    }
  }

  if (text.includes('demo')) {
    return ["*SDRS Gold Finance - Branch Address:*\nNo 1/12, Maruthamalai Main Road,\nVadavalli, Coimbatore,\nTamil Nadu - 641041\n\nContact: +91 9843257757"];
  }

  return ["Thank you for reaching out to SDRS Gold Finance! \n\nPlease reply with 'hi' to see the main menu, or call us directly at +91 9843257757 for immediate assistance."];
};

exports.webhook = async (req, res) => {
  console.log('Incoming WhatsApp Webhook:', JSON.stringify(req.body, null, 2));

  // Always return 200 to Twilio immediately
  res.status(200).send('OK');

  const incomingMsg = req.body.Body || '';
  const fromNumber = req.body.From || '';

  if (!incomingMsg || !fromNumber) {
    console.log('Missing incomingMsg or fromNumber');
    return;
  }

  try {
    // Generate Logic Replies (Array of strings)
    const replyMsgs = await generateReplies(incomingMsg);

    for (const replyMsg of replyMsgs) {
      // Send reply via Twilio
      await twilioService.sendWhatsAppMessage(fromNumber, replyMsg);

      // Save to DB
      await WhatsappChat.create({
        from: fromNumber,
        message: incomingMsg,
        reply: replyMsg
      });
    }
  } catch (error) {
    console.error('Webhook Error:', error.message);
  }
};
