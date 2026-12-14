'use strict';

const CACHE = 'jam3iya-v43';
const V = 'v43';
const ASSETS = [
  './?v=' + V,
  './index.html?v=' + V,
  './styles.css?v=' + V,
  './app.js?v=' + V,
  './manifest.webmanifest?v=' + V,
  './icons/icon-192.png?v=' + V,
  './icons/icon-512.png?v=' + V,
  './icons/icon-maskable-512.png?v=' + V,
  './icons/apple-touch-icon.png?v=' + V,
  './fonts/amiri-quran-arabic.woff2?v=' + V,
  './fonts/amiri-arabic.woff2?v=' + V
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE)
      .then(function (cache) { return cache.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys()
      .then(function (keys) {
        return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
      })
      .then(function () { return self.clients.claim(); })
  );
});

// cache-first with a background refresh, so the app opens offline and
// picks up a new deploy on the next launch
self.addEventListener('fetch', function (event) {
  const request = event.request;
  if (request.method !== 'GET') return;

  let url;
  try { url = new URL(request.url); } catch (e) { return; }
  if (url.origin !== self.location.origin) return;

  const isNavigation = request.mode === 'navigate';
  const cacheKey = isNavigation ? './index.html' : request;

  event.respondWith(
    caches.open(CACHE).then(function (cache) {
      // navigation looks for the cached shell whatever the query string;
      // assets must match exactly so a new version can never mix with an old one
      const hit = isNavigation
        ? cache.match(cacheKey, { ignoreSearch: true })
        : cache.match(request);
      return hit.then(function (cached) {
        const network = fetch(request).then(function (res) {
          if (res && res.ok && res.type === 'basic') cache.put(cacheKey, res.clone());
          return res;
        }).catch(function () { return null; });

        if (cached) {
          network.catch(function () {});
          return cached;
        }
        return network.then(function (res) {
          return res || cache.match('./index.html') || Response.error();
        });
      });
    })
  );
});
