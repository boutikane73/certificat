const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const { initDb } = require('./db/database');
const authRoutes = require('./routes/auth');
const { router: billingRoutes } = require('./routes/billing');
const webhookRoutes = require('./routes/webhooks');
const certRoutes = require('./routes/certificates');

const app = express();

// Behind Railway's proxy: needed so rate limiting sees the real client IP.
app.set('trust proxy', 1);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());

app.use(
  express.json({
    limit: '5mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    }
  })
);

app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'certificates-saas', mode: config.chargily.mode });
});

app.use('/api/auth', authRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/certificates', certRoutes);

const frontendDir = path.resolve(__dirname, '../../frontend');
app.use(express.static(frontendDir));

app.get('*', (req, res) => {
  res.sendFile(path.join(frontendDir, 'index.html'));
});

initDb()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`Certificates SaaS server running on http://localhost:${config.port}`);
    });
  })
  .catch((err) => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
  });
