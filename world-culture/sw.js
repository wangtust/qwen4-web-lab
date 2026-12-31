/* sw.js —— 离线缓存：应用壳优先，章节与图片 stale-while-revalidate */
const CACHE = 'world-culture-v10';
const CORE = [
  './', './index.html', './css/style.css',
  './js/app.js', './js/catalog.js', './js/reader.js', './js/timeline.js',
  './js/gallery.js', './js/search.js', './js/atlas.js', './js/glossary.js',
  './js/about.js', './chapters/time.js', './chapters/calendar.js',
  './chapters/bread.js', './chapters/rubber.js',
  './chapters/indigo.js', './chapters/zhenghe.js',
  './chapters/horse.js', './chapters/wine.js'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // 导航请求：回落到应用壳
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(
    caches.match(req).then(hit => {
      const net = fetch(req).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});