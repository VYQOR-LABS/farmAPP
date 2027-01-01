const CACHE_PREFIX = 'mavuno-shell-';
const BUILD_VERSION = new URL(self.location.href).searchParams.get('v') || 'unversioned';
const CACHE = `${CACHE_PREFIX}${BUILD_VERSION}`;
const OFFLINE_URL = '/offline.html';
const LEGACY_CACHE = 'payassure-v1';
const ICONS = [
  '/icons/favicon.ico',
  '/icons/favicon.png',
  '/icons/apple-touch-icon.png',
  '/icons/mavuno-192x192.png',
  '/icons/mavuno-512x512.png',
  '/icons/mavuno-maskable-192x192.png',
  '/icons/mavuno-maskable-512x512.png',
];

function isStaticAsset(pathname) {
  const isIcon = pathname.startsWith('/icons/')
    && /\.(?:ico|png|svg)$/i.test(pathname);
  const isNextAsset = pathname.startsWith('/_next/static/')
    && /\.(?:css|js|otf|ttf|woff2?)$/i.test(pathname);

  return isIcon || isNextAsset;
}

function isSensitiveRoute(pathname) {
  return /^\/(?:api|auth|session|sessions|payment|payments|webhook|events|owner|driver|sacco|login|register|forgot-password|reset-password|change-password)(?:\/|$)/i.test(pathname);
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll([OFFLINE_URL, ...ICONS]);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key !== CACHE && (key.startsWith(CACHE_PREFIX) || key === LEGACY_CACHE))
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== 'GET' || url.origin !== self.location.origin || isSensitiveRoute(url.pathname)) return;

  if (isStaticAsset(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
      return response;
    })());
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(async () => {
      const cache = await caches.open(CACHE);
      return await cache.match(OFFLINE_URL) ?? Response.error();
    }));
  }
});
