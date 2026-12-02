/* Service worker: офлайн-оболочка + кэш последних загруженных служб.
   Пути относительные — работает и в корне домена, и в подпапке (GitHub Pages). */
const VERSION = 'v43-fullscreen-panels';
const SHELL_CACHE = `bogosluzheniya-shell-${VERSION}`;
const DATA_CACHE = `bogosluzheniya-data-${VERSION}`;
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('bogosluzheniya-') && key !== SHELL_CACHE && key !== DATA_CACHE)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, cacheName, fallback) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallback) {
      const shell = await caches.open(SHELL_CACHE);
      const page = await shell.match('./index.html');
      if (page) return page;
    }
    throw err;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
  return response;
}

/* Проксируемые тексты: и «свой» путь /azbyka/*, и внешние прокси-базы. */
const PROXY_HOSTS = ["api.allorigins.win", "api.codetabs.com"];

function isDataRequest(url, isOwn) {
  if (isOwn) return url.pathname.includes("/azbyka/");
  if (!PROXY_HOSTS.includes(url.hostname)) return false;
  return url.pathname.includes("/raw") || url.pathname.includes("/v1/proxy");
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  const isOwn = url.origin === self.location.origin;
  const isData = isDataRequest(url, isOwn);

  if (!isOwn && !isData) return;

  if (isData) {
    // Тексты служб: свежая версия из сети, офлайн — последняя сохранённая.
    event.respondWith(networkFirst(req, DATA_CACHE));
    return;
  }

  if (req.mode === 'navigate') {
    // Любая страница приложения: сеть → кэш → офлайн-оболочка.
    event.respondWith(networkFirst(req, SHELL_CACHE, true));
    return;
  }

  event.respondWith(cacheFirst(req, SHELL_CACHE));
});
