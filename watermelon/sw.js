// Gets the newest files when online, and falls back to the saved copy when offline or on a slow connection.
const CACHE_NAME = 'watermelon';
const SLOW_NETWORK_MS = 3000;
const FILES = [
  './',
  'style.css',
  'manifest.webmanifest',
  'vendor/matter.min.js',
  'src/main.js',
  'src/fruits.js',
  'src/fruitArt.js',
  'src/game.js',
  'src/renderer.js',
  'src/sound.js',
  'src/storage.js',
  'src/personal.js',
  'fonts/atkinson-hyperlegible-next-latin-600-normal.woff2',
  'fonts/atkinson-hyperlegible-next-latin-800-normal.woff2',
  'icons/icon-192.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const fresh = fetchAndSave(event.request);
  event.waitUntil(fresh.catch(() => {}));
  event.respondWith(freshOrSaved(event.request, fresh));
});

async function fetchAndSave(request) {
  const response = await fetch(request, { cache: 'no-cache' });
  if (response.ok) {
    const cache = await caches.open(CACHE_NAME);
    await cache.put(request, response.clone());
  }
  return response;
}

async function freshOrSaved(request, fresh) {
  const saved = await caches.match(request, { ignoreSearch: true });
  if (!saved) return fresh;

  const savedAfterDelay = new Promise((resolve) => setTimeout(resolve, SLOW_NETWORK_MS, saved));
  return Promise.race([fresh.catch(() => saved), savedAfterDelay]);
}
