/*
 * SERVICE WORKER · GoGoBar come app (lo registra risorse/js/app.js)
 *
 * Non tiene in cache il sito, apposta: pagine, giochi e musica arrivano sempre dalla rete,
 * così nessuno resta su una versione vecchia. L'unica cosa salvata è offline.html,
 * che si vede quando manca la linea. Se cambi offline.html alza il numero di CACHE.
 */
var CACHE = 'gogobar-offline-1';
var OFFLINE = new URL('offline.html', self.registration.scope).href;

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.add(new Request(OFFLINE, { cache: 'reload' }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.map(function (n) {
      if (n.indexOf('gogobar-offline-') === 0 && n !== CACHE) return caches.delete(n);
    }));
  }).then(function () {
    // la pagina parte senza aspettare che si svegli il service worker
    if (self.registration.navigationPreload) return self.registration.navigationPreload.enable();
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.mode !== 'navigate') return;             // tutto il resto va dritto alla rete
  e.respondWith(Promise.resolve(e.preloadResponse).then(function (r) {
    return r || fetch(e.request);
  }).catch(function () {
    return caches.match(OFFLINE).then(function (r) { return r || Response.error(); });
  }));
});
