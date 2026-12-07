/* Where I'm At — Flow. Network first, cache as a fallback. */
const V = 'flow-v3';

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('message', e => { try { if (e.data === 'SKIP_WAITING') self.skipWaiting(); } catch (err) {} });
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.location.origin)) return;
  e.respondWith(
    fetch(r)
      .then(res => {
        if (res && res.status === 200) {
          const c = res.clone();
          caches.open(V).then(ca => ca.put(r, c)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(r).then(hit => hit || caches.match('index.html')))
  );
});
