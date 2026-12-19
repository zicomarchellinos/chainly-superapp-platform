'use strict';

const path = require('node:path');
const crypto = require('node:crypto');
const express = require('express');

const { getDb, hashPassword, verifyPassword, generateTrackingCode } = require('./src/db');
const { seedIfEmpty } = require('./src/seed');
const { PLACES, DRIVERS, COURIERS } = require('./src/data');

const ROOT = __dirname;
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev-only-change-me';
const SESSION_COOKIE = 'chainly_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

// Status flows (simulation). Auto-advance thresholds in seconds since creation.
const RIDE_FLOW = ['mencari_driver', 'driver_menuju', 'dalam_perjalanan', 'selesai'];
const FOOD_FLOW = ['diterima', 'disiapkan', 'diantar', 'selesai'];
const SEND_FLOW = ['menunggu_pickup', 'diambil_kurir', 'dalam_pengiriman', 'terkirim'];
const AUTO_ADVANCE_S = [0, 12, 30, 55];

const FARES = {
  motor: { base: 8000, perKm: 2500, min: 10000 },
  mobil: { base: 15000, perKm: 4500, min: 20000 },
};
const SEND_RATES = { instan: 18000, sameday: 12000, reguler: 8000 }; // per kg base
const SEND_SIZE_FEE = { kecil: 0, sedang: 5000, besar: 12000 };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function signSession(userId) {
  const payload = Buffer.from(JSON.stringify({ u: userId, exp: Date.now() + SESSION_TTL_MS }))
    .toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function readSession(req) {
  const cookies = Object.fromEntries((req.headers.cookie || '').split(';').map((part) => {
    const i = part.indexOf('=');
    return i === -1 ? [part.trim(), ''] : [part.slice(0, i).trim(), part.slice(i + 1).trim()];
  }));
  const token = cookies[SESSION_COOKIE];
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig); const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return data.u && data.exp >= Date.now() ? data.u : null;
  } catch { return null; }
}

function cleanText(v, max = 120) { return String(v ?? '').trim().slice(0, max); }
function round100(n) { return Math.round(n / 100) * 100; }

function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2
    + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}

function estimateFare(vehicle, pickupId, destId) {
  const pickup = PLACES.find((p) => p.id === pickupId);
  const dest = PLACES.find((p) => p.id === destId);
  if (!pickup || !dest) return null;
  const distance = Math.max(0.5, haversineKm(pickup, dest) * 1.3); // road factor
  const f = FARES[vehicle];
  const fare = Math.max(f.min, round100(f.base + f.perKm * distance));
  return { pickup, dest, distance_km: Math.round(distance * 10) / 10, fare };
}

function sendPrice(size, weightKg, speed) {
  return round100(SEND_RATES[speed] * Math.max(1, Math.ceil(weightKg)) + SEND_SIZE_FEE[size]);
}

/** Validate a promo. Returns {discount} or {error}. flat_discount=-1 means free delivery. */
function applyPromo(db, code, service, amount, deliveryFee = 0) {
  if (!code) return { discount: 0, promo: null };
  const promo = db.prepare('SELECT * FROM promos WHERE code = ?').get(String(code).toUpperCase());
  if (!promo) return { error: 'Kode promo tidak ditemukan.' };
  if (promo.service !== service) return { error: 'Kode promo tidak berlaku untuk layanan ini.' };
  if (promo.expires_at < new Date().toISOString().slice(0, 10)) return { error: 'Kode promo sudah kedaluwarsa.' };
  if (amount < promo.min_spend) return { error: `Minimal belanja Rp${promo.min_spend.toLocaleString('id-ID')} untuk promo ini.` };
  let discount;
  if (promo.flat_discount === -1) discount = deliveryFee;
  else if (promo.flat_discount > 0) discount = Math.min(promo.flat_discount, amount);
  else discount = Math.min(round100((amount * promo.percent) / 100), promo.max_discount || amount);
  return { discount, promo };
}

function notify(db, userId, title, body) {
  db.prepare('INSERT INTO notifications (user_id, title, body) VALUES (?, ?, ?)').run(userId, title, body);
}

/** Deduct wallet inside caller transaction. Returns false if insufficient. */
function chargeWallet(db, userId, amount, type, description, ref) {
  const user = db.prepare('SELECT balance FROM users WHERE id = ?').get(userId);
  if (user.balance < amount) return false;
  db.prepare('UPDATE users SET balance = balance - ? WHERE id = ?').run(amount, userId);
  db.prepare('INSERT INTO transactions (user_id, type, amount, description, ref) VALUES (?, ?, ?, ?, ?)')
    .run(userId, type, -amount, description, ref);
  return true;
}

function creditWallet(db, userId, amount, type, description, ref) {
  db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(amount, userId);
  db.prepare('INSERT INTO transactions (user_id, type, amount, description, ref) VALUES (?, ?, ?, ?, ?)')
    .run(userId, type, amount, description, ref);
}

/** Advance status by elapsed time (simulation), persisting + notifying on change. */
function autoAdvance(db, table, flow, row, label) {
  const idx = flow.indexOf(row.status);
  if (idx < 0 || idx >= flow.length - 1) return row;
  const ageS = (Date.now() - new Date(`${row.created_at.replace(' ', 'T')}Z`).getTime()) / 1000;
  let target = idx;
  AUTO_ADVANCE_S.forEach((t, i) => { if (ageS >= t) target = Math.max(target, i); });
  if (target > idx) {
    db.prepare(`UPDATE ${table} SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .run(flow[target], row.id);
    notify(db, row.user_id, `${label} — status diperbarui`, `Status sekarang: ${flow[target].replaceAll('_', ' ')} (simulasi).`);
    row = { ...row, status: flow[target] };
  }
  return row;
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

function createApp() {
  const db = getDb();
  seedIfEmpty();
  const app = express();
  app.disable('x-powered-by');

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'");
    next();
  });
  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(path.join(ROOT, 'public')));

  // Rate limit booking-ish endpoints per IP.
  const hits = new Map();
  function rateLimit(req, res, next) {
    const max = Number(process.env.BOOKING_RATE_LIMIT || 60);
    const now = Date.now();
    const list = (hits.get(req.ip) || []).filter((t) => now - t < 60 * 60 * 1000);
    if (list.length >= max) return res.status(429).json({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' });
    list.push(now); hits.set(req.ip, list);
    return next();
  }

  function currentUser(req) {
    const id = readSession(req);
    return id ? db.prepare('SELECT id, name, email, balance FROM users WHERE id = ?').get(id) : null;
  }
  function requireAuth(req, res, next) {
    req.user = currentUser(req);
    if (!req.user) return res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return next();
  }
  const setCookie = (res, userId) => res.setHeader('Set-Cookie',
    `${SESSION_COOKIE}=${signSession(userId)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_TTL_MS / 1000}`);

  // --- Meta / catalogue (guest-friendly) ---
  app.get('/api/health', (req, res) => res.json({ ok: true, app: 'chainly-superapp' }));
  app.get('/api/places', (req, res) => res.json({ places: PLACES }));
  app.get('/api/promos', (req, res) => res.json({
    promos: db.prepare('SELECT code, service, percent, max_discount, min_spend, description_id, description_en, expires_at FROM promos ORDER BY service, code').all(),
  }));
  app.get('/api/restaurants', (req, res) => {
    const q = cleanText(req.query.q, 60).toLowerCase();
    const category = cleanText(req.query.category, 40);
    let rows = db.prepare('SELECT * FROM restaurants ORDER BY rating DESC').all();
    if (category && category !== 'Semua') rows = rows.filter((r) => r.category === category);
    if (q) rows = rows.filter((r) => `${r.name} ${r.category} ${r.area}`.toLowerCase().includes(q));
    const categories = ['Semua', ...new Set(db.prepare('SELECT category FROM restaurants').all().map((r) => r.category))];
    res.json({ restaurants: rows, categories });
  });
  app.get('/api/restaurants/:id', (req, res) => {
    const r = db.prepare('SELECT * FROM restaurants WHERE id = ?').get(Number(req.params.id));
    if (!r) return res.status(404).json({ error: 'Restoran tidak ditemukan.' });
    const menu = db.prepare('SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY id').all(r.id);
    return res.json({ restaurant: r, menu });
  });

  // --- Auth ---
  app.post('/api/auth/register', rateLimit, (req, res) => {
    const name = cleanText(req.body.name, 60);
    const email = cleanText(req.body.email, 120).toLowerCase();
    const password = String(req.body.password || '');
    if (name.length < 2) return res.status(400).json({ error: 'Nama minimal 2 karakter.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Format email tidak valid.' });
    if (password.length < 6) return res.status(400).json({ error: 'Kata sandi minimal 6 karakter.' });
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
    }
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO users (name, email, password_hash, balance) VALUES (?, ?, ?, 0)',
    ).run(name, email, hashPassword(password));
    notify(db, lastInsertRowid, 'Selamat datang di Chainly! 🎉', 'Top up ChainlyPay untuk mulai memesan (simulasi).');
    setCookie(res, lastInsertRowid);
    return res.status(201).json({ user: currentUser({ headers: { cookie: `${SESSION_COOKIE}=${signSession(lastInsertRowid)}` } }) });
  });

  app.post('/api/auth/login', rateLimit, (req, res) => {
    const email = cleanText(req.body.email, 120).toLowerCase();
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user || !verifyPassword(String(req.body.password || ''), user.password_hash)) {
      return res.status(401).json({ error: 'Email atau kata sandi salah.' });
    }
    setCookie(res, user.id);
    return res.json({ user: { id: user.id, name: user.name, email: user.email, balance: user.balance } });
  });

  app.post('/api/auth/logout', (req, res) => {
    res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
    res.json({ ok: true });
  });
  app.get('/api/auth/me', (req, res) => res.json({ user: currentUser(req) }));

  // --- Promo validation (guest can preview) ---
  app.post('/api/promos/validate', (req, res) => {
    const service = cleanText(req.body.service, 20);
    const amount = Number(req.body.amount) || 0;
    const deliveryFee = Number(req.body.delivery_fee) || 0;
    const result = applyPromo(db, cleanText(req.body.code, 30), service, amount, deliveryFee);
    if (result.error) return res.status(400).json({ error: result.error });
    return res.json({ code: result.promo.code, discount: result.discount });
  });

  // --- Ride / Car ---
  app.post('/api/rides/estimate', (req, res) => {
    const vehicle = req.body.vehicle === 'mobil' ? 'mobil' : 'motor';
    const est = estimateFare(vehicle, req.body.pickup_id, req.body.destination_id);
    if (!est) return res.status(400).json({ error: 'Titik jemput/tujuan tidak valid.' });
    if (est.pickup.id === est.dest.id) return res.status(400).json({ error: 'Titik jemput dan tujuan tidak boleh sama.' });
    const promo = applyPromo(db, cleanText(req.body.promo_code, 30), 'ride', est.fare);
    if (promo.error) return res.status(400).json({ error: promo.error });
    return res.json({
      vehicle, pickup: est.pickup.name, destination: est.dest.name,
      distance_km: est.distance_km, fare: est.fare,
      discount: promo.discount, total: est.fare - promo.discount,
      eta_min: Math.max(3, Math.round(est.distance_km * (vehicle === 'motor' ? 2.5 : 3.5))),
    });
  });

  app.post('/api/rides', requireAuth, rateLimit, (req, res) => {
    const vehicle = req.body.vehicle === 'mobil' ? 'mobil' : 'motor';
    const payment = req.body.payment === 'cash' ? 'cash' : 'wallet';
    const est = estimateFare(vehicle, req.body.pickup_id, req.body.destination_id);
    if (!est || est.pickup.id === est.dest.id) return res.status(400).json({ error: 'Titik jemput/tujuan tidak valid.' });
    const promo = applyPromo(db, cleanText(req.body.promo_code, 30), 'ride', est.fare);
    if (promo.error) return res.status(400).json({ error: promo.error });
    const total = est.fare - promo.discount;
    const driver = DRIVERS[vehicle][crypto.randomInt(DRIVERS[vehicle].length)];

    db.exec('BEGIN');
    try {
      const { lastInsertRowid } = db.prepare(
        `INSERT INTO rides (user_id, vehicle, pickup, destination, distance_km, fare, discount,
          total, promo_code, payment, driver_name, driver_plate, driver_rating, driver_vehicle)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(req.user.id, vehicle, est.pickup.name, est.dest.name, est.distance_km, est.fare,
        promo.discount, total, promo.promo?.code || null, payment,
        driver.name, driver.plate, driver.rating, driver.vehicle);
      if (payment === 'wallet'
        && !chargeWallet(db, req.user.id, total, 'ride',
          `${vehicle === 'motor' ? 'ChainlyRide' : 'ChainlyCar'} — ${est.pickup.name} → ${est.dest.name}`, `RIDE-${lastInsertRowid}`)) {
        db.exec('ROLLBACK');
        return res.status(402).json({ error: 'Saldo ChainlyPay tidak cukup. Top up dulu atau bayar tunai.' });
      }
      notify(db, req.user.id, 'Driver ditemukan! 🚗',
        `${driver.name} (${driver.vehicle}, ${driver.plate}) menuju titik jemput. Simulasi.`);
      db.exec('COMMIT');
      const ride = db.prepare('SELECT * FROM rides WHERE id = ?').get(lastInsertRowid);
      return res.status(201).json({ ride });
    } catch (err) { db.exec('ROLLBACK'); throw err; }
  });

  app.get('/api/rides/:id', requireAuth, (req, res) => {
    let ride = db.prepare('SELECT * FROM rides WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!ride) return res.status(404).json({ error: 'Perjalanan tidak ditemukan.' });
    ride = autoAdvance(db, 'rides', RIDE_FLOW, ride, 'ChainlyRide');
    return res.json({ ride, flow: RIDE_FLOW });
  });

  app.post('/api/rides/:id/advance', requireAuth, (req, res) => {
    const ride = db.prepare('SELECT * FROM rides WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!ride) return res.status(404).json({ error: 'Perjalanan tidak ditemukan.' });
    const idx = RIDE_FLOW.indexOf(ride.status);
    if (idx < RIDE_FLOW.length - 1) {
      db.prepare("UPDATE rides SET status = ?, updated_at = datetime('now') WHERE id = ?")
        .run(RIDE_FLOW[idx + 1], ride.id);
      notify(db, req.user.id, 'ChainlyRide — status diperbarui', `Status: ${RIDE_FLOW[idx + 1].replaceAll('_', ' ')} (simulasi).`);
    }
    return res.json({ ride: db.prepare('SELECT * FROM rides WHERE id = ?').get(ride.id), flow: RIDE_FLOW });
  });

  app.post('/api/rides/:id/rate', requireAuth, (req, res) => {
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating harus 1–5.' });
    }
    const ride = db.prepare('SELECT * FROM rides WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!ride) return res.status(404).json({ error: 'Perjalanan tidak ditemukan.' });
    if (ride.status !== 'selesai') return res.status(400).json({ error: 'Rating hanya setelah perjalanan selesai.' });
    db.prepare('UPDATE rides SET user_rating = ? WHERE id = ?').run(rating, ride.id);
    return res.json({ ok: true, rating });
  });

  // --- Food ---
  app.post('/api/orders', requireAuth, rateLimit, (req, res) => {
    const restaurant = db.prepare('SELECT * FROM restaurants WHERE id = ?')
      .get(Number(req.body.restaurant_id));
    if (!restaurant) return res.status(400).json({ error: 'Restoran tidak valid.' });
    const rawItems = Array.isArray(req.body.items) ? req.body.items.slice(0, 30) : [];
    if (!rawItems.length) return res.status(400).json({ error: 'Keranjang kosong.' });
    const items = [];
    let subtotal = 0;
    for (const raw of rawItems) {
      const qty = Math.min(20, Math.max(1, Number(raw.qty) || 1));
      const item = db.prepare('SELECT * FROM menu_items WHERE id = ? AND restaurant_id = ?')
        .get(Number(raw.menu_item_id), restaurant.id);
      if (!item) return res.status(400).json({ error: 'Item menu tidak valid.' });
      items.push({ menu_item_id: item.id, name: item.name, price: item.price, qty });
      subtotal += item.price * qty;
    }
    const payment = req.body.payment === 'cash' ? 'cash' : 'wallet';
    const address = cleanText(req.body.address, 160) || 'Alamat tersimpan';
    const promo = applyPromo(db, cleanText(req.body.promo_code, 30), 'food', subtotal, restaurant.delivery_fee);
    if (promo.error) return res.status(400).json({ error: promo.error });
    const total = subtotal + restaurant.delivery_fee - promo.discount;

    db.exec('BEGIN');
    try {
      const { lastInsertRowid } = db.prepare(
        `INSERT INTO orders (user_id, restaurant_id, items_json, subtotal, delivery_fee,
          discount, total, promo_code, payment, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(req.user.id, restaurant.id, JSON.stringify(items), subtotal, restaurant.delivery_fee,
        promo.discount, total, promo.promo?.code || null, payment, address);
      if (payment === 'wallet'
        && !chargeWallet(db, req.user.id, total, 'food', `ChainlyFood — ${restaurant.name}`, `FOOD-${lastInsertRowid}`)) {
        db.exec('ROLLBACK');
        return res.status(402).json({ error: 'Saldo ChainlyPay tidak cukup. Top up dulu atau bayar tunai.' });
      }
      notify(db, req.user.id, 'Pesanan diterima! 🍔', `${restaurant.name} sedang menyiapkan pesananmu (simulasi).`);
      db.exec('COMMIT');
      return res.status(201).json({ order: orderView(db, lastInsertRowid) });
    } catch (err) { db.exec('ROLLBACK'); throw err; }
  });

  function orderView(database, id) {
    const o = database.prepare(
      `SELECT o.*, r.name AS restaurant_name, r.emoji AS restaurant_emoji, r.eta_min
       FROM orders o JOIN restaurants r ON r.id = o.restaurant_id WHERE o.id = ?`,
    ).get(id);
    return o ? { ...o, items: JSON.parse(o.items_json) } : null;
  }

  app.get('/api/orders/:id', requireAuth, (req, res) => {
    let order = orderView(db, Number(req.params.id));
    if (!order || order.user_id !== req.user.id) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    order = { ...order, ...autoAdvance(db, 'orders', FOOD_FLOW, order, 'ChainlyFood') };
    return res.json({ order, flow: FOOD_FLOW });
  });
  app.post('/api/orders/:id/advance', requireAuth, (req, res) => {
    const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!order) return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    const idx = FOOD_FLOW.indexOf(order.status);
    if (idx < FOOD_FLOW.length - 1) {
      db.prepare("UPDATE orders SET status = ?, updated_at = datetime('now') WHERE id = ?")
        .run(FOOD_FLOW[idx + 1], order.id);
      notify(db, req.user.id, 'ChainlyFood — status diperbarui', `Status: ${FOOD_FLOW[idx + 1]} (simulasi).`);
    }
    return res.json({ order: orderView(db, order.id), flow: FOOD_FLOW });
  });

  // --- Send (parcel) ---
  app.post('/api/parcels/estimate', (req, res) => {
    const size = SEND_SIZE_FEE[req.body.size] !== undefined ? req.body.size : null;
    const speed = SEND_RATES[req.body.speed] !== undefined ? req.body.speed : null;
    const weight = Number(req.body.weight_kg);
    if (!size || !speed || !(weight > 0) || weight > 30) {
      return res.status(400).json({ error: 'Ukuran, kecepatan, atau berat (0–30 kg) tidak valid.' });
    }
    const price = sendPrice(size, weight, speed);
    const promo = applyPromo(db, cleanText(req.body.promo_code, 30), 'send', price);
    if (promo.error) return res.status(400).json({ error: promo.error });
    return res.json({ price, discount: promo.discount, total: price - promo.discount });
  });

  app.post('/api/parcels', requireAuth, rateLimit, (req, res) => {
    const sender = cleanText(req.body.sender_name, 60);
    const receiver = cleanText(req.body.receiver_name, 60);
    const fromArea = cleanText(req.body.from_area, 80);
    const toArea = cleanText(req.body.to_area, 80);
    const size = SEND_SIZE_FEE[req.body.size] !== undefined ? req.body.size : null;
    const speed = SEND_RATES[req.body.speed] !== undefined ? req.body.speed : null;
    const weight = Number(req.body.weight_kg);
    const payment = req.body.payment === 'cash' ? 'cash' : 'wallet';
    if (sender.length < 2 || receiver.length < 2 || !fromArea || !toArea) {
      return res.status(400).json({ error: 'Nama pengirim/penerima dan area wajib diisi.' });
    }
    if (!size || !speed || !(weight > 0) || weight > 30) {
      return res.status(400).json({ error: 'Ukuran, kecepatan, atau berat (0–30 kg) tidak valid.' });
    }
    const price = sendPrice(size, weight, speed);
    const promo = applyPromo(db, cleanText(req.body.promo_code, 30), 'send', price);
    if (promo.error) return res.status(400).json({ error: promo.error });
    const total = price - promo.discount;
    const code = generateTrackingCode(db);
    const courier = COURIERS[crypto.randomInt(COURIERS.length)];

    db.exec('BEGIN');
    try {
      const { lastInsertRowid } = db.prepare(
        `INSERT INTO parcels (user_id, tracking_code, sender_name, receiver_name, from_area,
          to_area, size, weight_kg, speed, price, discount, total, promo_code, payment, courier)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(req.user.id, code, sender, receiver, fromArea, toArea, size, weight, speed,
        price, promo.discount, total, promo.promo?.code || null, payment, courier);
      if (payment === 'wallet'
        && !chargeWallet(db, req.user.id, total, 'send', `ChainlySend — ${code} (${fromArea} → ${toArea})`, code)) {
        db.exec('ROLLBACK');
        return res.status(402).json({ error: 'Saldo ChainlyPay tidak cukup. Top up dulu atau bayar tunai.' });
      }
      notify(db, req.user.id, 'Paket terdaftar! 📦', `Kode lacak ${code}. Kurir akan menjemput (simulasi).`);
      db.exec('COMMIT');
      return res.status(201).json({ parcel: db.prepare('SELECT * FROM parcels WHERE id = ?').get(lastInsertRowid) });
    } catch (err) { db.exec('ROLLBACK'); throw err; }
  });

  app.get('/api/parcels/track/:code', (req, res) => {
    let parcel = db.prepare('SELECT * FROM parcels WHERE tracking_code = ?')
      .get(cleanText(req.params.code, 30).toUpperCase());
    if (!parcel) return res.status(404).json({ error: 'Kode lacak tidak ditemukan.' });
    parcel = autoAdvance(db, 'parcels', SEND_FLOW, parcel, 'ChainlySend');
    const { user_id, ...pub } = parcel;
    return res.json({ parcel: pub, flow: SEND_FLOW });
  });
  app.post('/api/parcels/:id/advance', requireAuth, (req, res) => {
    const parcel = db.prepare('SELECT * FROM parcels WHERE id = ? AND user_id = ?')
      .get(Number(req.params.id), req.user.id);
    if (!parcel) return res.status(404).json({ error: 'Paket tidak ditemukan.' });
    const idx = SEND_FLOW.indexOf(parcel.status);
    if (idx < SEND_FLOW.length - 1) {
      db.prepare("UPDATE parcels SET status = ?, updated_at = datetime('now') WHERE id = ?")
        .run(SEND_FLOW[idx + 1], parcel.id);
      notify(db, req.user.id, 'ChainlySend — status diperbarui', `${parcel.tracking_code}: ${SEND_FLOW[idx + 1].replaceAll('_', ' ')} (simulasi).`);
    }
    return res.json({ parcel: db.prepare('SELECT * FROM parcels WHERE id = ?').get(parcel.id), flow: SEND_FLOW });
  });

  // --- Wallet ---
  app.get('/api/wallet', requireAuth, (req, res) => {
    const transactions = db.prepare(
      'SELECT * FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50',
    ).all(req.user.id);
    res.json({ balance: req.user.balance, transactions });
  });

  app.post('/api/wallet/topup', requireAuth, rateLimit, (req, res) => {
    const amount = Number(req.body.amount);
    const method = ['bank', 'ewallet', 'qris'].includes(req.body.method) ? req.body.method : null;
    if (!method) return res.status(400).json({ error: 'Metode top up tidak valid.' });
    if (!Number.isInteger(amount) || amount < 10000 || amount > 2000000) {
      return res.status(400).json({ error: 'Nominal top up Rp10.000–Rp2.000.000.' });
    }
    const labels = { bank: 'Bank', ewallet: 'E-Wallet', qris: 'QRIS' };
    db.exec('BEGIN');
    try {
      creditWallet(db, req.user.id, amount, 'topup',
        `Top up ChainlyPay via ${labels[method]} (simulasi)`, `TOPUP-${Date.now()}`);
      notify(db, req.user.id, 'Top up berhasil 💳', `Rp${amount.toLocaleString('id-ID')} masuk ke ChainlyPay (simulasi).`);
      db.exec('COMMIT');
    } catch (err) { db.exec('ROLLBACK'); throw err; }
    return res.json({ balance: db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id).balance });
  });

  app.post('/api/wallet/transfer', requireAuth, rateLimit, (req, res) => {
    const phone = cleanText(req.body.phone, 20).replace(/[\s-]/g, '');
    const amount = Number(req.body.amount);
    if (!/^(\+62|62|0)8\d{8,12}$/.test(phone)) {
      return res.status(400).json({ error: 'Format nomor HP Indonesia tidak valid (contoh: 081234567890).' });
    }
    if (!Number.isInteger(amount) || amount < 1000 || amount > 1000000) {
      return res.status(400).json({ error: 'Nominal transfer Rp1.000–Rp1.000.000.' });
    }
    db.exec('BEGIN');
    try {
      if (!chargeWallet(db, req.user.id, amount, 'transfer',
        `Transfer ChainlyPay ke ${phone} (simulasi)`, `TRF-${Date.now()}`)) {
        db.exec('ROLLBACK');
        return res.status(402).json({ error: 'Saldo ChainlyPay tidak cukup.' });
      }
      notify(db, req.user.id, 'Transfer terkirim 💸', `Rp${amount.toLocaleString('id-ID')} ke ${phone} (simulasi).`);
      db.exec('COMMIT');
    } catch (err) { db.exec('ROLLBACK'); throw err; }
    return res.json({ balance: db.prepare('SELECT balance FROM users WHERE id = ?').get(req.user.id).balance });
  });

  // --- Activity & notifications ---
  app.get('/api/activity', requireAuth, (req, res) => {
    const rides = db.prepare('SELECT * FROM rides WHERE user_id = ? ORDER BY id DESC LIMIT 30').all(req.user.id)
      .map((r) => ({ kind: 'ride', ...autoAdvance(db, 'rides', RIDE_FLOW, r, 'ChainlyRide') }));
    const orders = db.prepare(
      `SELECT o.*, r.name AS restaurant_name, r.emoji AS restaurant_emoji
       FROM orders o JOIN restaurants r ON r.id = o.restaurant_id
       WHERE o.user_id = ? ORDER BY o.id DESC LIMIT 30`,
    ).all(req.user.id).map((o) => ({ kind: 'food', ...autoAdvance(db, 'orders', FOOD_FLOW, o, 'ChainlyFood'), items: JSON.parse(o.items_json) }));
    const parcels = db.prepare('SELECT * FROM parcels WHERE user_id = ? ORDER BY id DESC LIMIT 30').all(req.user.id)
      .map((p) => ({ kind: 'send', ...autoAdvance(db, 'parcels', SEND_FLOW, p, 'ChainlySend') }));
    const activity = [...rides, ...orders, ...parcels]
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    res.json({ activity });
  });

  app.get('/api/notifications', requireAuth, (req, res) => {
    const notifications = db.prepare(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50',
    ).all(req.user.id);
    res.json({ notifications, unread: notifications.filter((n) => !n.is_read).length });
  });
  app.post('/api/notifications/read-all', requireAuth, (req, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user.id);
    res.json({ ok: true });
  });

  app.use('/api', (req, res) => res.status(404).json({ error: 'Endpoint tidak ditemukan.' }));
  app.get('*', (req, res) => res.sendFile(path.join(ROOT, 'public', 'index.html')));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Terjadi kesalahan di server.' });
  });

  return app;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, () => console.log(`Chainly SuperApp listening on http://localhost:${port}`));
}

module.exports = { createApp, estimateFare, sendPrice, RIDE_FLOW, FOOD_FLOW, SEND_FLOW };
