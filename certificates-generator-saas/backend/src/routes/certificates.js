const express = require('express');
const { run, all, get } = require('../db/database');
const config = require('../config/env');
const { requireAuth, requireActiveSubscription, getActiveSubscription } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const rows = await all(
    `SELECT id, stage, student_name, serial_number, grade_text, created_at
     FROM certificates WHERE user_id = ? ORDER BY id DESC LIMIT 100`,
    [req.user.id]
  );
  return res.json({ ok: true, certificates: rows });
});

router.post('/', requireAuth, requireActiveSubscription, async (req, res) => {
  try {
    const stage = String(req.body.stage || 'high').trim();
    const studentName = String(req.body.student_name || '').trim();
    const serialNumber = String(req.body.serial_number || '').trim();
    const gradeText = String(req.body.grade_text || '').trim();
    const payload = req.body.payload || {};

    if (!studentName || !serialNumber) {
      return res.status(400).json({ ok: false, error: 'اسم الطالب والرقم التسلسلي مطلوبان.' });
    }

    const created = await run(
      `INSERT INTO certificates (user_id, stage, student_name, serial_number, grade_text, payload_json)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.user.id, stage, studentName, serialNumber, gradeText, JSON.stringify(payload)]
    );

    return res.status(201).json({ ok: true, id: created.id });
  } catch (err) {
    return res.status(500).json({ ok: false, error: 'تعذر حفظ الشهادة.' });
  }
});

router.post('/batch-authorize', requireAuth, async (req, res) => {
  const count = Number(req.body.count || 0);
  if (count <= 0) {
    return res.status(400).json({ ok: false, error: 'القائمة الجماعية فارغة.' });
  }

  const subscription = await getActiveSubscription(req.user.id);
  if (!subscription) {
    // Free trial: small batches are allowed, printed with a watermark by the client.
    const trialMax = config.trial.maxBatch;
    if (count > trialMax) {
      return res.status(402).json({
        ok: false,
        code: 'SUBSCRIPTION_REQUIRED',
        error: `النسخة التجريبية تسمح بطباعة ${trialMax} شهادات كحد أقصى. اشترك لطباعة ${count} شهادة بدون علامة مائية.`
      });
    }
    return res.json({ ok: true, authorized: true, trial: true, max_batch_size: trialMax });
  }

  const maxAllowed = Number(subscription.max_batch_size || 0);
  if (count > maxAllowed) {
    return res.status(403).json({
      ok: false,
      error: `عدد الشهادات (${count}) يتجاوز الحد المسموح به في باقتك (${maxAllowed} شهادة).`
    });
  }
  return res.json({ ok: true, authorized: true, max_batch_size: maxAllowed });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  const existing = await get('SELECT id FROM certificates WHERE id = ? AND user_id = ?', [id, req.user.id]);
  if (!existing) {
    return res.status(404).json({ ok: false, error: 'السجل غير موجود.' });
  }
  await run('DELETE FROM certificates WHERE id = ? AND user_id = ?', [id, req.user.id]);
  return res.json({ ok: true });
});

module.exports = router;
