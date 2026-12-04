const express = require('express');
const { run, get, all } = require('../db/database');
const { requireAuth, getActiveSubscription } = require('../middleware/auth');
const { createChargilyCheckout } = require('../services/chargily');

const router = express.Router();

async function activateSubscriptionForPayment(payment) {
  const plan = await get('SELECT * FROM plans WHERE id = ?', [payment.plan_id]);
  if (!plan) return;

  await run(
    `UPDATE payments SET status = 'paid', updated_at = datetime('now') WHERE id = ?`,
    [payment.id]
  );

  const currentSub = await get(
    `SELECT * FROM subscriptions
     WHERE user_id = ? AND status = 'active' AND datetime(expires_at) > datetime('now')
     ORDER BY datetime(expires_at) DESC LIMIT 1`,
    [payment.user_id]
  );

  if (currentSub) {
    await run(
      `UPDATE subscriptions
       SET plan_id = ?, expires_at = datetime(expires_at, '+' || ? || ' days'), updated_at = datetime('now')
       WHERE id = ?`,
      [plan.id, plan.duration_days, currentSub.id]
    );
  } else {
    await run(
      `INSERT INTO subscriptions (user_id, plan_id, status, starts_at, expires_at)
       VALUES (?, ?, 'active', datetime('now'), datetime('now', '+' || ? || ' days'))`,
      [payment.user_id, plan.id, plan.duration_days]
    );
  }
}

router.get('/plans', async (req, res) => {
  const plans = await all('SELECT * FROM plans WHERE is_active = 1 ORDER BY amount_dzd ASC');
  return res.json({ ok: true, plans });
});

router.get('/status', requireAuth, async (req, res) => {
  const subscription = await getActiveSubscription(req.user.id);
  const payments = await all(
    `SELECT p.*, pl.name_ar AS plan_name
     FROM payments p
     LEFT JOIN plans pl ON pl.id = p.plan_id
     WHERE p.user_id = ?
     ORDER BY p.id DESC LIMIT 20`,
    [req.user.id]
  );
  return res.json({ ok: true, subscription, payments });
});

router.post('/create-checkout', requireAuth, async (req, res) => {
  try {
    const planId = String(req.body.plan_id || '').trim();
    const plan = await get('SELECT * FROM plans WHERE id = ? AND is_active = 1', [planId]);
    if (!plan) {
      return res.status(404).json({ ok: false, error: 'الباقة المختارة غير موجودة.' });
    }

    const inserted = await run(
      `INSERT INTO payments (user_id, plan_id, amount_dzd, currency, status)
       VALUES (?, ?, ?, 'dzd', 'pending')`,
      [req.user.id, plan.id, plan.amount_dzd]
    );

    const checkout = await createChargilyCheckout({
      amountDzd: plan.amount_dzd,
      plan,
      user: req.user,
      paymentId: inserted.id
    });

    await run(
      `UPDATE payments SET chargily_checkout_id = ?, checkout_url = ?, updated_at = datetime('now') WHERE id = ?`,
      [checkout.id, checkout.checkout_url, inserted.id]
    );

    return res.json({
      ok: true,
      payment_id: inserted.id,
      checkout_id: checkout.id,
      checkout_url: checkout.checkout_url,
      simulated: checkout.simulated
    });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message || 'تعذر إنشاء عملية الدفع.' });
  }
});

router.post('/simulate-confirm', requireAuth, async (req, res) => {
  const config = require('../config/env');
  if (config.chargily.apiKey && !config.chargily.apiKey.startsWith('test_sk_replace')) {
    return res.status(403).json({ ok: false, error: 'المحاكاة معطلة في وضع الربط الفعلي.' });
  }
  const paymentId = Number(req.body.payment_id);
  const payment = await get('SELECT * FROM payments WHERE id = ? AND user_id = ?', [paymentId, req.user.id]);
  if (!payment) {
    return res.status(404).json({ ok: false, error: 'عملية الدفع غير موجودة.' });
  }
  if (payment.status !== 'paid') {
    await activateSubscriptionForPayment(payment);
  }
  const subscription = await getActiveSubscription(req.user.id);
  return res.json({ ok: true, subscription });
});

module.exports = { router, activateSubscriptionForPayment };
