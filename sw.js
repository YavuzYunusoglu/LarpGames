// Çevrimdışı destek: tek telefon modu internetsiz çalışsın diye dosyaları önbelleğe alır.
// Site dosyaları için önce ağ (güncel sürüm), sürümlü CDN dosyaları için önce önbellek.
const CACHE = 'larp-night-v2';
const CORE = [
  './', 'index.html', 'img/logo.svg', 'css/style.css', 'css/screen.css', 'icon.svg', 'manifest.webmanifest', 'config.js',
  'img/mask.png', 'img/icon-180.png', 'img/icon-192.png', 'img/icon-512.png', 'img/night.webp', 'img/cards.webp',
  'img/spy.webp', 'img/wolf.webp', 'img/clue.webp', 'img/tabu.webp', 'img/agents.webp', 'img/mime.webp',
  'img/fake.webp', 'img/herd.webp', 'img/fib.webp', 'img/who.webp', 'img/stock.webp', 'img/draw.webp',
  'img/quip.webp', 'img/clash.webp', 'img/wave.webp', 'img/bomb.webp', 'img/derby.webp',
  'js/app.js', 'js/lib.js', 'js/ui.js', 'js/packs.js', 'js/settings.js',
  'js/core/util.js', 'js/core/room.js', 'js/core/client.js',
  'js/net/index.js', 'js/net/p2p.js',
  'js/games/index.js', 'js/games/spy.js', 'js/games/clue.js', 'js/games/agents.js', 'js/games/common.js',
  'js/games/fib.js', 'js/games/who.js', 'js/games/bomb.js', 'js/games/derby.js', 'js/games/stock.js', 'js/games/draw.js',
  'js/games/wolf.js', 'js/games/mime.js', 'js/games/fake.js', 'js/games/herd.js', 'js/games/quip.js', 'js/games/clash.js', 'js/games/wave.js', 'js/games/tabu.js',
  'js/content/index.js', 'js/content/spy.js', 'js/content/clue.js', 'js/content/agents.js', 'js/content/fib.js', 'js/content/who.js', 'js/content/draw.js', 'js/content/stock.js', 'js/content/party.js', 'js/content/tabu.js', 'js/content/fresh.js',
  'https://unpkg.com/htm@3.1.1/preact/standalone.module.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('larp-night-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const cdn = /unpkg\.com|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  if (url.origin !== location.origin && !cdn) return; // peerjs sunucusu, firebase vb. dokunma
  if (cdn) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req).then((res) => {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
