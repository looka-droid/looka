/* Service worker Looka.
   Сеть вперёд, кэш в запас. Офлайн открываются главная, фразы, Core и Style. */
const CACHE = 'looka-travel-v3';
const SHELL = [
  '/',
  '/index.html',
  '/css/travel.css',
  '/js/travel-data.js',
  '/js/travel-app.js',
  '/js/travel-fx.js',
  '/js/travel-landing.js',
  '/travel/offline.html',
  '/core/',
  '/core/index.html',
  '/style/',
  '/style/index.html',
  '/manifest.json',
  '/favicon.ico',
  '/icon-120.png',
  '/icon-192.png',
  '/icon-512.png',
  '/apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()).catch(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.indexOf('/ai') >= 0) return;
  if (url.searchParams.has('v') && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) {
        c.put(req, r.clone()).catch(()=>{});
        c.keys().then(ks => ks.forEach(k => { const u = new URL(k.url); if (u.pathname === url.pathname && u.search !== url.search) c.delete(k); })).catch(()=>{});
      }
      return r;
    }))).catch(() => fetch(req)));
    return;
  }
  const fresh = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  e.respondWith(
    fetch(fresh ? new Request(req, { cache: 'no-cache' }) : req)
      .then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(()=>{}); return r; })
      .catch(() => caches.match(req).then(r => {
        if (r) return r;
        if (url.pathname.indexOf('/style') === 0) return caches.match('/style/index.html');
        if (url.pathname.indexOf('/core') === 0) return caches.match('/core/index.html');
        if (url.pathname.indexOf('/travel') === 0) return caches.match('/travel/offline.html');
        return caches.match('/index.html');
      }))
  );
});
