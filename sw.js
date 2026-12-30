/* Service Worker: speichert die App-Dateien, damit sie im Laden auch ohne Netz startet.
   Bei jeder Änderung an den App-Dateien VERSION hochzählen, sonst sieht das Handy die alte Fassung. */
const VERSION = 'menuplan-v1.7.2';
const FILES = [
  './', './index.html', './styles.css', './data.js', './logic.js', './app.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); })); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// Zuerst Netz (damit Updates ankommen), ohne Netz aus dem Speicher.
// Eigene Dateien immer beim Server nachfragen («no-cache»): GitHub Pages erlaubt sonst 10 Minuten
// Zwischenspeicher, und ein Update käme erst verspätet an.
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === self.location.origin;
  const net = own ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(e.request);
  e.respondWith(
    net.then(function (res) {
      const copy = res.clone();
      caches.open(VERSION).then(function (c) { return c.put(e.request, copy); }).catch(function () { /* nicht speicherbar */ });
      return res;
    }).catch(function () {
      return caches.match(e.request, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    })
  );
});
