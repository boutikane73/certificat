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

// Public, non-secret settings the frontend needs (trial limits etc.).
app.get('/api/config', (req, res) => {
  res.json({ ok: true, trial: { max_batch: config.trial.maxBatch } });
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
