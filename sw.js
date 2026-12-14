/* Shell cache for the installed app.
   Network first, always: when there is a connection the newest file wins, so a
   deploy lands immediately and nothing can go stale behind the cache. The cache
   only answers when the network does not, which is the case the bundled copy
   used to cover. It is registered only inside the installed shell, never in a
   browser tab, so the live site behaves exactly as it does today. */
const CACHE = 'wia-shell-v1';
const ASSETS = ['./', './index.html', './css/4-flow.css', './css/1-flow.css', './js/version.js', './js/9-6-app.js', './js/2-app.js'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (err) { return; }
  if (u.origin !== self.location.origin) return;   // the sync API is never cached
  e.respondWith(
    fetch(req).then(r => {
      if (r && r.ok) {
        const copy = r.clone();
        caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      }
      return r;
    }).catch(() => caches.match(req).then(hit => hit || caches.match('./index.html')))
  );
});
