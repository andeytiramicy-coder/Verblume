const CACHE_NAME = 'verblume-offline-v6';
const CORE_ASSETS = [
  '/',
  '/manifest.json',
  '/static/style.css?v=39',
  '/static/state.js?v=39',
  '/static/theme.js?v=39',
  '/static/auth.js?v=39',
  '/static/feed.js?v=39',
  '/static/messenger.js?v=39',
  '/static/studio_editor.js?v=39',
  '/static/studio_manage.js?v=39',
  '/static/bloom.js?v=39',
  '/static/live.js?v=39',
  '/static/voice_ai.js?v=39',
  '/static/app.js?v=39'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  if (event.request.url.includes('/api/')) return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
