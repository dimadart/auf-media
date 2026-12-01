// Старая админка ставила этот service worker. Новая лёгкая админка его не использует:
// он удаляет себя, чтобы ничего не мешало.
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(self.registration.unregister().then(function () { return self.clients.matchAll(); }).then(function (list) {
    list.forEach(function (c) { if (c.navigate) c.navigate(c.url); });
  }));
});
