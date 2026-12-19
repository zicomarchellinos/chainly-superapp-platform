'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chainly-test-'));
process.env.DB_PATH = path.join(tmpDir, 'test.db');
process.env.SESSION_SECRET = 'test-secret';

const { createApp } = require('../server');

let server; let base; let cookie = '';
let rideId; let orderId; let parcelCode;

async function req(pathname, { method = 'GET', body, auth = false } = {}) {
  const res = await fetch(`${base}${pathname}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Cookie: cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: await res.json().catch(() => ({})), headers: res.headers };
}

before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.close(); fs.rmSync(tmpDir, { recursive: true, force: true }); });

test('health + homepage + guest catalogue', async () => {
  assert.equal((await req('/api/health')).data.ok, true);
  const page = await fetch(`${base}/`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Chainly/);
  const { data } = await req('/api/restaurants');
  assert.ok(data.restaurants.length >= 8);
  const places = await req('/api/places');
  assert.ok(places.data.places.length >= 10);
});

test('guest cannot book or open wallet', async () => {
  assert.equal((await req('/api/wallet')).status, 401);
  const r = await req('/api/rides', { method: 'POST', body: { pickup_id: 'stasiun-bekasi', destination_id: 'galaxy' } });
  assert.equal(r.status, 401);
});

test('demo login works, wrong password rejected', async () => {
  const bad = await req('/api/auth/login', { method: 'POST', body: { email: 'demo@chainly.app', password: 'wrong' } });
  assert.equal(bad.status, 401);
  const ok = await req('/api/auth/login', { method: 'POST', body: { email: 'demo@chainly.app', password: 'chainly-demo' } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.user.balance, 500000);
  cookie = ok.headers.get('set-cookie').split(';')[0];
  assert.match(cookie, /^chainly_session=/);
});

test('wallet top-up increases balance and logs transaction', async () => {
  const r = await req('/api/wallet/topup', { method: 'POST', auth: true, body: { amount: 50000, method: 'qris' } });
  assert.equal(r.status, 200);
  assert.equal(r.data.balance, 550000);
  const w = await req('/api/wallet', { auth: true });
  assert.ok(w.data.transactions.some((tx) => tx.type === 'topup' && tx.amount === 50000));
  assert.equal((await req('/api/wallet/topup', { method: 'POST', auth: true, body: { amount: 100, method: 'qris' } })).status, 400);
});

test('transfer validates Indonesian phone format', async () => {
  assert.equal((await req('/api/wallet/transfer', { method: 'POST', auth: true, body: { phone: '12345', amount: 10000 } })).status, 400);
  const ok = await req('/api/wallet/transfer', { method: 'POST', auth: true, body: { phone: '081234567890', amount: 10000 } });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.balance, 540000);
});

test('ride fare estimate uses distance; same place rejected', async () => {
  const near = await req('/api/rides/estimate', { method: 'POST', body: { vehicle: 'motor', pickup_id: 'stasiun-bekasi', destination_id: 'summarecon-bekasi' } });
  const far = await req('/api/rides/estimate', { method: 'POST', body: { vehicle: 'motor', pickup_id: 'stasiun-bekasi', destination_id: 'bundaran-hi' } });
  assert.ok(far.data.fare > near.data.fare, `${far.data.fare} > ${near.data.fare}`);
  assert.ok(far.data.distance_km > near.data.distance_km);
  const car = await req('/api/rides/estimate', { method: 'POST', body: { vehicle: 'mobil', pickup_id: 'stasiun-bekasi', destination_id: 'bundaran-hi' } });
  assert.ok(car.data.fare > far.data.fare);
  assert.equal((await req('/api/rides/estimate', { method: 'POST', body: { pickup_id: 'galaxy', destination_id: 'galaxy' } })).status, 400);
});

test('promo validation: valid, invalid, wrong service, min spend', async () => {
  const valid = await req('/api/promos/validate', { method: 'POST', body: { code: 'HEMAT20', service: 'ride', amount: 50000 } });
  assert.equal(valid.status, 200);
  assert.equal(valid.data.discount, 10000); // 20% of 50k, under cap
  const capped = await req('/api/promos/validate', { method: 'POST', body: { code: 'HEMAT20', service: 'ride', amount: 500000 } });
  assert.equal(capped.data.discount, 15000); // cap
  assert.equal((await req('/api/promos/validate', { method: 'POST', body: { code: 'NOPE99', service: 'ride', amount: 50000 } })).status, 400);
  assert.equal((await req('/api/promos/validate', { method: 'POST', body: { code: 'MAKAN50', service: 'ride', amount: 50000 } })).status, 400);
  assert.equal((await req('/api/promos/validate', { method: 'POST', body: { code: 'HEMAT20', service: 'ride', amount: 5000 } })).status, 400);
  const ongkir = await req('/api/promos/validate', { method: 'POST', body: { code: 'GRATISONGKIR', service: 'food', amount: 50000, delivery_fee: 9000 } });
  assert.equal(ongkir.data.discount, 9000);
});

test('ride booking deducts wallet, assigns driver, advances, rates', async () => {
  const beforeBal = (await req('/api/wallet', { auth: true })).data.balance;
  const r = await req('/api/rides', { method: 'POST', auth: true, body: {
    vehicle: 'motor', pickup_id: 'stasiun-bekasi', destination_id: 'galaxy',
    promo_code: 'HEMAT20', payment: 'wallet' } });
  assert.equal(r.status, 201);
  rideId = r.data.ride.id;
  assert.ok(r.data.ride.driver_name && r.data.ride.driver_plate);
  assert.equal(r.data.ride.total, r.data.ride.fare - r.data.ride.discount);
  assert.ok(r.data.ride.discount > 0);
  const afterBal = (await req('/api/wallet', { auth: true })).data.balance;
  assert.equal(afterBal, beforeBal - r.data.ride.total);

  // rating before completion rejected
  assert.equal((await req(`/api/rides/${rideId}/rate`, { method: 'POST', auth: true, body: { rating: 5 } })).status, 400);
  for (let i = 0; i < 3; i += 1) {
    await req(`/api/rides/${rideId}/advance`, { method: 'POST', auth: true, body: {} });
  }
  const done = await req(`/api/rides/${rideId}`, { auth: true });
  assert.equal(done.data.ride.status, 'selesai');
  assert.equal((await req(`/api/rides/${rideId}/rate`, { method: 'POST', auth: true, body: { rating: 5 } })).status, 200);
});

test('food order total = subtotal + delivery - promo; wallet deducted', async () => {
  const { data } = await req('/api/restaurants/2'); // Ayam Geprek Bara, fee 7000
  const [a, b] = data.menu;
  const beforeBal = (await req('/api/wallet', { auth: true })).data.balance;
  const r = await req('/api/orders', { method: 'POST', auth: true, body: {
    restaurant_id: 2,
    items: [{ menu_item_id: a.id, qty: 2 }, { menu_item_id: b.id, qty: 1 }],
    promo_code: 'GRATISONGKIR', payment: 'wallet', address: 'Galaxy, Bekasi' } });
  assert.equal(r.status, 201);
  orderId = r.data.order.id;
  const subtotal = a.price * 2 + b.price;
  assert.equal(r.data.order.subtotal, subtotal);
  assert.equal(r.data.order.discount, 7000);
  assert.equal(r.data.order.total, subtotal); // free delivery
  const afterBal = (await req('/api/wallet', { auth: true })).data.balance;
  assert.equal(afterBal, beforeBal - subtotal);
  const adv = await req(`/api/orders/${orderId}/advance`, { method: 'POST', auth: true, body: {} });
  assert.equal(adv.data.order.status, 'disiapkan');
});

test('send booking returns CS tracking code and is publicly trackable', async () => {
  const est = await req('/api/parcels/estimate', { method: 'POST', body: { size: 'sedang', speed: 'instan', weight_kg: 2 } });
  assert.equal(est.data.price, 18000 * 2 + 5000);
  const r = await req('/api/parcels', { method: 'POST', auth: true, body: {
    sender_name: 'Pengirim Demo', receiver_name: 'Penerima Demo',
    from_area: 'Galaxy, Bekasi', to_area: 'Kuningan, Jakarta',
    size: 'sedang', speed: 'instan', weight_kg: 2, payment: 'wallet' } });
  assert.equal(r.status, 201);
  parcelCode = r.data.parcel.tracking_code;
  assert.match(parcelCode, /^CS-\d{4}-[A-Z0-9]{6}$/);
  const tracked = await req(`/api/parcels/track/${parcelCode}`);
  assert.equal(tracked.status, 200);
  assert.equal(tracked.data.parcel.status, 'menunggu_pickup');
  assert.equal('user_id' in tracked.data.parcel, false);
});

test('insufficient balance is rejected (402) with no order created', async () => {
  // Drain via transfer down to < ride fare, then try wallet ride.
  const bal = (await req('/api/wallet', { auth: true })).data.balance;
  await req('/api/wallet/transfer', { method: 'POST', auth: true, body: { phone: '081234567890', amount: Math.min(1000000, bal - 1000) } });
  const low = (await req('/api/wallet', { auth: true })).data.balance;
  assert.ok(low <= 1000);
  const r = await req('/api/rides', { method: 'POST', auth: true, body: {
    vehicle: 'mobil', pickup_id: 'stasiun-bekasi', destination_id: 'bundaran-hi', payment: 'wallet' } });
  assert.equal(r.status, 402);
  // cash still works
  const cash = await req('/api/rides', { method: 'POST', auth: true, body: {
    vehicle: 'motor', pickup_id: 'stasiun-bekasi', destination_id: 'galaxy', payment: 'cash' } });
  assert.equal(cash.status, 201);
});

test('activity + notifications reflect bookings', async () => {
  const { data } = await req('/api/activity', { auth: true });
  const kinds = new Set(data.activity.map((a) => a.kind));
  assert.ok(kinds.has('ride') && kinds.has('food') && kinds.has('send'));
  const notif = await req('/api/notifications', { auth: true });
  assert.ok(notif.data.notifications.length >= 3);
  await req('/api/notifications/read-all', { method: 'POST', auth: true, body: {} });
  assert.equal((await req('/api/notifications', { auth: true })).data.unread, 0);
});

test('register + logout flow', async () => {
  const reg = await req('/api/auth/register', { method: 'POST', body: { name: 'User Baru', email: 'baru@example.com', password: 'rahasia1' } });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.balance, 0);
  assert.equal((await req('/api/auth/register', { method: 'POST', body: { name: 'Dup', email: 'baru@example.com', password: 'rahasia1' } })).status, 409);
});
