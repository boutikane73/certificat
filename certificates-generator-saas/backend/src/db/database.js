const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const config = require('../config/env');

fs.mkdirSync(path.dirname(config.sqlitePath), { recursive: true });

const db = new sqlite3.Database(config.sqlitePath);

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row || null);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

async function initDb() {
  await run(`PRAGMA foreign_keys = ON;`);

  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name TEXT NOT NULL,
      organization_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS plans (
      id TEXT PRIMARY KEY,
      name_ar TEXT NOT NULL,
      description_ar TEXT NOT NULL,
      amount_dzd INTEGER NOT NULL,
      duration_days INTEGER NOT NULL,
      max_batch_size INTEGER NOT NULL DEFAULT 100,
      is_active INTEGER NOT NULL DEFAULT 1
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      starts_at TEXT,
      expires_at TEXT,
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES plans(id)
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      plan_id TEXT NOT NULL,
      chargily_checkout_id TEXT UNIQUE,
      amount_dzd INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'dzd',
      payment_method TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      checkout_url TEXT,
      raw_payload TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES plans(id)
    );
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      stage TEXT NOT NULL,
      student_name TEXT NOT NULL,
      serial_number TEXT NOT NULL,
      grade_text TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const defaultPlans = [
    {
      id: 'starter-monthly',
      name_ar: 'الباقة الشهرية للمؤسسات',
      description_ar: 'إصدار شهادات لجميع المراحل التعليمية + طباعة جماعية حتى 150 شهادة + حفظ السجلات سحابياً.',
      amount_dzd: 2500,
      duration_days: 30,
      max_batch_size: 150
    },
    {
      id: 'pro-semester',
      name_ar: 'باقة الفصل الدراسي / السنوية',
      description_ar: 'إصدار غير محدود للشهادات + طباعة جماعية حتى 1000 شهادة + دعم كامل لجميع القوالب والزخارف.',
      amount_dzd: 9500,
      duration_days: 180,
      max_batch_size: 1000
    },
    {
      id: 'university-annual',
      name_ar: 'باقة الجامعات والمديريات (سنوي)',
      description_ar: 'اشتراك سنوي كامل لمدة 365 يوماً + طباعة جماعية واسعة حتى 5000 شهادة + أولوية في التحديثات.',
      amount_dzd: 18000,
      duration_days: 365,
      max_batch_size: 5000
    }
  ];

  for (const p of defaultPlans) {
    await run(
      `INSERT OR IGNORE INTO plans (id, name_ar, description_ar, amount_dzd, duration_days, max_batch_size, is_active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [p.id, p.name_ar, p.description_ar, p.amount_dzd, p.duration_days, p.max_batch_size]
    );
  }
}

module.exports = { db, run, get, all, initDb };
