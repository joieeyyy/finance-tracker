// Service worker: makes the app installable and shows bill reminder notifications.
// It doesn't cache anything, so every update you push shows up the next time the app opens.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Finance tracker', {
    body: d.body || '',
    icon: '/api/icon?s=192',
    badge: '/api/icon?s=192',
    tag: d.tag || 'bills',
    data: { url: d.url || '/#bills' },
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || '/#bills';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) { if ('focus' in c) { c.postMessage({ goto: 'bills' }); return c.focus(); } }
    return self.clients.openWindow(url);
  }));
});
