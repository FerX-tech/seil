// Primero la red, para tener siempre la última versión; si no hay conexión, la copia guardada.
// Al añadir archivos: inclúyelos en FILES y sube el número de CACHE.
const CACHE = 'seil-beta-2.0';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './css/juegos.css',
  './css/menu.css',
  './css/style.css',
  './css/world.css',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  './js/account.js',
  './js/app.js',
  './js/catalog.js',
  './js/cloud.js',
  './js/core.js',
  './js/data/anagramas.js',
  './js/data/grupos.js',
  './js/data/palabras.js',
  './js/data/textos.js',
  './js/data/trivia.js',
  './js/firebase-config.js',
  './js/flags.js',
  './js/games/anagrama.js',
  './js/games/cabos.js',
  './js/games/calculo.js',
  './js/games/cifrado.js',
  './js/games/codigo.js',
  './js/games/conexiones.js',
  './js/games/cronologia.js',
  './js/games/escollos.js',
  './js/games/intruso.js',
  './js/games/luces.js',
  './js/games/nonograma.js',
  './js/games/palabra.js',
  './js/games/parejas.js',
  './js/games/rapida.js',
  './js/games/secuencia.js',
  './js/games/sopa.js',
  './js/games/sudoku.js',
  './js/games/trivia.js',
  './js/pages.js',
  './js/privacy.js',
  './js/scene.js',
  './js/settings.js',
  './js/storm.js',
  './js/tutorial.js',
  './js/voyage.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('seil-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(e.request, { cache: 'no-cache' });
      if (res.ok) e.waitUntil(cache.put(e.request, res.clone()));
      return res;
    } catch (err) {
      const saved = await cache.match(e.request, { ignoreSearch: true });
      if (saved) return saved;
      throw err;
    }
  })());
});
