'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, '..');
const DB_PATH = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.join(ROOT, 'data', 'chainly.db');

let db;

function getDb() {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  migrate(db);
  return db;
}

function migrate(database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      balance INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS restaurants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL, category TEXT NOT NULL, area TEXT NOT NULL,
      rating REAL NOT NULL, eta_min INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL, emoji TEXT NOT NULL DEFAULT '🍽️'
    );
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      restaurant_id INTEGER NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      name TEXT NOT NULL, price INTEGER NOT NULL, description TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS promos (
      code TEXT PRIMARY KEY, service TEXT NOT NULL,
      percent INTEGER NOT NULL DEFAULT 0, max_discount INTEGER NOT NULL DEFAULT 0,
      flat_discount INTEGER NOT NULL DEFAULT 0, min_spend INTEGER NOT NULL DEFAULT 0,
      description_id TEXT NOT NULL, description_en TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      vehicle TEXT NOT NULL, pickup TEXT NOT NULL, destination TEXT NOT NULL,
      distance_km REAL NOT NULL, fare INTEGER NOT NULL,
      discount INTEGER NOT NULL DEFAULT 0, total INTEGER NOT NULL,
      promo_code TEXT, payment TEXT NOT NULL DEFAULT 'wallet',
      status TEXT NOT NULL DEFAULT 'mencari_driver',
      driver_name TEXT, driver_plate TEXT, driver_rating REAL, driver_vehicle TEXT,
      user_rating INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      restaurant_id INTEGER NOT NULL REFERENCES restaurants(id),
      items_json TEXT NOT NULL, subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL, promo_code TEXT,
      payment TEXT NOT NULL DEFAULT 'wallet', address TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'diterima',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS parcels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      tracking_code TEXT NOT NULL UNIQUE,
      sender_name TEXT NOT NULL, receiver_name TEXT NOT NULL,
      from_area TEXT NOT NULL, to_area TEXT NOT NULL,
      size TEXT NOT NULL, weight_kg REAL NOT NULL, speed TEXT NOT NULL,
      price INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL, promo_code TEXT,
      payment TEXT NOT NULL DEFAULT 'wallet',
      status TEXT NOT NULL DEFAULT 'menunggu_pickup',
      courier TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      type TEXT NOT NULL, amount INTEGER NOT NULL,
      description TEXT NOT NULL, ref TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id),
      title TEXT NOT NULL, body TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_rides_user ON rides(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_parcels_user ON parcels(user_id);
    CREATE INDEX IF NOT EXISTS idx_tx_user ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id);
  `);
}

/** Hash a password with scrypt and a random salt. Format: scrypt:<saltHex>:<hashHex> */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function generateTrackingCode(database) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const year = new Date().getFullYear();
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 6; i += 1) suffix += alphabet[crypto.randomInt(alphabet.length)];
    const code = `CS-${year}-${suffix}`;
    if (!database.prepare('SELECT 1 FROM parcels WHERE tracking_code = ?').get(code)) return code;
  }
  throw new Error('Could not generate a unique tracking code');
}

module.exports = { getDb, hashPassword, verifyPassword, generateTrackingCode, DB_PATH };
