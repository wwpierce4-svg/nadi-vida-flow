// Offline support: cache the app shell, serve it when there is no network.
const CACHE = 'nv-flow-v8';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'content.js', 'store.js', 'cycle.js', 'game.js', 'match.js', 'social.js', 'art/berry.webp', 'art/leaf.webp', 'art/citrus.webp', 'art/pom.webp', 'art/grain.webp', 'art/dew.webp', 'art/bloom.webp', 'art/garden.webp', 'art/basket.webp', 'art/flow.webp', 'art/welcome.webp', 'art/cardback.webp', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && new URL(e.request.url).origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match('index.html'))));
});
