const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { get } = require('../db/database');

async function requireAuth(req, res, next) {
  try {
    const authHeader = req.header('Authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ ok: false, error: 'يجب تسجيل الدخول أولاً.' });
    }
    const decoded = jwt.verify(token, config.jwtSecret);
    const user = await get(
      'SELECT id, full_name, organization_name, email, role, created_at FROM users WHERE id = ?',
      [decoded.userId]
    );
    if (!user) {
      return res.status(401).json({ ok: false, error: 'المستخدم غير موجود.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ ok: false, error: 'جلسة الدخول غير صالحة أو منتهية.' });
  }
}

async function getActiveSubscription(userId) {
  const sub = await get(
    `SELECT s.*, p.name_ar AS plan_name, p.max_batch_size, p.duration_days, p.amount_dzd
     FROM subscriptions s
     JOIN plans p ON p.id = s.plan_id
     WHERE s.user_id = ? AND s.status = 'active' AND datetime(s.expires_at) > datetime('now')
     ORDER BY datetime(s.expires_at) DESC
     LIMIT 1`,
    [userId]
  );
  return sub;
}

async function requireActiveSubscription(req, res, next) {
  try {
    const sub = await getActiveSubscription(req.user.id);
    if (!sub) {
      return res.status(402).json({
        ok: false,
        code: 'SUBSCRIPTION_REQUIRED',
        error: 'اشتراكك غير مفعل أو منتهي الصلاحية. يرجى إتمام الدفع عبر شارحيلي لتفعيل الميزة.'
      });
    }
    req.subscription = sub;
    next();
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'خطأ أثناء التحقق من الاشتراك.' });
  }
}

module.exports = { requireAuth, requireActiveSubscription, getActiveSubscription };
