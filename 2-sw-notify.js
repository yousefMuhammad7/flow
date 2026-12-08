/* Flow - notification-only service worker.
   It has no fetch handler on purpose: it never caches and never serves a file,
   so the app keeps loading straight from the network and deploys stay fresh. */
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(self.clients.claim()); });
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { try { return await c.focus(); } catch (err) {} } }
    return self.clients.openWindow('./');
  })());
});

self.addEventListener('push', e => {
  e.waitUntil(self.registration.showNotification('Nothing logged today', {
    body: 'A small block now beats a blank day. Even 10 minutes counts.',
    tag: 'flow-evening',
    renotify: true,
    icon: 'assets/duck/duck-tired.webp',
    badge: 'assets/duck/duck-tired.webp'
  }));
});
