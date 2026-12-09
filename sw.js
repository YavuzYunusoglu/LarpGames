// Çevrimdışı destek: tek telefon modu internetsiz çalışsın diye dosyaları önbelleğe alır.
// Site dosyaları için önce ağ (güncel sürüm), sürümlü CDN dosyaları için önce önbellek.
const CACHE = 'larrp-v1';
const CORE = [
  './', 'index.html', 'css/style.css', 'icon.svg', 'manifest.webmanifest', 'config.js',
  'js/app.js', 'js/lib.js', 'js/ui.js', 'js/packs.js', 'js/settings.js',
  'js/core/util.js', 'js/core/room.js', 'js/core/client.js',
  'js/net/index.js', 'js/net/p2p.js',
  'js/games/index.js', 'js/games/spy.js', 'js/games/clue.js', 'js/games/agents.js',
  'js/content/index.js', 'js/content/spy.js', 'js/content/clue.js', 'js/content/agents.js',
  'https://unpkg.com/htm@3.1.1/preact/standalone.module.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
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
