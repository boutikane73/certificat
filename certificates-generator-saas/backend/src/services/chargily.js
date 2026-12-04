const crypto = require('crypto');
const config = require('../config/env');

function verifyChargilySignature(rawBodyBuffer, signatureHeader) {
  if (!config.chargily.webhookSecret || !signatureHeader || !rawBodyBuffer) {
    return false;
  }
  const computed = crypto
    .createHmac('sha256', config.chargily.webhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const sigBuf = Buffer.from(String(signatureHeader).trim(), 'utf8');
  const compBuf = Buffer.from(computed, 'utf8');
  if (sigBuf.length !== compBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, compBuf);
}

async function createChargilyCheckout({ amountDzd, plan, user, paymentId }) {
  if (!config.chargily.apiKey || config.chargily.apiKey.startsWith('test_sk_replace')) {
    const mockId = `chk_local_test_${paymentId}_${Date.now()}`;
    return {
      id: mockId,
      checkout_url: `${config.frontendUrl}/?payment_sim=success&payment_id=${paymentId}&checkout_id=${mockId}`,
      simulated: true
    };
  }

  const body = {
    amount: Number(amountDzd),
    currency: 'dzd',
    success_url: `${config.frontendUrl}/?payment_status=success&payment_id=${paymentId}`,
    failure_url: `${config.frontendUrl}/?payment_status=failed&payment_id=${paymentId}`,
    webhook_endpoint: `${config.appUrl}/api/webhooks/chargily`,
    locale: 'ar',
    metadata: {
      payment_id: String(paymentId),
      user_id: String(user.id),
      plan_id: String(plan.id),
      organization: String(user.organization_name || '')
    }
  };

  const response = await fetch(`${config.chargily.baseUrl}/checkouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.chargily.apiKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify(body)
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.message || 'فشل إنشاء جلسة الدفع لدى شارحيلي');
  }
  return {
    id: data.id,
    checkout_url: data.checkout_url,
    simulated: false
  };
}

module.exports = { verifyChargilySignature, createChargilyCheckout };
