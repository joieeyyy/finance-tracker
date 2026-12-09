// Minimal service worker so the app can be installed. It doesn't cache anything,
// so every update you push shows up the next time the app opens.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
