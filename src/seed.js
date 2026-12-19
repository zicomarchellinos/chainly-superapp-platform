'use strict';

const { getDb, hashPassword } = require('./db');
const { RESTAURANTS, PROMOS } = require('./data');

const DEMO_EMAIL = process.env.DEMO_EMAIL || 'demo@chainly.app';
const DEMO_PASSWORD = process.env.DEMO_PASSWORD || 'chainly-demo';

function seedIfEmpty() {
  const db = getDb();
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM restaurants').get();
  if (n > 0) return false;

  const expires = new Date(Date.now() + 90 * 24 * 3600 * 1000).toISOString().slice(0, 10);

  db.exec('BEGIN');
  try {
    const insR = db.prepare(
      'INSERT INTO restaurants (name, category, area, rating, eta_min, delivery_fee, emoji) VALUES (?, ?, ?, ?, ?, ?, ?)',
    );
    const insM = db.prepare(
      'INSERT INTO menu_items (restaurant_id, name, price, description) VALUES (?, ?, ?, ?)',
    );
    for (const [name, category, area, rating, eta, fee, emoji, menu] of RESTAURANTS) {
      const { lastInsertRowid } = insR.run(name, category, area, rating, eta, fee, emoji);
      for (const [item, price, desc] of menu) insM.run(lastInsertRowid, item, price, desc);
    }

    const insP = db.prepare(
      `INSERT INTO promos (code, service, percent, max_discount, flat_discount, min_spend,
        description_id, description_en, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const p of PROMOS) {
      insP.run(p.code, p.service, p.percent, p.max_discount, p.flat_discount,
        p.min_spend, p.description_id, p.description_en, expires);
    }

    // Fictional demo account with balance + sample history.
    const { lastInsertRowid: uid } = db.prepare(
      'INSERT INTO users (name, email, password_hash, balance) VALUES (?, ?, ?, ?)',
    ).run('Demo User', DEMO_EMAIL, hashPassword(DEMO_PASSWORD), 500000);

    const tx = db.prepare(
      'INSERT INTO transactions (user_id, type, amount, description, ref, created_at) VALUES (?, ?, ?, ?, ?, datetime(\'now\', ?))',
    );
    tx.run(uid, 'topup', 500000, 'Top up ChainlyPay via QRIS (simulasi)', 'TOPUP-SEED', '-3 days');
    tx.run(uid, 'ride', -24000, 'ChainlyRide — Stasiun Bekasi → Grand Galaxy Park', 'RIDE-SEED', '-2 days');
    tx.run(uid, 'food', -46000, 'ChainlyFood — Ayam Geprek Bara', 'FOOD-SEED', '-1 days');
    tx.run(uid, 'topup', 70000, 'Top up ChainlyPay via Bank (simulasi)', 'TOPUP-SEED-2', '-1 days');

    db.prepare(
      `INSERT INTO rides (user_id, vehicle, pickup, destination, distance_km, fare, discount,
        total, payment, status, driver_name, driver_plate, driver_rating, driver_vehicle,
        user_rating, created_at, updated_at)
       VALUES (?, 'motor', 'Stasiun Bekasi', 'Grand Galaxy Park', 4.2, 24000, 0, 24000,
        'wallet', 'selesai', 'Budi Santoso', 'B 4123 KXA', 4.9, 'Honda Vario 160', 5,
        datetime('now','-2 days'), datetime('now','-2 days'))`,
    ).run(uid);

    const resto = db.prepare("SELECT id FROM restaurants WHERE name = 'Ayam Geprek Bara'").get();
    db.prepare(
      `INSERT INTO orders (user_id, restaurant_id, items_json, subtotal, delivery_fee, discount,
        total, payment, address, status, created_at, updated_at)
       VALUES (?, ?, ?, 39000, 7000, 0, 46000, 'wallet', 'Galaxy, Bekasi', 'selesai',
        datetime('now','-1 days'), datetime('now','-1 days'))`,
    ).run(uid, resto.id, JSON.stringify([
      { name: 'Ayam Geprek Keju Leleh', price: 24000, qty: 1 },
      { name: 'Es Jeruk Peras', price: 10000, qty: 1 },
      { name: 'Nasi Putih', price: 6000, qty: 1 },
    ]));

    const notif = db.prepare(
      'INSERT INTO notifications (user_id, title, body, is_read) VALUES (?, ?, ?, ?)',
    );
    notif.run(uid, 'Selamat datang di Chainly! 🎉', 'Saldo demo Rp500.000 sudah siap. Semua pembayaran adalah simulasi.', 0);
    notif.run(uid, 'Promo HEMAT20 aktif', 'Diskon 20% untuk ChainlyRide & ChainlyCar. Coba sekarang!', 0);

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return true;
}

if (require.main === module) {
  const seeded = seedIfEmpty();
  console.log(seeded ? `Seeded. Demo account: ${DEMO_EMAIL} / ${DEMO_PASSWORD}` : 'Database already seeded, nothing to do.');
}

module.exports = { seedIfEmpty, DEMO_EMAIL, DEMO_PASSWORD };
