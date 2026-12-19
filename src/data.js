'use strict';
// Static catalogue data (fictional demo data — no real businesses or people).

const PLACES = [
  { id: 'summarecon-bekasi', name: 'Summarecon Mall Bekasi', area: 'Bekasi Utara', lat: -6.2247, lng: 107.0016 },
  { id: 'stasiun-bekasi', name: 'Stasiun Bekasi', area: 'Bekasi Timur', lat: -6.2363, lng: 107.0006 },
  { id: 'galaxy', name: 'Grand Galaxy Park', area: 'Bekasi Selatan', lat: -6.2679, lng: 106.9826 },
  { id: 'harapan-indah', name: 'Harapan Indah', area: 'Bekasi Barat', lat: -6.1878, lng: 106.9789 },
  { id: 'jatiasih', name: 'Jatiasih', area: 'Bekasi', lat: -6.3005, lng: 106.9445 },
  { id: 'bundaran-hi', name: 'Bundaran HI', area: 'Jakarta Pusat', lat: -6.1950, lng: 106.8231 },
  { id: 'monas', name: 'Monas', area: 'Jakarta Pusat', lat: -6.1754, lng: 106.8272 },
  { id: 'blok-m', name: 'Blok M', area: 'Jakarta Selatan', lat: -6.2445, lng: 106.8009 },
  { id: 'kuningan', name: 'Kuningan', area: 'Jakarta Selatan', lat: -6.2275, lng: 106.8287 },
  { id: 'kelapa-gading', name: 'Kelapa Gading', area: 'Jakarta Utara', lat: -6.1624, lng: 106.9052 },
  { id: 'cibubur', name: 'Cibubur Junction', area: 'Jakarta Timur', lat: -6.3755, lng: 106.8959 },
  { id: 'bandara-halim', name: 'Bandara Halim Perdanakusuma', area: 'Jakarta Timur', lat: -6.2666, lng: 106.8910 },
];

const DRIVERS = {
  motor: [
    { name: 'Budi Santoso', plate: 'B 4123 KXA', rating: 4.9, vehicle: 'Honda Vario 160' },
    { name: 'Agus Pratama', plate: 'B 5871 KZB', rating: 4.8, vehicle: 'Yamaha NMAX' },
    { name: 'Rizky Ramadhan', plate: 'B 3902 KWC', rating: 4.95, vehicle: 'Honda PCX 160' },
    { name: 'Dedi Kurniawan', plate: 'B 6210 KYD', rating: 4.85, vehicle: 'Yamaha Aerox' },
  ],
  mobil: [
    { name: 'Hendra Wijaya', plate: 'B 1234 KAA', rating: 4.92, vehicle: 'Toyota Avanza' },
    { name: 'Fajar Nugroho', plate: 'B 5678 KBB', rating: 4.88, vehicle: 'Daihatsu Xenia' },
    { name: 'Yoga Saputra', plate: 'B 9012 KCC', rating: 4.97, vehicle: 'Toyota Innova Zenix' },
    { name: 'Andi Firmansyah', plate: 'B 3456 KDD', rating: 4.83, vehicle: 'Suzuki Ertiga' },
  ],
};

const COURIERS = ['Kurir ChainlySend — Rian', 'Kurir ChainlySend — Sari', 'Kurir ChainlySend — Tono'];

// [name, category, area, rating, etaMin, deliveryFee, emoji, [[item, price, desc], ...]]
const RESTAURANTS = [
  ['Nasi Padang Sederhana Rasa', 'Padang', 'Bekasi Timur', 4.8, 25, 9000, '🍛', [
    ['Nasi Rendang Sapi', 32000, 'Rendang empuk + nasi + sambal ijo'],
    ['Nasi Ayam Pop', 28000, 'Ayam pop khas Padang + sambal'],
    ['Nasi Dendeng Balado', 35000, 'Dendeng sapi balado pedas'],
    ['Sate Padang (10 tusuk)', 30000, 'Kuah kental rempah'],
    ['Es Teh Manis', 8000, 'Teh melati dingin'],
    ['Kerupuk Kulit Kuah', 12000, 'Kerupuk kulit siram kuah gulai'],
  ]],
  ['Ayam Geprek Bara', 'Ayam', 'Galaxy, Bekasi', 4.7, 20, 7000, '🍗', [
    ['Ayam Geprek Original', 18000, 'Sambal bawang level 1–10'],
    ['Ayam Geprek Keju Leleh', 24000, 'Lelehan mozzarella'],
    ['Ayam Geprek Sambal Matah', 22000, 'Sambal matah segar'],
    ['Nasi Putih', 6000, 'Porsi standar'],
    ['Es Jeruk Peras', 10000, 'Jeruk peras asli'],
    ['Tahu Crispy', 9000, 'Tahu goreng renyah'],
  ]],
  ['Mie Ayam Bakso Pak De', 'Bakso & Mie', 'Jatiasih', 4.9, 18, 6000, '🍜', [
    ['Mie Ayam Bakso Urat', 22000, 'Bakso urat sapi asli'],
    ['Bakso Beranak', 28000, 'Bakso besar isi bakso kecil'],
    ['Mie Yamin Manis', 20000, 'Yamin kecap + pangsit'],
    ['Pangsit Goreng (5 pcs)', 12000, 'Renyah gurih'],
    ['Es Campur', 15000, 'Campuran buah + susu'],
  ]],
  ['Sushi Kala', 'Jepang', 'Summarecon Bekasi', 4.8, 35, 12000, '🍣', [
    ['Salmon Nigiri (4 pcs)', 48000, 'Salmon segar'],
    ['California Roll (8 pcs)', 42000, 'Kepiting, alpukat, tobiko'],
    ['Chicken Katsu Don', 38000, 'Katsu + telur + nasi'],
    ['Miso Soup', 15000, 'Sup miso tahu wakame'],
    ['Ocha Dingin', 10000, 'Teh hijau Jepang'],
    ['Takoyaki (6 pcs)', 28000, 'Gurita + saus takoyaki'],
  ]],
  ['Burger Bakar Nusantara', 'Burger', 'Harapan Indah', 4.6, 22, 8000, '🍔', [
    ['Smash Burger Single', 32000, 'Patty sapi 100g'],
    ['Smash Burger Double', 45000, 'Dua patty + keju'],
    ['Chicken Burger Crispy', 28000, 'Ayam crispy saus madu'],
    ['Kentang Goreng', 18000, 'Taburan bumbu balado'],
    ['Milkshake Cokelat', 22000, 'Cokelat Belgia'],
  ]],
  ['Kopi Senja & Roti', 'Kopi', 'Galaxy, Bekasi', 4.9, 15, 5000, '☕', [
    ['Kopi Susu Senja', 20000, 'Es kopi susu gula aren'],
    ['Americano', 18000, 'Double shot arabika'],
    ['Matcha Latte', 24000, 'Matcha premium'],
    ['Croissant Butter', 22000, 'Dipanggang segar'],
    ['Roti Bakar Cokelat Keju', 18000, 'Roti brioche tebal'],
    ['Banana Bread', 16000, 'Pisang + kayu manis'],
  ]],
  ['Sate Madura Cak Kar', 'Sate', 'Bekasi Barat', 4.7, 28, 8000, '🍢', [
    ['Sate Ayam (10 tusuk)', 26000, 'Bumbu kacang madura'],
    ['Sate Kambing (10 tusuk)', 42000, 'Kambing muda empuk'],
    ['Lontong', 6000, 'Lontong daun pisang'],
    ['Soto Ayam Lamongan', 24000, 'Koya gurih'],
    ['Es Jeruk', 9000, 'Jeruk peras'],
  ]],
  ['Salad & Bowl Sehat', 'Sehat', 'Kuningan, Jakarta', 4.8, 30, 10000, '🥗', [
    ['Chicken Caesar Salad', 38000, 'Ayam panggang + romaine'],
    ['Poke Bowl Salmon', 55000, 'Salmon, edamame, nasi sushi'],
    ['Quinoa Veggie Bowl', 42000, 'Quinoa + sayur panggang'],
    ['Smoothie Mangga', 25000, 'Mangga + yogurt'],
    ['Infused Water', 12000, 'Lemon + mint'],
    ['Granola Yogurt Cup', 28000, 'Granola madu + beri'],
  ]],
];

const PROMOS = [
  { code: 'HEMAT20', service: 'ride', percent: 20, max_discount: 15000, flat_discount: 0, min_spend: 15000, description_id: 'Diskon 20% perjalanan (maks Rp15.000)', description_en: '20% off rides (max Rp15,000)' },
  { code: 'MAKAN50', service: 'food', percent: 50, max_discount: 30000, flat_discount: 0, min_spend: 40000, description_id: 'Diskon 50% makanan (maks Rp30.000)', description_en: '50% off food (max Rp30,000)' },
  { code: 'GRATISONGKIR', service: 'food', percent: 0, max_discount: 0, flat_discount: -1, min_spend: 30000, description_id: 'Gratis ongkir makanan', description_en: 'Free food delivery' },
  { code: 'KIRIM10', service: 'send', percent: 10, max_discount: 10000, flat_discount: 0, min_spend: 20000, description_id: 'Diskon 10% kirim paket (maks Rp10.000)', description_en: '10% off parcel delivery (max Rp10,000)' },
];

module.exports = { PLACES, DRIVERS, COURIERS, RESTAURANTS, PROMOS };
