require('dotenv').config();
const path = require('path');

const nodeEnv = process.env.NODE_ENV || 'development';
const DEFAULT_JWT_SECRET = 'dev-secret-change-in-production';
const jwtSecret = process.env.JWT_SECRET || DEFAULT_JWT_SECRET;

if (nodeEnv === 'production' && (!process.env.JWT_SECRET || jwtSecret === DEFAULT_JWT_SECRET)) {
  console.error('FATAL: JWT_SECRET must be set to a unique secret when NODE_ENV=production.');
  process.exit(1);
}
if (nodeEnv === 'production' && jwtSecret.length < 32) {
  console.warn('WARNING: JWT_SECRET is shorter than 32 characters; use a longer random value.');
}

module.exports = {
  port: Number(process.env.PORT || 4000),
  nodeEnv,
  appUrl: process.env.APP_URL || 'http://localhost:4000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:4000',
  jwtSecret,
  sqlitePath: process.env.SQLITE_PATH
    ? path.resolve(process.cwd(), process.env.SQLITE_PATH)
    : path.resolve(__dirname, '../../data/certificates_saas.sqlite'),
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
