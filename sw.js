const CACHE_NAME = 'icmr-sts-v29';
const LOCAL_ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './questionnaire-data.js',
  './manifest.json',
  './logo.png',
  './icon-192.png',
  './icon-512.png'
];

const CDN_ASSETS = [
  'https://cdn.jsdelivr.net/npm/dexie@3.2.4/dist/dexie.min.js',
  'https://cdn.sheetjs.com/xlsx-0.20.1/package/dist/xlsx.full.min.js',
  'https://cdn.jsdelivr.net/npm/chart.js',
  'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js',
  'https://cdn.jsdelivr.net/npm/jspdf-autotable@3.8.2/dist/jspdf.plugin.autotable.min.js',
  'https://www.gstatic.com/firebasejs/10.11.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.11.0/firebase-firestore-compat.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Poppins:wght@700;800;900&display=swap'
];

const STATIC_CDN_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'cdn.sheetjs.com',
  'www.gstatic.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
]);

function fetchWithTimeout(request, timeoutMs = 4000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer));
}

// Install: cache all local assets reliably, and best-effort cache CDN libraries individually
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(
      LOCAL_ASSETS.map(url => cache.add(url).catch(err => console.warn('Local cache skip:', url, err)))
    );
    await Promise.allSettled(
      CDN_ASSETS.map(async url => {
        try {
          const resp = await fetch(url, { mode: 'cors' });
          if (resp && (resp.ok || resp.type === 'opaque')) {
            await cache.put(url, resp);
          }
        } catch (err) {
          console.warn('CDN cache skip:', url, err);
        }
      })
    );
    await self.skipWaiting();
  })());
});

// Activate: delete old caches and claim all clients immediately
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Fetch: NETWORK-FIRST (with timeout) for local app files, CACHE-FIRST for static CDN libraries
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  const isAppFile = url.origin === self.location.origin;

  if (isAppFile) {
    event.respondWith(
      fetchWithTimeout(event.request, 4000)
        .then(response => {
          if (response && response.status === 200) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request, { ignoreSearch: true }).then(cached => {
            if (cached) return cached;
            if (event.request.mode === 'navigate' || event.request.destination === 'document') {
              return caches.match('./index.html', { ignoreSearch: true }).then(doc => doc || caches.match('./'));
            }
            return new Response('', { status: 503 });
          });
        })
    );
    return;
  }

  if (STATIC_CDN_HOSTS.has(url.hostname)) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request)
          .then(response => {
            if (response && (response.status === 200 || response.type === 'opaque')) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
            }
            return response;
          })
          .catch(() => new Response('', { status: 503 }));
      })
    );
  }
});
