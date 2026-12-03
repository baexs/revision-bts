/* Service worker — Révision E4
   Stratégie : tout est mis en cache à l'installation (fonctionne 100 % hors connexion),
   puis « cache d'abord, mise à jour en arrière-plan ». Changer VERSION à chaque déploiement. */
const VERSION = 'e4-v1.1.0';
const ASSETS = [
  './', './index.html', './app.css', './app.js', './version.js', './changelog.json', './manifest.webmanifest',
  './icons/favicon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './data/t_uml.js', './data/t_sql.js', './data/t_ip.js', './data/t_proto.js', './data/t_wifi.js', './data/t_iot.js',
  './data/t_secu.js', './data/t_web.js', './data/t_prog.js', './data/t_bus.js', './data/t_phys.js',
  './data/t_sys.js', './data/ext_a.js', './data/ext_b.js', './data/ext_c.js', './data/ext_d.js', './data/ext_e.js', './data/blancs1.js', './data/blancs2.js', './data/blancs3.js', './data/quiz.js', './data/prio.js',
  './data/diagrams.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Navigation : toujours servir l'application (même hors connexion)
  if (req.mode === 'navigate') {
    // Autres pages du site (ex : revision-un-fichier.html) : réseau, sinon l'application
    if (!/\/(index\.html)?$/.test(url.pathname)) {
      e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
      return;
    }
    e.respondWith(
      caches.match('./index.html').then((hit) => hit || fetch(req))
        .catch(() => caches.match('./index.html'))
    );
    e.waitUntil(update('./index.html'));
    return;
  }

  // Ressources : cache d'abord, rafraîchissement en arrière-plan
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});

function update(path) {
  return fetch(path, { cache: 'no-cache' })
    .then((res) => res.ok ? caches.open(VERSION).then((c) => c.put(path, res)) : null)
    .catch(() => null);
}
