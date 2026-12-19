/* Service worker LOOKA.
   Задача скромная и честная: открыть сайт, даже если связи нет, и не мешать обновлениям.
   Стратегия — «сеть вперёд, кэш в запас»: всегда берём свежую страницу, а если
   сети нет, отдаём последнюю сохранённую. Так человек никогда не увидит старую
   версию при живом интернете. */
const CACHE = 'looka-v6';  /* менять при релизах: старый кэш удалится при активации */
const SHELL = ['./', './index.html', './style/', './style/index.html', './manifest.json', './icon-192.png', './icon-512.png', './img/aero-bg-720.jpg'];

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
  if (req.method !== 'GET') return;                       /* запросы к ИИ и аккаунту не трогаем */
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;             /* чужие домены — мимо кэша */
  if (url.pathname.indexOf('/ai') >= 0) return;
  /* Саму страницу всегда сверяем с сервером (cache: no-cache — это «спроси, не
     изменилось ли», а не «скачай заново»): иначе браузер и приложение до 10 минут
     показывали прошлую версию сайта после обновления. */
  /* Скрипты и стили с ?v=<хеш> не меняются никогда: при правке файла меняется сам адрес.
     Поэтому их берём сразу из кэша, без похода в сеть. Повторное открытие сайта
     не ждёт сервер (а он в России бывает медленным), страница сверяется как раньше. */
  if (url.searchParams.has('v') && /\.(js|css)$/.test(url.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok) {
        c.put(req, r.clone()).catch(()=>{});
        /* прошлые версии того же файла больше не нужны */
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
      const path = url.pathname;
      if (path.indexOf('/style') === 0) return caches.match('/style/index.html').then(hit => hit || caches.match('/style/'));
      return caches.match('/index.html').then(hit => hit || caches.match('./index.html'));
    }))
  );
});
