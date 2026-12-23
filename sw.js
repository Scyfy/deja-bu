// Déjà bu : service worker. Garde l'appli dans le téléphone pour qu'elle marche hors ligne.
const VERSION = '0.14.1';
const COQUILLE = 'deja-bu-coquille-' + VERSION;
const MOTEURS = 'deja-bu-moteurs-1'; // lecture d'étiquette : gros fichiers, gardés d'une version à l'autre
const FICHIERS = [
  './', './index.html', './app.css', './app.js', './db.js', './scanner.js', './ocr.js', './ia.js', './dictee.js', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './vendor/zxing/zxing-reader.js', './vendor/zxing/zxing_reader.wasm',
  './vendor/tesseract/tesseract.min.js', './vendor/tesseract/worker.min.js',
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(COQUILLE)
      .then(c => c.addAll(FICHIERS.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(cles => Promise.all(cles.filter(k => k !== COQUILLE && k !== MOTEURS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/vendor/tesseract/core/') || url.pathname.includes('/vendor/tesseract/lang/')) {
    e.respondWith(caches.open(MOTEURS).then(async c => {
      const trouve = await c.match(req, { ignoreSearch: true });
      if (trouve) return trouve;
      const rep = await fetch(req);
      if (rep.ok) c.put(req, rep.clone());
      return rep;
    }));
    return;
  }

  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match(req, { ignoreSearch: true })
        .then(r => r || caches.match('./index.html'))
        .then(r => r || fetch(req))
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req).then(rep => {
      if (rep.ok) { const copie = rep.clone(); caches.open(COQUILLE).then(c => c.put(req, copie)); }
      return rep;
    }))
  );
});
