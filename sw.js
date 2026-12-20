// Offline support: cache the app shell, serve it when there is no network.
const CACHE = 'nv-flow-v22';
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'content.js', 'store.js', 'cycle.js', 'game.js', 'match.js', 'stack.js', 'glow.js', 'social.js', 'art/recipes/beetdip.webp', 'art/recipes/chickpeas.webp', 'art/recipes/datebites.webp', 'art/recipes/hotpot.webp', 'art/recipes/kraut.webp', 'art/recipes/lk-cucumber.webp', 'art/recipes/lk-goddess.webp', 'art/recipes/lk-hotchoc.webp', 'art/recipes/lk-tomato.webp', 'art/recipes/misobowl.webp', 'art/recipes/oats.webp', 'art/recipes/peabowl.webp', 'art/recipes/smoothie.webp', 'art/recipes/tonic.webp', 'art/headers/follicular.webp', 'art/headers/luteal.webp', 'art/headers/menstrual.webp', 'art/headers/ovulatory.webp', 'art/berry.webp', 'art/leaf.webp', 'art/citrus.webp', 'art/pom.webp', 'art/grain.webp', 'art/dew.webp', 'art/bloom.webp', 'art/garden.webp', 'art/basket.webp', 'art/flow.webp', 'art/welcome.webp', 'art/cardback.webp', 'manifest.webmanifest', 'favicon.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'art/logo.webp', 'art/logo-mark.webp', 'art/deco/wash-tr.webp', 'art/deco/wash-bl.webp', 'art/deco/sprig.svg', 'art/deco/lotus-line.svg', 'art/deco/c-tl.svg', 'art/deco/c-tr.svg', 'art/deco/c-bl.svg', 'art/deco/c-br.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
// Code and pages: network first, so testers always get the newest build; the cache covers offline.
// Images: cache first, they rarely change.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const save = res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return res; };
  const isAsset = /\.(webp|png|svg|jpg)$/.test(url.pathname);
  e.respondWith(isAsset
    ? caches.match(e.request).then(hit => hit || fetch(e.request).then(save))
    : fetch(e.request).then(save).catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html'))));
});
