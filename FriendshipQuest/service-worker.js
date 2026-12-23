/* ==========================================================================
   FRIENDSHIP QUEST — Progressive Web App Service Worker
   Caches static UI assets only. Local account and progress data remains
   in browser localStorage.
   ========================================================================== */

const CACHE_NAME = 'friendship-quest-v5';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/dashboard.html',
  '/memory-match.html',
  '/dino-run.html',
  '/flappy-bird.html',
  '/sudoku.html',
  '/secret-letter.html',
  '/admin.html',
  '/css/style.css',
  '/css/login.css',
  '/css/dashboard.css',
  '/css/games.css',
  '/css/memory-match.css',
  '/css/dino-run.css',
  '/css/flappy-bird.css',
  '/css/sudoku.css',
  '/css/letter.css',
  '/css/admin.css',
  '/css/responsive.css',
  '/js/sound.js',
  '/js/storage.js',
  '/js/auth.js',
  '/js/progress.js',
  '/js/dashboard.js',
  '/js/memory-match.js',
  '/js/dino-run.js',
  '/js/flappy-bird.js',
  '/js/sudoku.js',
  '/js/secret-letter.js',
  '/js/admin.js',
  '/assets/icons/logo.svg',
  '/assets/icons/icon-192.png',
  '/assets/icons/icon-512.png',
  '/assets/cards/level-memory.svg',
  '/assets/cards/level-dino.svg',
  '/assets/cards/level-flappy.svg',
  '/assets/cards/level-sudoku.svg',
  '/assets/letters/envelope-seal.svg',
  '/assets/images/friendship-hero.jpg',
  '/manifest.json',
  '/friendq.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(STATIC_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never cache external services (fonts or CDNs)
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  // Network-first for HTML navigation so fresh deployments show immediately
  if (req.mode === 'navigate' || url.pathname.endsWith('.html')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req))
    );
    return;
  }

  // Cache-first for static styles, scripts, and artwork
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
