# Chainly SuperApp

A Grab-style **super app** portfolio project: ride-hailing (motorbike & car), food delivery,
parcel delivery, and an e-wallet — in one bilingual (Bahasa Indonesia / English), mobile-first web app.

> ⚠️ **Simulation disclaimer:** Chainly is a portfolio/demo project. All payments, drivers,
> couriers, restaurants, and balances are simulated. No real money moves, no real driver is dispatched.

---

## Features

- **Home** — greeting, ChainlyPay balance card, service grid (Ride / Car / Food / Send / Pay / Promo),
  promo banners, popular restaurants.
- **ChainlyRide & ChainlyCar** — 12 preset pickup/destination places (Bekasi & Jakarta) with coordinates,
  haversine distance + road-factor fare estimation (base fare + per-km, IDR), promo codes,
  simulated driver assignment (name, plate, rating, vehicle), live status timeline
  (finding driver → driver en route → on trip → completed, auto-advancing + manual simulation button),
  pay by wallet or cash, star rating after the trip.
- **ChainlyFood** — 8 restaurants with category filters + search, full menus (5–6 items each),
  cart with quantities, checkout with delivery fee & promo discount, order tracking timeline.
- **ChainlySend** — parcel booking (sender/receiver, areas, size, weight, Instant/Same Day/Regular),
  price calculation, tracking code `CS-2026-XXXXXX`, public tracking page, status timeline.
- **ChainlyPay wallet** — balance, simulated top-up (QRIS / bank / e-wallet), transfer to an
  Indonesian phone number (format-validated), full transaction history.
- **Activity & notifications** — unified history of rides, food orders and parcels;
  notifications generated on booking and status changes, with unread badge.
- **Auth** — register/login/logout, scrypt-hashed passwords, HttpOnly HMAC-signed session cookie.
  Guests can browse; booking and wallet require login. Seeded demo account with Rp500.000 balance and sample history.
- **Promos** — `HEMAT20` (20% off rides, capped), `MAKAN50` (50% off food, capped),
  `GRATISONGKIR` (free food delivery), `KIRIM10` (10% off parcels) — validated by service, minimum spend, and expiry.
- **Bilingual UI** — ID | EN toggle (persisted), iOS-style navy design (`#0B1F4A`), frosted nav,
  Grab-style bottom tab bar on mobile (Home · Activity · Wallet · Account), fully responsive.
- **Safety** — parameterized SQL, input validation, rate limiting on booking/auth endpoints,
  security headers (CSP, `X-Frame-Options`, `nosniff`), insufficient-balance rejection with transaction rollback.

## Stack

| Layer | Tech |
|---|---|
| Runtime | Node.js ≥ 22.5 |
| Server | Express 4 |
| Database | SQLite via built-in `node:sqlite` (zero native dependencies) |
| Frontend | Vanilla HTML/CSS/JS, no build step |
| Tests | Built-in `node:test` runner |

## Architecture

```
Browser (public/ SPA) ──fetch JSON──▶ Express (server.js)
                                        ├─ auth (scrypt + HMAC cookie)
                                        ├─ fare / price / promo engines
                                        ├─ wallet ledger (transactions table)
                                        └─ SQLite (src/db.js) ◀─ seed (src/seed.js, src/data.js)
```

Status progression is simulated: statuses auto-advance based on elapsed time when fetched,
and each detail page also has a "Simulation: advance status" button. Wallet charges run inside
SQLite transactions, so a failed/insufficient payment never leaves a half-created booking.

## Getting started

```bash
npm install
npm start          # http://localhost:3000
npm test           # smoke tests (isolated temp DB)
npm run seed       # seed catalogue + demo account (auto-runs on first start too)
```

**Demo account:** `demo@chainly.app` / `chainly-demo` (starts with Rp500.000 simulated balance)

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `3000` | HTTP port |
| `SESSION_SECRET` | `dev-only-change-me` | HMAC secret for session cookies — **set in production** |
| `DB_PATH` | `./data/chainly.db` | SQLite database path |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | `demo@chainly.app` / `chainly-demo` | Seeded demo account |
| `BOOKING_RATE_LIMIT` | `60` | Max booking/auth requests per IP per hour |

## API

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | – | Health check |
| GET | `/api/places` | – | Preset pickup/destination places |
| GET | `/api/promos` | – | Active promos |
| POST | `/api/promos/validate` | – | Validate promo `{code, service, amount, delivery_fee}` |
| GET | `/api/restaurants?q=&category=` | – | List/search restaurants |
| GET | `/api/restaurants/:id` | – | Restaurant + menu |
| POST | `/api/auth/register` · `/login` · `/logout` | – | Auth (session cookie) |
| GET | `/api/auth/me` | – | Current user or `null` |
| POST | `/api/rides/estimate` | – | Fare estimate `{vehicle, pickup_id, destination_id, promo_code?}` |
| POST | `/api/rides` | ✔ | Book ride/car |
| GET | `/api/rides/:id` | ✔ | Trip detail + status flow |
| POST | `/api/rides/:id/advance` | ✔ | Simulation: advance status |
| POST | `/api/rides/:id/rate` | ✔ | Rate completed trip (1–5) |
| POST | `/api/orders` | ✔ | Place food order `{restaurant_id, items[], promo_code?, payment, address}` |
| GET | `/api/orders/:id` | ✔ | Order detail + status flow |
| POST | `/api/orders/:id/advance` | ✔ | Simulation: advance status |
| POST | `/api/parcels/estimate` | – | Parcel price estimate |
| POST | `/api/parcels` | ✔ | Book parcel → tracking code |
| GET | `/api/parcels/track/:code` | – | Public parcel tracking |
| POST | `/api/parcels/:id/advance` | ✔ | Simulation: advance status |
| GET | `/api/wallet` | ✔ | Balance + transaction history |
| POST | `/api/wallet/topup` | ✔ | Simulated top-up `{amount, method: qris\|bank\|ewallet}` |
| POST | `/api/wallet/transfer` | ✔ | Transfer to Indonesian phone `{phone, amount}` |
| GET | `/api/activity` | ✔ | Unified rides + food + parcels |
| GET | `/api/notifications` | ✔ | Notifications + unread count |
| POST | `/api/notifications/read-all` | ✔ | Mark all read |

## Project structure

```
chainly-superapp/
├── server.js          # Express app: API, fare/promo engines, auth, wallet
├── src/
│   ├── db.js          # SQLite schema, password hashing, tracking codes
│   ├── data.js        # Catalogue: places, drivers, restaurants, promos
│   └── seed.js        # Seeds catalogue + demo user with history
├── public/
│   ├── index.html     # App shell
│   ├── style.css      # iOS-navy design system, bottom tab bar
│   └── app.js         # Vanilla SPA (ID/EN i18n, all views)
├── tests/
│   └── smoke.test.js  # 13 end-to-end smoke tests
├── data/              # SQLite DB lives here (git-ignored)
├── .env.example
└── package.json
```

## Roadmap

- Real map picker (Leaflet + geocoding) instead of preset places
- WebSocket live driver movement on a map
- Driver/restaurant partner dashboards
- Push notifications, scheduled rides, split bill, loyalty points
- Payment gateway sandbox integration (e.g. Midtrans/Xendit test mode)

## License

MIT — see [LICENSE](LICENSE).

---

# Chainly SuperApp (Bahasa Indonesia)

Proyek portofolio **super app** ala Grab: transportasi online (motor & mobil), pesan-antar makanan,
kirim paket, dan dompet digital — dalam satu aplikasi web dwibahasa (Indonesia / Inggris) yang
mobile-first.

> ⚠️ **Disclaimer simulasi:** Chainly adalah proyek portofolio/demo. Semua pembayaran, driver,
> kurir, restoran, dan saldo adalah simulasi. Tidak ada uang sungguhan yang berpindah.

## Fitur

- **Beranda** — sapaan, kartu saldo ChainlyPay, grid layanan (Ride / Car / Food / Send / Pay / Promo),
  banner promo, restoran populer.
- **ChainlyRide & ChainlyCar** — 12 titik jemput/tujuan (Bekasi & Jakarta) berkoordinat, estimasi tarif
  dari jarak haversine (tarif dasar + per km), kode promo, driver simulasi (nama, plat, rating, kendaraan),
  timeline status (mencari driver → driver menuju titik jemput → dalam perjalanan → selesai),
  bayar via dompet/tunai, rating bintang setelah perjalanan.
- **ChainlyFood** — 8 restoran dengan filter kategori + pencarian, menu lengkap, keranjang,
  checkout (ongkir + diskon promo), timeline pelacakan pesanan.
- **ChainlySend** — kirim paket (pengirim/penerima, area, ukuran, berat, Instan/Same Day/Reguler),
  perhitungan ongkir, kode lacak `CS-2026-XXXXXX`, halaman lacak publik, timeline status.
- **Dompet ChainlyPay** — saldo, top up simulasi (QRIS/bank/e-wallet), transfer ke nomor HP Indonesia
  (tervalidasi format), riwayat transaksi lengkap.
- **Aktivitas & notifikasi** — riwayat gabungan perjalanan, makanan, dan paket; notifikasi otomatis
  saat pemesanan dan perubahan status.
- **Akun** — daftar/masuk/keluar, kata sandi ter-hash scrypt, cookie sesi HttpOnly bertanda tangan HMAC.
  Tamu bisa menjelajah; pemesanan & dompet wajib masuk. Akun demo bersaldo Rp500.000 + riwayat contoh.
- **Promo** — `HEMAT20`, `MAKAN50`, `GRATISONGKIR`, `KIRIM10` dengan validasi layanan, minimal belanja, dan kedaluwarsa.
- **Dwibahasa** — tombol ID | EN, desain iOS navy (`#0B1F4A`), tab bar bawah ala Grab di mobile, responsif penuh.

## Cara menjalankan

```bash
npm install
npm start          # http://localhost:3000
npm test           # smoke test
```

**Akun demo:** `demo@chainly.app` / `chainly-demo`

Dokumentasi API, arsitektur, struktur proyek, dan roadmap ada di bagian Bahasa Inggris di atas.
Lisensi: MIT.
