const express = require('express');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { run, get } = require('../db/database');
const { requireAuth, getActiveSubscription } = require('../middleware/auth');

const router = express.Router();

const MIN_PASSWORD_LENGTH = 8;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { ok: false, error: 'محاولات كثيرة. يرجى المحاولة بعد 15 دقيقة.' }
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'تم تجاوز عدد محاولات إنشاء الحسابات. يرجى المحاولة لاحقاً.' }
});

router.post('/register', registerLimiter, async (req, res) => {
  try {
    const fullName = String(req.body.full_name || '').trim();
    const organizationName = String(req.body.organization_name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!fullName || !organizationName || !email || password.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        ok: false,
        error: 'يرجى إدخال الاسم الكامل، اسم المؤسسة، البريد الإلكتروني، وكلمة مرور (8 أحرف فأكثر).'
      });
    }

    const existing = await get('SELECT id FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(409).json({ ok: false, error: 'البريد الإلكتروني مسجل مسبقاً.' });
    }

    const hash = await bcrypt.hash(password, 10);
    const created = await run(
      'INSERT INTO users (full_name, organization_name, email, password_hash) VALUES (?, ?, ?, ?)',
      [fullName, organizationName, email, hash]
    );

    const token = jwt.sign({ userId: created.id }, config.jwtSecret, { expiresIn: '7d' });
    const user = await get(
      'SELECT id, full_name, organization_name, email, role, created_at FROM users WHERE id = ?',
      [created.id]
    );
    const subscription = await getActiveSubscription(user.id);

    return res.status(201).json({ ok: true, token, user, subscription });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'تعذر إنشاء الحساب.' });
  }
});

router.post('/login', loginLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!email || !password) {
      return res.status(400).json({ ok: false, error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
    }

    const userRow = await get('SELECT * FROM users WHERE email = ?', [email]);
    if (!userRow) {
      return res.status(401).json({ ok: false, error: 'بيانات الدخول غير صحيحة.' });
    }

    const valid = await bcrypt.compare(password, userRow.password_hash);
    if (!valid) {
      return res.status(401).json({ ok: false, error: 'بيانات الدخول غير صحيحة.' });
    }

    const token = jwt.sign({ userId: userRow.id }, config.jwtSecret, { expiresIn: '7d' });
    const user = {
      id: userRow.id,
      full_name: userRow.full_name,
      organization_name: userRow.organization_name,
      email: userRow.email,
      role: userRow.role,
      created_at: userRow.created_at
    };
    const subscription = await getActiveSubscription(user.id);

    return res.json({ ok: true, token, user, subscription });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'حدث خطأ أثناء تسجيل الدخول.' });
  }
});

router.get('/me', requireAuth, async (req, res) => {
  const subscription = await getActiveSubscription(req.user.id);
  return res.json({ ok: true, user: req.user, subscription });
});

module.exports = router;
