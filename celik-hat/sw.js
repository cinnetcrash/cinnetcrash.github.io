// Çelik Hat — hizmet işçisi: oyunun bütün dosyalarını önbelleğe alır, böylece bağlantı olmadan da açılır.
// Yeni sürüm yayımlanırken VERSION değiştirilir; eski önbellek silinir.
const VERSION = 'celik-hat-v8';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/main.js', 'js/i18n.js', 'js/config.js', 'js/sim.js', 'js/vox.js', 'js/models.js', 'js/stack.js', 'js/ground.js', 'js/fx.js', 'js/render.js', 'js/ui.js', 'js/audio.js', 'js/music.js',
  'vendor/three/three.module.min.js', 'vendor/three/three.core.min.js',
  'fonts/jersey15-latin.woff2', 'fonts/jersey15-latin-ext.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('celik-hat-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Önce ağ (yeni sürüm hemen görünsün), ağ yoksa önbellek.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html')))
  );
});
