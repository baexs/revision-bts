/* Service worker — Révision E4
   Stratégie : tout est mis en cache à l'installation (fonctionne 100 % hors connexion),
   puis « cache d'abord, mise à jour en arrière-plan ». Changer VERSION à chaque déploiement. */
const VERSION = 'e4-v1.2.0';
const ASSETS = [
  './', './index.html', './app.css', './app.js', './version.js', './changelog.json', './manifest.webmanifest',
  './icons/favicon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './data/t_uml.js', './data/t_sql.js', './data/t_ip.js', './data/t_proto.js', './data/t_wifi.js', './data/t_iot.js',
  './data/t_secu.js', './data/t_web.js', './data/t_prog.js', './data/t_bus.js', './data/t_phys.js',
  './data/t_sys.js', './data/ext_a.js', './data/ext_b.js', './data/ext_c.js', './data/ext_d.js', './data/ext_e.js', './data/blancs1.js', './data/blancs2.js', './data/blancs3.js', './data/quiz.js', './data/prio.js',
  './data/diagrams.js'
];

// Labo : scripts (petits, liés à la version) et moteurs lourds (Python, SQLite, Clang),
// téléchargés à la première utilisation seulement, puis gardés hors connexion.
// Le cache des moteurs NE dépend PAS de la version de l'appli : pas de nouveau
// téléchargement de ~110 Mo à chaque mise à jour (changer VENDOR si les moteurs changent).
const LAB = 'e4-lab-' + VERSION;
const VENDOR = 'e4-vendor-py314-sql117-clang22-wasi042';

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION && k !== LAB && k !== VENDOR).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

// Isolation « cross-origin » : permet la saisie clavier interactive (input(), cin) dans le Labo
// grâce à SharedArrayBuffer. Toutes les ressources de l'appli sont sur la même origine.
function isolate(res) {
  if (!res || res.status === 0 || res.type === 'opaque') return res;
  const h = new Headers(res.headers);
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  h.set('Cross-Origin-Embedder-Policy', 'require-corp');
  h.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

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
        .catch(() => caches.match('./index.html')).then(isolate)
    );
    e.waitUntil(update('./index.html'));
    return;
  }

  // Moteurs du Labo : cache d'abord (fichiers figés), sinon réseau puis mise en cache
  if (/\/vendor\//.test(url.pathname)) {
    e.respondWith(
      caches.open(VENDOR).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
        if (res && res.ok) c.put(req, res.clone());
        return res;
      }))).then(isolate)
    );
    return;
  }
  // Scripts du Labo : cache de la version courante, rafraîchi en arrière-plan
  if (/\/lab\//.test(url.pathname)) {
    e.respondWith(
      caches.open(LAB).then((c) => c.match(req).then((hit) => {
        const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
        return hit || net;
      })).then(isolate)
    );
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
    }).then(isolate)
  );
});

function update(path) {
  return fetch(path, { cache: 'no-cache' })
    .then((res) => res.ok ? caches.open(VERSION).then((c) => c.put(path, res)) : null)
    .catch(() => null);
}
