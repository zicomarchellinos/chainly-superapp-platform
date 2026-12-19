'use strict';
/* Chainly SuperApp — vanilla SPA. All payments/drivers are SIMULATIONS. */

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idr = (n) => 'Rp' + Number(n || 0).toLocaleString('id-ID');

const T = {
  id: {
    home: 'Beranda', activity: 'Aktivitas', wallet: 'Dompet', account: 'Akun',
    login: 'Masuk', logout: 'Keluar', register: 'Daftar', guest: 'Tamu',
    hello: 'Halo', whereTo: 'Mau ke mana hari ini?', balance: 'Saldo ChainlyPay',
    topup: 'Top Up', transfer: 'Transfer', simulation: 'Simulasi — bukan uang sungguhan',
    ride: 'ChainlyRide', car: 'ChainlyCar', food: 'ChainlyFood', send: 'ChainlySend',
    pay: 'ChainlyPay', promo: 'Promo', motor: 'Motor', mobil: 'Mobil',
    promosForYou: 'Promo untukmu', popularResto: 'Restoran populer', seeAll: 'Lihat semua',
    pickup: 'Titik jemput', destination: 'Tujuan', estimate: 'Estimasi tarif',
    distance: 'Jarak', eta: 'Estimasi waktu', fare: 'Tarif', discount: 'Diskon',
    total: 'Total', promoCode: 'Kode promo (opsional)', apply: 'Pakai',
    payment: 'Pembayaran', payWallet: 'ChainlyPay', payCash: 'Tunai',
    bookNow: 'Pesan sekarang', loginToBook: 'Masuk untuk memesan',
    searchingDriver: 'Mencari driver', driverComing: 'Driver menuju titik jemput',
    onTrip: 'Dalam perjalanan', done: 'Selesai', yourDriver: 'Driver kamu',
    rateTrip: 'Beri rating perjalanan', thanksRating: 'Terima kasih atas ratingnya!',
    advanceSim: '⏩ Simulasi: lanjutkan status', tripDetail: 'Detail perjalanan',
    searchResto: 'Cari restoran atau makanan…', deliveryFee: 'Ongkir',
    subtotal: 'Subtotal', checkout: 'Checkout', cart: 'Keranjang', emptyCart: 'Keranjang kosong',
    addToCart: 'Tambah', orderNow: 'Pesan makanan', deliveryAddress: 'Alamat pengantaran',
    orderReceived: 'Pesanan diterima', preparing: 'Disiapkan restoran',
    delivering: 'Diantar kurir', orderDetail: 'Detail pesanan', minutes: 'mnt',
    sender: 'Nama pengirim', receiver: 'Nama penerima', fromArea: 'Area asal', toArea: 'Area tujuan',
    size: 'Ukuran paket', small: 'Kecil', medium: 'Sedang', large: 'Besar',
    weight: 'Berat (kg)', speed: 'Kecepatan', instant: 'Instan', sameday: 'Same Day', regular: 'Reguler',
    sendPrice: 'Ongkos kirim', bookSend: 'Kirim paket', trackingCode: 'Kode lacak',
    trackPlaceholder: 'Lacak paket: CS-2026-XXXXXX', track: 'Lacak',
    waitPickup: 'Menunggu pickup', pickedUp: 'Diambil kurir', shipping: 'Dalam pengiriman', delivered: 'Terkirim',
    parcelDetail: 'Detail paket', courier: 'Kurir',
    topupTitle: 'Top up ChainlyPay', method: 'Metode', bank: 'Bank', ewallet: 'E-Wallet', qris: 'QRIS',
    amount: 'Nominal', confirmTopup: 'Top up sekarang (simulasi)',
    transferTitle: 'Transfer ke nomor HP', phone: 'Nomor HP tujuan', sendMoney: 'Kirim (simulasi)',
    history: 'Riwayat transaksi', noTx: 'Belum ada transaksi',
    activityTitle: 'Aktivitas kamu', noActivity: 'Belum ada aktivitas. Yuk pesan sesuatu!',
    notifications: 'Notifikasi', noNotif: 'Tidak ada notifikasi', markRead: 'Tandai dibaca',
    email: 'Email', password: 'Kata sandi', name: 'Nama lengkap',
    demoHint: 'Akun demo: demo@chainly.app / chainly-demo',
    noAccount: 'Belum punya akun?', haveAccount: 'Sudah punya akun?',
    loginTitle: 'Masuk ke Chainly', registerTitle: 'Buat akun Chainly',
    accountTitle: 'Akun saya', memberSince: 'Pengguna Chainly',
    footer: 'Chainly SuperApp — proyek portofolio. Semua pembayaran, driver, dan kurir adalah simulasi.',
    loginFirst: 'Silakan masuk terlebih dahulu ya.', promoApplied: 'Promo dipakai!',
    topupOk: 'Top up berhasil (simulasi)!', transferOk: 'Transfer terkirim (simulasi)!',
    booked: 'Pesanan dibuat!', orderPlaced: 'Pesanan makanan dibuat!', parcelBooked: 'Paket terdaftar!',
    free: 'GRATIS', items: 'item', all: 'Semua', back: '← Kembali',
    status: 'Status', cashNote: 'Bayar tunai ke driver/kurir (simulasi)',
    walletNote: 'Dipotong dari saldo ChainlyPay (simulasi)',
    txRide: 'Perjalanan', txFood: 'Makanan', txSend: 'Paket', txTopup: 'Top Up', txTransfer: 'Transfer',
  },
  en: {
    home: 'Home', activity: 'Activity', wallet: 'Wallet', account: 'Account',
    login: 'Log in', logout: 'Log out', register: 'Sign up', guest: 'Guest',
    hello: 'Hi', whereTo: 'Where to today?', balance: 'ChainlyPay balance',
    topup: 'Top Up', transfer: 'Transfer', simulation: 'Simulation — not real money',
    ride: 'ChainlyRide', car: 'ChainlyCar', food: 'ChainlyFood', send: 'ChainlySend',
    pay: 'ChainlyPay', promo: 'Promo', motor: 'Motorbike', mobil: 'Car',
    promosForYou: 'Promos for you', popularResto: 'Popular restaurants', seeAll: 'See all',
    pickup: 'Pickup point', destination: 'Destination', estimate: 'Fare estimate',
    distance: 'Distance', eta: 'Estimated time', fare: 'Fare', discount: 'Discount',
    total: 'Total', promoCode: 'Promo code (optional)', apply: 'Apply',
    payment: 'Payment', payWallet: 'ChainlyPay', payCash: 'Cash',
    bookNow: 'Book now', loginToBook: 'Log in to book',
    searchingDriver: 'Finding driver', driverComing: 'Driver heading to pickup',
    onTrip: 'On trip', done: 'Completed', yourDriver: 'Your driver',
    rateTrip: 'Rate your trip', thanksRating: 'Thanks for rating!',
    advanceSim: '⏩ Simulation: advance status', tripDetail: 'Trip details',
    searchResto: 'Search restaurants or food…', deliveryFee: 'Delivery fee',
    subtotal: 'Subtotal', checkout: 'Checkout', cart: 'Cart', emptyCart: 'Cart is empty',
    addToCart: 'Add', orderNow: 'Order food', deliveryAddress: 'Delivery address',
    orderReceived: 'Order received', preparing: 'Preparing at restaurant',
    delivering: 'Out for delivery', orderDetail: 'Order details', minutes: 'min',
    sender: 'Sender name', receiver: 'Receiver name', fromArea: 'From area', toArea: 'To area',
    size: 'Parcel size', small: 'Small', medium: 'Medium', large: 'Large',
    weight: 'Weight (kg)', speed: 'Speed', instant: 'Instant', sameday: 'Same Day', regular: 'Regular',
    sendPrice: 'Shipping cost', bookSend: 'Send parcel', trackingCode: 'Tracking code',
    trackPlaceholder: 'Track parcel: CS-2026-XXXXXX', track: 'Track',
    waitPickup: 'Waiting for pickup', pickedUp: 'Picked up by courier', shipping: 'In transit', delivered: 'Delivered',
    parcelDetail: 'Parcel details', courier: 'Courier',
    topupTitle: 'Top up ChainlyPay', method: 'Method', bank: 'Bank', ewallet: 'E-Wallet', qris: 'QRIS',
    amount: 'Amount', confirmTopup: 'Top up now (simulation)',
    transferTitle: 'Transfer to phone number', phone: 'Destination phone', sendMoney: 'Send (simulation)',
    history: 'Transaction history', noTx: 'No transactions yet',
    activityTitle: 'Your activity', noActivity: 'No activity yet. Order something!',
    notifications: 'Notifications', noNotif: 'No notifications', markRead: 'Mark all read',
    email: 'Email', password: 'Password', name: 'Full name',
    demoHint: 'Demo account: demo@chainly.app / chainly-demo',
    noAccount: 'No account yet?', haveAccount: 'Already have an account?',
    loginTitle: 'Log in to Chainly', registerTitle: 'Create a Chainly account',
    accountTitle: 'My account', memberSince: 'Chainly user',
    footer: 'Chainly SuperApp — portfolio project. All payments, drivers and couriers are simulated.',
    loginFirst: 'Please log in first.', promoApplied: 'Promo applied!',
    topupOk: 'Top-up successful (simulation)!', transferOk: 'Transfer sent (simulation)!',
    booked: 'Booking created!', orderPlaced: 'Food order placed!', parcelBooked: 'Parcel registered!',
    free: 'FREE', items: 'items', all: 'All', back: '← Back',
    status: 'Status', cashNote: 'Pay cash to driver/courier (simulation)',
    walletNote: 'Deducted from ChainlyPay balance (simulation)',
    txRide: 'Ride', txFood: 'Food', txSend: 'Parcel', txTopup: 'Top Up', txTransfer: 'Transfer',
  },
};

const state = {
  lang: localStorage.getItem('chainly-lang') || 'id',
  user: null, view: 'home', places: [], promos: [], restaurants: [], categories: [],
  cart: {}, cartResto: null, pollTimer: null,
};
const t = (k) => T[state.lang][k] || k;

async function api(path, opts = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
function toast(msg) {
  const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 3200);
}
function stopPoll() { if (state.pollTimer) { clearInterval(state.pollTimer); state.pollTimer = null; } }

// ---------------------------------------------------------------------------
// Chrome (nav / tabbar)
// ---------------------------------------------------------------------------
const TABS = [
  ['home', '🏠'], ['activity', '🧾'], ['wallet', '👛'], ['account', '👤'],
];
function renderChrome() {
  document.documentElement.lang = state.lang;
  $('#lang-id').classList.toggle('active', state.lang === 'id');
  $('#lang-en').classList.toggle('active', state.lang === 'en');
  $('#footer-text').textContent = t('footer');
  $('#auth-btn').textContent = state.user ? state.user.name.split(' ')[0] : t('login');
  const activeTab = ['home', 'activity', 'wallet', 'account'].includes(state.view) ? state.view
    : state.view === 'ride' || state.view === 'food' || state.view === 'send' ? 'home' : state.view;
  $('#topnav').innerHTML = TABS.map(([v]) =>
    `<button data-nav="${v}" class="${activeTab === v ? 'active' : ''}">${t(v)}</button>`).join('');
  $('#tabbar').innerHTML = TABS.map(([v, ico]) =>
    `<button data-nav="${v}" class="${activeTab === v ? 'active' : ''}"><span class="ico">${ico}</span>${t(v)}</button>`).join('');
}
async function refreshBadge() {
  if (!state.user) { $('#bell-badge').classList.add('hidden'); return; }
  try {
    const { unread } = await api('/api/notifications');
    const b = $('#bell-badge');
    b.textContent = unread; b.classList.toggle('hidden', !unread);
  } catch { /* ignore */ }
}
async function refreshMe() {
  const { user } = await api('/api/auth/me');
  state.user = user; renderChrome(); refreshBadge();
}

function go(view, param) {
  stopPoll();
  state.view = view; state.param = param;
  renderChrome();
  window.scrollTo({ top: 0 });
  ({ home: viewHome, ride: viewRide, food: viewFood, resto: viewResto, send: viewSend,
     wallet: viewWallet, activity: viewActivity, account: viewAccount, login: viewLogin,
     notifications: viewNotifications, trip: viewTrip, order: viewOrder, parcel: viewParcel,
     promos: viewPromos }[view] || viewHome)();
}
function needLogin() { toast(t('loginFirst')); go('login'); }

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------
async function viewHome() {
  const name = state.user ? state.user.name.split(' ')[0] : t('guest');
  $('#app').innerHTML = `
    <section class="hero">
      <p class="muted">${t('hello')}, ${esc(name)} 👋</p>
      <h1>${t('whereTo')}</h1>
      <div class="wallet-strip">
        <span style="font-size:1.6rem">👛</span>
        <div class="grow"><div class="small" style="color:#b9c8e6">${t('balance')}</div>
          <div class="balance">${state.user ? idr(state.user.balance) : '—'}</div>
          <div class="small" style="color:#b9c8e6">${t('simulation')}</div></div>
        <button class="btn btn-primary btn-small" data-nav="wallet">${t('topup')}</button>
      </div>
    </section>
    <section class="services">
      ${[['ride', '🛵', t('ride')], ['ride-car', '🚗', t('car')], ['food', '🍔', t('food')],
         ['send', '📦', t('send')], ['wallet', '👛', t('pay')], ['promos', '🎟️', t('promo')]]
        .map(([v, ico, label]) => `<button class="service" data-nav="${v}"><span class="ico">${ico}</span>${label}</button>`).join('')}
    </section>
    <div class="row" style="margin-bottom:10px"><h2 class="grow" style="margin:0">${t('promosForYou')}</h2></div>
    <section class="promos" id="home-promos"></section>
    <div class="row" style="margin-bottom:10px"><h2 class="grow" style="margin:0">${t('popularResto')}</h2>
      <button class="muted" data-nav="food" style="font-weight:700">${t('seeAll')} →</button></div>
    <section class="resto-grid" id="home-restos"><p class="muted">…</p></section>`;
  const [{ promos }, { restaurants }] = await Promise.all([api('/api/promos'), api('/api/restaurants')]);
  state.promos = promos;
  $('#home-promos').innerHTML = promos.slice(0, 3).map((p, i) => `
    <button class="promo-banner p${i + 1}" data-nav="promos">
      <span class="code">${esc(p.code)}</span>
      <div style="margin-top:8px"><b>${esc(state.lang === 'id' ? p.description_id : p.description_en)}</b></div>
    </button>`).join('');
  $('#home-restos').innerHTML = restaurants.slice(0, 4).map(restoCard).join('');
}
function restoCard(r) {
  return `<button class="resto" data-resto="${r.id}">
    <span class="thumb">${r.emoji}</span>
    <span class="grow"><b>${esc(r.name)}</b><br>
      <span class="muted small">${esc(r.category)} · ${esc(r.area)}</span><br>
      <span class="small">⭐ ${r.rating} · ⏱️ ${r.eta_min} ${t('minutes')} · ${t('deliveryFee')} ${idr(r.delivery_fee)}</span>
    </span></button>`;
}

// ---------------------------------------------------------------------------
// Ride / Car
// ---------------------------------------------------------------------------
async function viewRide() {
  if (!state.places.length) state.places = (await api('/api/places')).places;
  const vehicle = state.param === 'mobil' ? 'mobil' : 'motor';
  const opts = (sel) => state.places.map((p) =>
    `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${esc(p.name)} — ${esc(p.area)}</option>`).join('');
  $('#app').innerHTML = `
    <div class="card">
      <h1>${vehicle === 'motor' ? '🛵 ' + t('ride') : '🚗 ' + t('car')}</h1>
      <label>${t('motor')} / ${t('mobil')}</label>
      <div class="seg" id="vehicle-seg">
        <button data-vehicle="motor" class="${vehicle === 'motor' ? 'active' : ''}">🛵 ${t('motor')}</button>
        <button data-vehicle="mobil" class="${vehicle === 'mobil' ? 'active' : ''}">🚗 ${t('mobil')}</button>
      </div>
      <label>${t('pickup')}</label><select id="pickup">${opts('stasiun-bekasi')}</select>
      <label>${t('destination')}</label><select id="dest">${opts('galaxy')}</select>
      <label>${t('promoCode')}</label>
      <div class="row"><input id="promo" class="grow" placeholder="HEMAT20" style="text-transform:uppercase">
        <button class="btn btn-ghost" id="apply-promo">${t('apply')}</button></div>
      <label>${t('payment')}</label>
      <div class="seg" id="pay-seg">
        <button data-pay="wallet" class="active">👛 ${t('payWallet')}</button>
        <button data-pay="cash">💵 ${t('payCash')}</button>
      </div>
      <div id="estimate"></div>
      <div id="ride-error"></div>
      <button class="btn btn-primary btn-block" id="book">${state.user ? t('bookNow') : t('loginToBook')}</button>
      <p class="muted small" style="margin-top:10px;text-align:center">${t('simulation')}</p>
    </div>`;
  let payment = 'wallet'; let promo = '';
  const estimate = async () => {
    try {
      const e = await api('/api/rides/estimate', { method: 'POST', body: {
        vehicle, pickup_id: $('#pickup').value, destination_id: $('#dest').value, promo_code: promo } });
      $('#estimate').innerHTML = `<div class="summary">
        <div class="row"><span class="muted">${t('distance')}</span><span>${e.distance_km} km · ~${e.eta_min} ${t('minutes')}</span></div>
        <div class="row"><span class="muted">${t('fare')}</span><span>${idr(e.fare)}</span></div>
        ${e.discount ? `<div class="row"><span class="muted">${t('discount')} (${esc(promo)})</span><span style="color:var(--accent-dark)">-${idr(e.discount)}</span></div>` : ''}
        <div class="row total"><span>${t('total')}</span><span>${idr(e.total)}</span></div></div>`;
      $('#ride-error').innerHTML = '';
    } catch (err) { $('#ride-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
  $('#vehicle-seg').onclick = (e) => { const v = e.target.dataset.vehicle; if (v) go('ride', v); };
  $('#pay-seg').onclick = (e) => {
    const p = e.target.dataset.pay; if (!p) return; payment = p;
    $('#pay-seg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.pay === p));
  };
  $('#pickup').onchange = estimate; $('#dest').onchange = estimate;
  $('#apply-promo').onclick = () => { promo = $('#promo').value.trim().toUpperCase(); estimate(); };
  $('#book').onclick = async () => {
    if (!state.user) return needLogin();
    try {
      const { ride } = await api('/api/rides', { method: 'POST', body: {
        vehicle, pickup_id: $('#pickup').value, destination_id: $('#dest').value,
        promo_code: promo, payment } });
      toast(t('booked')); await refreshMe(); go('trip', ride.id);
    } catch (err) { $('#ride-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
  estimate();
}

function timeline(flow, status, labels) {
  const idx = flow.indexOf(status);
  return `<div class="timeline">${flow.map((s, i) => `
    <div class="tl-step ${i < idx ? 'done' : i === idx ? 'now' : ''}">
      <span class="tl-dot">${i < idx ? '✓' : i + 1}</span>
      <span class="tl-label">${labels[s] || s}</span></div>`).join('')}</div>`;
}
const rideLabels = () => ({ mencari_driver: t('searchingDriver'), driver_menuju: t('driverComing'),
  dalam_perjalanan: t('onTrip'), selesai: t('done') });
const foodLabels = () => ({ diterima: t('orderReceived'), disiapkan: t('preparing'),
  diantar: t('delivering'), selesai: t('done') });
const sendLabels = () => ({ menunggu_pickup: t('waitPickup'), diambil_kurir: t('pickedUp'),
  dalam_pengiriman: t('shipping'), terkirim: t('delivered') });

async function viewTrip() {
  const render = async () => {
    const { ride, flow } = await api(`/api/rides/${state.param}`);
    $('#app').innerHTML = `<div class="card">
      <h1>${ride.vehicle === 'motor' ? '🛵' : '🚗'} ${t('tripDetail')}</h1>
      <p class="muted" style="margin:6px 0">${esc(ride.pickup)} → ${esc(ride.destination)} · ${ride.distance_km} km</p>
      <div class="driver-card"><span class="avatar">🧑‍✈️</span>
        <div class="grow"><b>${esc(ride.driver_name)}</b> <span class="chip">⭐ ${ride.driver_rating}</span><br>
        <span class="muted small">${t('yourDriver')} · ${esc(ride.driver_vehicle)}</span></div>
        <span class="plate">${esc(ride.driver_plate)}</span></div>
      ${timeline(flow, ride.status, rideLabels())}
      <div class="summary">
        <div class="row"><span class="muted">${t('fare')}</span><span>${idr(ride.fare)}</span></div>
        ${ride.discount ? `<div class="row"><span class="muted">${t('discount')}</span><span>-${idr(ride.discount)}</span></div>` : ''}
        <div class="row total"><span>${t('total')} (${ride.payment === 'wallet' ? t('payWallet') : t('payCash')})</span><span>${idr(ride.total)}</span></div>
      </div>
      ${ride.status !== 'selesai'
        ? `<button class="btn btn-ghost btn-block" id="advance">${t('advanceSim')}</button>`
        : ride.user_rating
          ? `<p style="text-align:center;margin-top:16px">${'⭐'.repeat(ride.user_rating)}<br><span class="muted">${t('thanksRating')}</span></p>`
          : `<p style="text-align:center;margin-top:16px;font-weight:700">${t('rateTrip')}</p>
             <div class="stars">${[1, 2, 3, 4, 5].map((n) => `<button data-rate="${n}">★</button>`).join('')}</div>`}
    </div>`;
    const adv = $('#advance');
    if (adv) adv.onclick = async () => { await api(`/api/rides/${ride.id}/advance`, { method: 'POST', body: {} }); render(); refreshBadge(); };
    document.querySelectorAll('[data-rate]').forEach((b) => { b.onclick = async () => {
      await api(`/api/rides/${ride.id}/rate`, { method: 'POST', body: { rating: Number(b.dataset.rate) } });
      toast(t('thanksRating')); render();
    }; });
    if (ride.status === 'selesai') stopPoll();
  };
  await render();
  stopPoll(); state.pollTimer = setInterval(() => render().catch(() => {}), 4000);
}

// ---------------------------------------------------------------------------
// Food
// ---------------------------------------------------------------------------
async function viewFood() {
  $('#app').innerHTML = `<h1 style="margin-bottom:14px">🍔 ${t('food')}</h1>
    <div class="searchbar"><input id="q" placeholder="${t('searchResto')}"></div>
    <div class="cat-row" id="cats"></div>
    <section class="resto-grid" id="restos"><p class="muted">…</p></section>`;
  let category = 'Semua';
  const load = async () => {
    const q = encodeURIComponent($('#q').value.trim());
    const data = await api(`/api/restaurants?q=${q}&category=${encodeURIComponent(category)}`);
    state.categories = data.categories;
    $('#cats').innerHTML = data.categories.map((c) =>
      `<button data-cat="${esc(c)}" class="${c === category ? 'active' : ''}">${c === 'Semua' ? t('all') : esc(c)}</button>`).join('');
    $('#restos').innerHTML = data.restaurants.length
      ? data.restaurants.map(restoCard).join('')
      : `<div class="card empty"><span class="big">🔍</span>—</div>`;
  };
  $('#q').oninput = () => load();
  $('#cats').onclick = (e) => { if (e.target.dataset.cat) { category = e.target.dataset.cat; load(); } };
  load();
}

async function viewResto() {
  const { restaurant: r, menu } = await api(`/api/restaurants/${state.param}`);
  if (state.cartResto !== r.id) { state.cart = {}; state.cartResto = r.id; }
  let payment = 'wallet'; let promo = '';
  const cartItems = () => menu.filter((m) => state.cart[m.id]).map((m) => ({ ...m, qty: state.cart[m.id] }));
  const render = async () => {
    const items = cartItems();
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    let discount = 0; let promoError = '';
    if (promo && subtotal) {
      try {
        discount = (await api('/api/promos/validate', { method: 'POST',
          body: { code: promo, service: 'food', amount: subtotal, delivery_fee: r.delivery_fee } })).discount;
      } catch (e) { promoError = e.message; }
    }
    $('#app').innerHTML = `
      <button class="muted" data-nav="food" style="font-weight:700;margin-bottom:10px">${t('back')}</button>
      <div class="card">
        <div class="row"><span class="thumb" style="width:62px;height:62px;border-radius:16px;background:#e8eef7;display:grid;place-items:center;font-size:2rem">${r.emoji}</span>
          <div><h1 style="font-size:1.3rem">${esc(r.name)}</h1>
          <span class="muted small">${esc(r.category)} · ${esc(r.area)} · ⭐ ${r.rating} · ⏱️ ${r.eta_min} ${t('minutes')}</span></div></div>
        <div style="margin-top:10px">${menu.map((m) => `
          <div class="menu-item"><div class="grow"><b>${esc(m.name)}</b><br>
            <span class="muted small">${esc(m.description)}</span><br><span class="price">${idr(m.price)}</span></div>
            <div class="qty"><button class="minus" data-dec="${m.id}">−</button>
              <b>${state.cart[m.id] || 0}</b><button data-inc="${m.id}">+</button></div></div>`).join('')}
        </div>
      </div>
      <div class="card"><h2>🛒 ${t('cart')}</h2>
        ${items.length ? items.map((i) => `<div class="row" style="justify-content:space-between;padding:3px 0">
            <span>${esc(i.name)} × ${i.qty}</span><span>${idr(i.price * i.qty)}</span></div>`).join('')
          : `<p class="muted">${t('emptyCart')}</p>`}
        <label>${t('deliveryAddress')}</label><input id="address" placeholder="Galaxy, Bekasi">
        <label>${t('promoCode')}</label>
        <div class="row"><input id="promo" class="grow" value="${esc(promo)}" placeholder="MAKAN50 / GRATISONGKIR" style="text-transform:uppercase">
          <button class="btn btn-ghost" id="apply-promo">${t('apply')}</button></div>
        <label>${t('payment')}</label>
        <div class="seg" id="pay-seg">
          <button data-pay="wallet" class="${payment === 'wallet' ? 'active' : ''}">👛 ${t('payWallet')}</button>
          <button data-pay="cash" class="${payment === 'cash' ? 'active' : ''}">💵 ${t('payCash')}</button>
        </div>
        <div class="summary">
          <div class="row"><span class="muted">${t('subtotal')}</span><span>${idr(subtotal)}</span></div>
          <div class="row"><span class="muted">${t('deliveryFee')}</span><span>${discount >= r.delivery_fee && promo === 'GRATISONGKIR' ? t('free') : idr(r.delivery_fee)}</span></div>
          ${discount ? `<div class="row"><span class="muted">${t('discount')} (${esc(promo)})</span><span style="color:var(--accent-dark)">-${idr(discount)}</span></div>` : ''}
          <div class="row total"><span>${t('total')}</span><span>${idr(subtotal + r.delivery_fee - discount)}</span></div>
        </div>
        ${promoError ? `<div class="error">${esc(promoError)}</div>` : ''}
        <div id="order-error"></div>
        <button class="btn btn-primary btn-block" id="order" ${items.length ? '' : 'disabled'}>
          ${state.user ? t('orderNow') : t('loginToBook')}</button>
      </div>`;
    document.querySelectorAll('[data-inc]').forEach((b) => { b.onclick = () => { state.cart[b.dataset.inc] = (state.cart[b.dataset.inc] || 0) + 1; render(); }; });
    document.querySelectorAll('[data-dec]').forEach((b) => { b.onclick = () => {
      const id = b.dataset.dec; state.cart[id] = Math.max(0, (state.cart[id] || 0) - 1);
      if (!state.cart[id]) delete state.cart[id]; render(); }; });
    $('#apply-promo').onclick = () => { promo = $('#promo').value.trim().toUpperCase(); render(); };
    $('#pay-seg').onclick = (e) => { if (e.target.dataset.pay) { payment = e.target.dataset.pay; render(); } };
    $('#order').onclick = async () => {
      if (!state.user) return needLogin();
      try {
        const { order } = await api('/api/orders', { method: 'POST', body: {
          restaurant_id: r.id,
          items: items.map((i) => ({ menu_item_id: i.id, qty: i.qty })),
          promo_code: promo, payment, address: $('#address').value } });
        state.cart = {}; toast(t('orderPlaced')); await refreshMe(); go('order', order.id);
      } catch (err) { $('#order-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
    };
  };
  render();
}

async function viewOrder() {
  const render = async () => {
    const { order, flow } = await api(`/api/orders/${state.param}`);
    $('#app').innerHTML = `<div class="card">
      <h1>${order.restaurant_emoji} ${esc(order.restaurant_name)}</h1>
      <p class="muted" style="margin:6px 0">${t('orderDetail')} #${order.id} · 📍 ${esc(order.address)}</p>
      ${timeline(flow, order.status, foodLabels())}
      ${order.items.map((i) => `<div class="row" style="justify-content:space-between;padding:3px 0">
        <span>${esc(i.name)} × ${i.qty}</span><span>${idr(i.price * i.qty)}</span></div>`).join('')}
      <div class="summary">
        <div class="row"><span class="muted">${t('subtotal')}</span><span>${idr(order.subtotal)}</span></div>
        <div class="row"><span class="muted">${t('deliveryFee')}</span><span>${idr(order.delivery_fee)}</span></div>
        ${order.discount ? `<div class="row"><span class="muted">${t('discount')}</span><span>-${idr(order.discount)}</span></div>` : ''}
        <div class="row total"><span>${t('total')}</span><span>${idr(order.total)}</span></div>
      </div>
      ${order.status !== 'selesai' ? `<button class="btn btn-ghost btn-block" id="advance">${t('advanceSim')}</button>` : ''}
    </div>`;
    const adv = $('#advance');
    if (adv) adv.onclick = async () => { await api(`/api/orders/${order.id}/advance`, { method: 'POST', body: {} }); render(); refreshBadge(); };
    if (order.status === 'selesai') stopPoll();
  };
  await render();
  stopPoll(); state.pollTimer = setInterval(() => render().catch(() => {}), 4000);
}

// ---------------------------------------------------------------------------
// Send
// ---------------------------------------------------------------------------
function viewSend() {
  let size = 'kecil'; let speed = 'instan'; let payment = 'wallet'; let promo = '';
  $('#app').innerHTML = `<div class="card">
    <h1>📦 ${t('send')}</h1>
    <div class="grid2">
      <div><label>${t('sender')}</label><input id="sender" placeholder="Nama pengirim"></div>
      <div><label>${t('receiver')}</label><input id="receiver" placeholder="Nama penerima"></div>
      <div><label>${t('fromArea')}</label><input id="from" placeholder="Galaxy, Bekasi"></div>
      <div><label>${t('toArea')}</label><input id="to" placeholder="Kuningan, Jakarta"></div>
    </div>
    <label>${t('size')}</label>
    <div class="seg" id="size-seg">
      <button data-size="kecil" class="active">${t('small')}</button>
      <button data-size="sedang">${t('medium')}</button>
      <button data-size="besar">${t('large')}</button></div>
    <label>${t('weight')}</label><input id="weight" type="number" min="0.1" max="30" step="0.1" value="1">
    <label>${t('speed')}</label>
    <div class="seg" id="speed-seg">
      <button data-speed="instan" class="active">⚡ ${t('instant')}</button>
      <button data-speed="sameday">🕐 ${t('sameday')}</button>
      <button data-speed="reguler">🚚 ${t('regular')}</button></div>
    <label>${t('promoCode')}</label>
    <div class="row"><input id="promo" class="grow" placeholder="KIRIM10" style="text-transform:uppercase">
      <button class="btn btn-ghost" id="apply-promo">${t('apply')}</button></div>
    <label>${t('payment')}</label>
    <div class="seg" id="pay-seg">
      <button data-pay="wallet" class="active">👛 ${t('payWallet')}</button>
      <button data-pay="cash">💵 ${t('payCash')}</button></div>
    <div id="estimate"></div><div id="send-error"></div>
    <button class="btn btn-primary btn-block" id="book">${state.user ? t('bookSend') : t('loginToBook')}</button>
  </div>
  <div class="card"><h2>🔎 ${t('track')}</h2>
    <div class="row"><input id="track-code" class="grow" placeholder="${t('trackPlaceholder')}" style="text-transform:uppercase">
      <button class="btn btn-navy" id="track-btn">${t('track')}</button></div>
    <div id="track-result"></div>
  </div>`;
  const seg = (id, attr, set) => { $(id).onclick = (e) => {
    const v = e.target.dataset[attr]; if (!v) return; set(v);
    $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset[attr] === v));
    estimate(); }; };
  const estimate = async () => {
    try {
      const e = await api('/api/parcels/estimate', { method: 'POST',
        body: { size, speed, weight_kg: Number($('#weight').value), promo_code: promo } });
      $('#estimate').innerHTML = `<div class="summary">
        <div class="row"><span class="muted">${t('sendPrice')}</span><span>${idr(e.price)}</span></div>
        ${e.discount ? `<div class="row"><span class="muted">${t('discount')}</span><span>-${idr(e.discount)}</span></div>` : ''}
        <div class="row total"><span>${t('total')}</span><span>${idr(e.total)}</span></div></div>`;
      $('#send-error').innerHTML = '';
    } catch (err) { $('#send-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
  seg('#size-seg', 'size', (v) => { size = v; });
  seg('#speed-seg', 'speed', (v) => { speed = v; });
  seg('#pay-seg', 'pay', (v) => { payment = v; });
  $('#weight').oninput = estimate;
  $('#apply-promo').onclick = () => { promo = $('#promo').value.trim().toUpperCase(); estimate(); };
  $('#book').onclick = async () => {
    if (!state.user) return needLogin();
    try {
      const { parcel } = await api('/api/parcels', { method: 'POST', body: {
        sender_name: $('#sender').value, receiver_name: $('#receiver').value,
        from_area: $('#from').value, to_area: $('#to').value,
        size, speed, weight_kg: Number($('#weight').value), promo_code: promo, payment } });
      toast(t('parcelBooked')); await refreshMe(); go('parcel', parcel.id);
    } catch (err) { $('#send-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
  $('#track-btn').onclick = async () => {
    try {
      const { parcel, flow } = await api(`/api/parcels/track/${encodeURIComponent($('#track-code').value.trim())}`);
      $('#track-result').innerHTML = `<div style="margin-top:16px">
        <p><b>${esc(parcel.tracking_code)}</b> · ${esc(parcel.from_area)} → ${esc(parcel.to_area)}</p>
        ${timeline(flow, parcel.status, sendLabels())}</div>`;
    } catch (err) { $('#track-result').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
  estimate();
}

async function viewParcel() {
  const render = async () => {
    const { activity } = await api('/api/activity');
    const parcel = activity.find((a) => a.kind === 'send' && a.id === Number(state.param));
    if (!parcel) { $('#app').innerHTML = `<div class="card empty">404</div>`; return; }
    const flow = ['menunggu_pickup', 'diambil_kurir', 'dalam_pengiriman', 'terkirim'];
    $('#app').innerHTML = `<div class="card">
      <h1>📦 ${t('parcelDetail')}</h1>
      <p style="margin:8px 0"><span class="muted">${t('trackingCode')}:</span>
        <b style="font-size:1.15rem;color:var(--navy)">${esc(parcel.tracking_code)}</b></p>
      <p class="muted">${esc(parcel.sender_name)} (${esc(parcel.from_area)}) → ${esc(parcel.receiver_name)} (${esc(parcel.to_area)})<br>
        ${esc(parcel.size)} · ${parcel.weight_kg} kg · ${esc(parcel.speed)} · ${t('courier')}: ${esc(parcel.courier || '-')}</p>
      ${timeline(flow, parcel.status, sendLabels())}
      <div class="summary"><div class="row total"><span>${t('total')}</span><span>${idr(parcel.total)}</span></div></div>
      ${parcel.status !== 'terkirim' ? `<button class="btn btn-ghost btn-block" id="advance">${t('advanceSim')}</button>` : ''}
    </div>`;
    const adv = $('#advance');
    if (adv) adv.onclick = async () => { await api(`/api/parcels/${parcel.id}/advance`, { method: 'POST', body: {} }); render(); refreshBadge(); };
    if (parcel.status === 'terkirim') stopPoll();
  };
  await render();
  stopPoll(); state.pollTimer = setInterval(() => render().catch(() => {}), 5000);
}

// ---------------------------------------------------------------------------
// Wallet
// ---------------------------------------------------------------------------
async function viewWallet() {
  if (!state.user) return needLogin();
  const { balance, transactions } = await api('/api/wallet');
  state.user.balance = balance;
  let method = 'qris'; let amount = 50000;
  const txIcon = { ride: '🛵', food: '🍔', send: '📦', topup: '💳', transfer: '💸' };
  const txLabel = { ride: t('txRide'), food: t('txFood'), send: t('txSend'), topup: t('txTopup'), transfer: t('txTransfer') };
  $('#app').innerHTML = `
    <section class="hero"><p class="muted">👛 ${t('pay')}</p>
      <div class="balance" style="font-size:2rem;font-weight:800">${idr(balance)}</div>
      <p class="small" style="color:#b9c8e6">${t('simulation')}</p></section>
    <div class="card"><h2>${t('topupTitle')}</h2>
      <div class="amounts" id="amounts">
        ${[20000, 50000, 100000, 200000, 500000, 1000000].map((a) =>
          `<button data-amt="${a}" class="${a === amount ? 'active' : ''}">${idr(a)}</button>`).join('')}
      </div>
      <label>${t('method')}</label>
      <div class="seg" id="method-seg">
        <button data-method="qris" class="active">📱 ${t('qris')}</button>
        <button data-method="bank">🏦 ${t('bank')}</button>
        <button data-method="ewallet">👛 ${t('ewallet')}</button></div>
      <div id="wallet-error"></div>
      <button class="btn btn-primary btn-block" id="topup-btn">${t('confirmTopup')}</button>
    </div>
    <div class="card"><h2>${t('transferTitle')}</h2>
      <label>${t('phone')}</label><input id="phone" inputmode="tel" placeholder="081234567890">
      <label>${t('amount')}</label><input id="trf-amount" type="number" min="1000" step="1000" value="20000">
      <div id="trf-error"></div>
      <button class="btn btn-navy btn-block" id="transfer-btn">${t('sendMoney')}</button>
    </div>
    <div class="card"><h2>${t('history')}</h2>
      ${transactions.length ? transactions.map((tx) => `<div class="tx">
        <span class="ico">${txIcon[tx.type] || '💰'}</span>
        <div class="grow"><b>${txLabel[tx.type] || esc(tx.type)}</b><br>
          <span class="muted small">${esc(tx.description)}<br>${esc(tx.created_at)} UTC</span></div>
        <span class="amt ${tx.amount > 0 ? 'plus' : ''}">${tx.amount > 0 ? '+' : '−'}${idr(Math.abs(tx.amount))}</span>
      </div>`).join('') : `<p class="muted">${t('noTx')}</p>`}
    </div>`;
  $('#amounts').onclick = (e) => { if (e.target.dataset.amt) { amount = Number(e.target.dataset.amt);
    $('#amounts').querySelectorAll('button').forEach((b) => b.classList.toggle('active', Number(b.dataset.amt) === amount)); } };
  $('#method-seg').onclick = (e) => { if (e.target.dataset.method) { method = e.target.dataset.method;
    $('#method-seg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.method === method)); } };
  $('#topup-btn').onclick = async () => {
    try { await api('/api/wallet/topup', { method: 'POST', body: { amount, method } });
      toast(t('topupOk')); await refreshMe(); viewWallet(); }
    catch (err) { $('#wallet-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
  $('#transfer-btn').onclick = async () => {
    try { await api('/api/wallet/transfer', { method: 'POST',
        body: { phone: $('#phone').value, amount: Number($('#trf-amount').value) } });
      toast(t('transferOk')); await refreshMe(); viewWallet(); }
    catch (err) { $('#trf-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
  };
}

// ---------------------------------------------------------------------------
// Activity / notifications / promos / account / auth
// ---------------------------------------------------------------------------
async function viewActivity() {
  if (!state.user) return needLogin();
  const { activity } = await api('/api/activity');
  const meta = {
    ride: (a) => ['🛵', `${a.vehicle === 'mobil' ? t('car') : t('ride')}`, `${a.pickup} → ${a.destination}`, rideLabels()[a.status], 'trip'],
    food: (a) => [a.restaurant_emoji || '🍔', a.restaurant_name, `${a.items.length} ${t('items')}`, foodLabels()[a.status], 'order'],
    send: (a) => ['📦', `${t('send')} ${a.tracking_code}`, `${a.from_area} → ${a.to_area}`, sendLabels()[a.status], 'parcel'],
  };
  $('#app').innerHTML = `<h1 style="margin-bottom:14px">🧾 ${t('activityTitle')}</h1>
    ${activity.length ? activity.map((a) => { const [ico, title, sub, status, view] = meta[a.kind](a); return `
      <div class="card" style="padding:16px"><button class="act-card" data-open="${view}:${a.id}">
        <span style="font-size:1.7rem">${ico}</span>
        <span class="grow"><b>${esc(title)}</b><br><span class="muted small">${esc(sub)}<br>${esc(a.created_at)} UTC</span></span>
        <span class="right"><span class="chip ${['selesai', 'terkirim'].includes(a.status) ? 'green' : 'amber'}">${esc(status)}</span><br>
        <b>${idr(a.total)}</b></span></button></div>`; }).join('')
      : `<div class="card empty"><span class="big">🧾</span>${t('noActivity')}</div>`}`;
  document.querySelectorAll('[data-open]').forEach((b) => { b.onclick = () => {
    const [view, id] = b.dataset.open.split(':'); go(view, Number(id)); }; });
}

async function viewNotifications() {
  if (!state.user) return needLogin();
  const { notifications } = await api('/api/notifications');
  $('#app').innerHTML = `<div class="card">
    <div class="row"><h1 class="grow" style="font-size:1.3rem">🔔 ${t('notifications')}</h1>
      <button class="btn btn-ghost btn-small" id="read-all">${t('markRead')}</button></div>
    ${notifications.length ? notifications.map((n) => `<div class="notif ${n.is_read ? '' : 'unread'}">
      <b>${esc(n.title)}</b><br><span class="muted small">${esc(n.body)}<br>${esc(n.created_at)} UTC</span></div>`).join('')
      : `<p class="muted" style="margin-top:12px">${t('noNotif')}</p>`}
  </div>`;
  $('#read-all').onclick = async () => { await api('/api/notifications/read-all', { method: 'POST', body: {} });
    refreshBadge(); viewNotifications(); };
}

async function viewPromos() {
  const { promos } = await api('/api/promos');
  $('#app').innerHTML = `<h1 style="margin-bottom:14px">🎟️ ${t('promo')}</h1>
    ${promos.map((p, i) => `<div class="promo-banner p${(i % 3) + 1}" style="margin-bottom:12px">
      <span class="code">${esc(p.code)}</span> <span class="chip">${esc(p.service)}</span>
      <div style="margin-top:8px"><b>${esc(state.lang === 'id' ? p.description_id : p.description_en)}</b></div>
      <div class="small" style="opacity:.85">Min. ${idr(p.min_spend)} · s/d ${esc(p.expires_at)}</div>
    </div>`).join('')}`;
}

function viewAccount() {
  if (!state.user) return needLogin();
  $('#app').innerHTML = `<div class="card" style="text-align:center">
      <span class="avatar" style="width:76px;height:76px;font-size:2rem;margin:0 auto">👤</span>
      <h1 style="margin-top:12px">${esc(state.user.name)}</h1>
      <p class="muted">${esc(state.user.email)} · ${t('memberSince')}</p>
      <p style="margin-top:14px"><span class="muted">${t('balance')}</span><br>
        <b style="font-size:1.5rem;color:var(--navy)">${idr(state.user.balance)}</b></p>
    </div>
    <div class="card">
      <button class="act-card" data-nav="wallet"><span style="font-size:1.4rem">👛</span><span class="grow"><b>${t('wallet')}</b></span>›</button>
      <hr style="border:none;border-top:1px solid var(--line);margin:14px 0">
      <button class="act-card" data-nav="activity"><span style="font-size:1.4rem">🧾</span><span class="grow"><b>${t('activity')}</b></span>›</button>
      <hr style="border:none;border-top:1px solid var(--line);margin:14px 0">
      <button class="act-card" data-nav="notifications"><span style="font-size:1.4rem">🔔</span><span class="grow"><b>${t('notifications')}</b></span>›</button>
      <button class="btn btn-ghost btn-block" id="logout">${t('logout')}</button>
    </div>`;
  $('#logout').onclick = async () => { await api('/api/auth/logout', { method: 'POST', body: {} });
    state.user = null; renderChrome(); refreshBadge(); go('home'); };
}

function viewLogin() {
  let mode = state.param === 'register' ? 'register' : 'login';
  const render = () => {
    $('#app').innerHTML = `<div class="card" style="max-width:440px;margin:24px auto">
      <div style="text-align:center"><span class="brand-mark" style="width:56px;height:56px;font-size:1.6rem;border-radius:16px;margin:0 auto">C</span>
      <h1 style="margin-top:14px">${mode === 'login' ? t('loginTitle') : t('registerTitle')}</h1></div>
      ${mode === 'register' ? `<label>${t('name')}</label><input id="name" autocomplete="name">` : ''}
      <label>${t('email')}</label><input id="email" type="email" autocomplete="email" placeholder="demo@chainly.app">
      <label>${t('password')}</label><input id="password" type="password" autocomplete="current-password">
      <div id="auth-error"></div>
      <button class="btn btn-primary btn-block" id="submit">${mode === 'login' ? t('login') : t('register')}</button>
      <p class="muted small" style="text-align:center;margin-top:14px">
        ${mode === 'login' ? t('noAccount') : t('haveAccount')}
        <button id="switch" style="font-weight:800;color:var(--navy)">${mode === 'login' ? t('register') : t('login')}</button></p>
      <p class="chip green" style="display:block;text-align:center;margin-top:14px;padding:8px">${t('demoHint')}</p>
    </div>`;
    $('#switch').onclick = () => { mode = mode === 'login' ? 'register' : 'login'; render(); };
    $('#submit').onclick = async () => {
      try {
        const body = { email: $('#email').value, password: $('#password').value };
        if (mode === 'register') body.name = $('#name').value;
        const { user } = await api(`/api/auth/${mode}`, { method: 'POST', body });
        state.user = user; renderChrome(); refreshBadge(); go('home');
      } catch (err) { $('#auth-error').innerHTML = `<div class="error">${esc(err.message)}</div>`; }
    };
  };
  render();
}

// ---------------------------------------------------------------------------
// Global wiring
// ---------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-nav]');
  if (nav) { const v = nav.dataset.nav; if (v === 'ride-car') go('ride', 'mobil'); else go(v); return; }
  const resto = e.target.closest('[data-resto]');
  if (resto) go('resto', Number(resto.dataset.resto));
});
$('#lang-id').onclick = () => setLang('id');
$('#lang-en').onclick = () => setLang('en');
function setLang(lang) {
  state.lang = lang; localStorage.setItem('chainly-lang', lang);
  renderChrome(); go(state.view, state.param);
}
$('#bell').onclick = () => (state.user ? go('notifications') : needLogin());
$('#auth-btn').onclick = () => go(state.user ? 'account' : 'login');

(async () => { await refreshMe(); go('home'); })();
