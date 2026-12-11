require('dotenv').config();
const path = require('path');

module.exports = {
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appUrl: process.env.APP_URL || 'http://localhost:4000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:4000',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  sqlitePath: process.env.SQLITE_PATH
    ? path.resolve(process.cwd(), process.env.SQLITE_PATH)
    : path.resolve(__dirname, '../../data/certificates_saas.sqlite'),
  trial: {
    // Max certificates in one batch print for accounts without an active subscription.
    maxBatch: Math.max(1, Number(process.env.TRIAL_MAX_BATCH || 3))
  },
  chargily: {
    apiKey: process.env.CHARGILY_API_KEY || '',
    webhookSecret: process.env.CHARGILY_WEBHOOK_SECRET || '',
    mode: process.env.CHARGILY_MODE === 'live' ? 'live' : 'test',
    baseUrl:
      process.env.CHARGILY_MODE === 'live'
        ? 'https://pay.chargily.net/api/v2'
        : 'https://pay.chargily.net/test/api/v2'
  }
};
