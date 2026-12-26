// Çevrimdışı destek: tek telefon modu internetsiz çalışsın diye dosyaları önbelleğe alır.
// Site dosyaları için önce ağ (güncel sürüm), sürümlü CDN dosyaları için önce önbellek.
const CACHE = 'larp-night-v4';
const CORE = [
  './', 'index.html', 'img/logo.svg', 'css/style.css', 'css/screen.css', 'icon.svg', 'manifest.webmanifest', 'config.js',
  'img/mask.png', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png', 'img/night.webp', 'img/cards.webp',
  'img/spy.webp', 'img/wolf.webp', 'img/clue.webp', 'img/tabu.webp', 'img/agents.webp', 'img/mime.webp',
  'img/fake.webp', 'img/herd.webp', 'img/fib.webp', 'img/who.webp', 'img/stock.webp', 'img/draw.webp',
  'img/quip.webp', 'img/clash.webp', 'img/wave.webp', 'img/bomb.webp', 'img/derby.webp',
  'img/truth.webp', 'img/city.webp', 'img/head.webp', 'img/s/truth.webp', 'img/s/city.webp', 'img/s/head.webp',
  'img/night-m.webp', 'img/s/spy.webp', 'img/s/wolf.webp', 'img/s/clue.webp', 'img/s/tabu.webp', 'img/s/agents.webp', 'img/s/mime.webp', 'img/s/fake.webp', 'img/s/herd.webp', 'img/s/fib.webp', 'img/s/who.webp', 'img/s/stock.webp', 'img/s/draw.webp', 'img/s/quip.webp', 'img/s/clash.webp', 'img/s/wave.webp', 'img/s/bomb.webp', 'img/s/derby.webp',
  'js/app.js', 'js/lib.js', 'js/ui.js', 'js/packs.js', 'js/settings.js',
  'js/core/util.js', 'js/core/room.js', 'js/core/client.js',
  'js/net/index.js', 'js/net/p2p.js', 'js/net/fb.js',
  'js/games/index.js', 'js/games/spy.js', 'js/games/clue.js', 'js/games/agents.js', 'js/games/common.js',
  'js/games/fib.js', 'js/games/who.js', 'js/games/bomb.js', 'js/games/derby.js', 'js/games/stock.js', 'js/games/draw.js',
  'js/games/wolf.js', 'js/games/mime.js', 'js/games/fake.js', 'js/games/herd.js', 'js/games/quip.js', 'js/games/clash.js', 'js/games/wave.js', 'js/games/tabu.js',
  'js/content/index.js', 'js/content/spy.js', 'js/content/clue.js', 'js/content/agents.js', 'js/content/fib.js', 'js/content/who.js', 'js/content/draw.js', 'js/content/stock.js', 'js/content/party.js', 'js/content/tabu.js', 'js/content/fresh.js',
  'js/content/city.js', 'js/content/demo.js', 'js/content/family.js', 'js/content/head.js', 'js/content/truth.js', 'js/core/avatar.js', 'js/core/badges.js', 'js/core/codec.js', 'js/core/evening.js', 'js/core/prefs.js', 'js/core/sound.js', 'js/extras.js', 'js/games/city.js', 'js/games/head.js', 'js/games/truth.js', 'js/i18n.js', 'js/en.js',
  'vendor/preact-htm.js', 'vendor/peerjs.min.js', 'vendor/qrcode.js',
];

self.addEventListener('install', (e) => {
  // dosyaları tek tek al: biri inmezse diğerleri yine önbelleğe girsin
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((f) => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Yalnız başarılı yanıtı sakla; 404/500 sayfası iyi kopyanın üstüne yazılmasın (yazı tipi CSS'i 'opaque' gelir)
const keep = (req, res) => {
  if (!res.ok && res.type !== 'opaque') return;
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
};
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cdn = /^fonts\.(googleapis|gstatic)\.com$/.test(url.host);
  if (url.origin !== location.origin && !cdn) return; // peerjs sunucusu, firebase vb. dokunma
  if (cdn) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      keep(req, res);
      return res;
    })));
    return;
  }
  // sunucu hata verirse (5xx) eldeki iyi kopyayı göster
  const old = () => caches.match(req, { ignoreSearch: true });
  e.respondWith(fetch(req).then(async (res) => {
    keep(req, res);
    return (res.status >= 500 && (await old())) || res;
  }).catch(async () => (await old()) || Response.error()));
});
