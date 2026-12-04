const express = require('express');
const { get, run } = require('../db/database');
const { verifyChargilySignature } = require('../services/chargily');
const { activateSubscriptionForPayment } = require('./billing');

const router = express.Router();

router.post('/chargily', async (req, res) => {
  try {
    const signature = req.header('signature');
    const rawBody = req.rawBody;

    if (!verifyChargilySignature(rawBody, signature)) {
      return res.status(401).json({ ok: false, error: 'Invalid Chargily signature' });
    }

    const event = req.body || {};
    const eventType = event.type || '';
    const data = event.data || {};
    const metadata = data.metadata || {};

    let payment = null;
    if (metadata.payment_id) {
      payment = await get('SELECT * FROM payments WHERE id = ?', [Number(metadata.payment_id)]);
    }
    if (!payment && data.id) {
      payment = await get('SELECT * FROM payments WHERE chargily_checkout_id = ?', [String(data.id)]);
    }

    if (!payment) {
      return res.status(200).json({ ok: true, ignored: 'payment_not_found' });
    }

    if (eventType === 'checkout.paid') {
      if (payment.status !== 'paid') {
        await run(
          `UPDATE payments SET payment_method = ?, raw_payload = ?, updated_at = datetime('now') WHERE id = ?`,
          [data.payment_method || null, JSON.stringify(event), payment.id]
        );
        await activateSubscriptionForPayment(payment);
      }
    } else if (eventType === 'checkout.failed' || eventType === 'checkout.canceled') {
      if (payment.status === 'pending') {
        await run(
          `UPDATE payments SET status = ?, raw_payload = ?, updated_at = datetime('now') WHERE id = ?`,
          [eventType === 'checkout.failed' ? 'failed' : 'canceled', JSON.stringify(event), payment.id]
        );
      }
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'Webhook processing error' });
  }
});

module.exports = router;
