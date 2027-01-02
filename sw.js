/* Service worker — Révision E4
   Mises à jour ATOMIQUES : chaque version a son propre cache (nom dérivé de VERSION).
   - installation : tous les fichiers de la version sont téléchargés d'un coup, en
     contournant le cache HTTP (cache: 'reload'), puis le nouveau worker prend la main
     immédiatement (skipWaiting + clients.claim) et la page se recharge ;
   - jamais de mise à jour « fichier par fichier » en arrière-plan : une version ne peut
     plus mélanger l'ancien app.js avec le nouveau version.js ;
   - activation : suppression des anciens caches, sauf celui des moteurs du Labo.
   VERSION est réécrit par scripts/sync-version.js (ne pas modifier à la main). */
const VERSION = 'e4-v3.4.0';
const ASSETS = [
  './', './index.html', './app.css', './app.js', './version.js', './changelog.json', './manifest.webmanifest',
  './fonts/barlow-400.woff2', './fonts/barlow-600.woff2', './fonts/jetbrains-mono-400.woff2', './fonts/jetbrains-mono-700.woff2',
  './icons/favicon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-192.png', './icons/icon-maskable-512.png', './icons/apple-touch-icon.png',
  './data/t_uml.js', './data/t_sql.js', './data/t_ip.js', './data/t_proto.js', './data/t_wifi.js', './data/t_iot.js',
  './data/t_secu.js', './data/t_web.js', './data/t_prog.js', './data/t_bus.js', './data/t_phys.js',
  './data/t_sys.js', './data/ext_a.js', './data/ext_b.js', './data/ext_c.js', './data/ext_d.js', './data/ext_e.js', './data/t_phys2.js', './data/blancs1.js', './data/blancs2.js', './data/blancs3.js', './data/baremes.js', './data/quiz.js', './data/prio.js',
  './data/diagrams.js', './data/planner.js', './data/quickref.js', './data/quick.js', './data/coach.js', './data/reseau.js', './data/schemas.js',
  './data/ep_meta.js', './data/ep_math.js', './data/ep_gen.js', './data/ep_eng.js', './data/ep_oral.js','./data/ep_moral.js','./data/ep_msujet.js','./data/ep_cge.js', './math.js',
  './vendor/katex/katex.min.js', './vendor/supabase/supabase.js', './sync-config.js', './sync-core.js', './sync-cloud.js', './welcome.js', './ui.js', './schemas.js', './reseau/reseau.js', './reseau/rendu.js', './reseau/secrets.js', './reseau/fixe.js', './reseau/salle-large.webp', './reseau/salle-haute.webp', './reseau/salle.js', './reseau/lumiere.js', './reseau/plan.js', './vendor/katex/katex.min.css',
  './vendor/katex/fonts/KaTeX_AMS-Regular.woff2', './vendor/katex/fonts/KaTeX_Caligraphic-Bold.woff2', './vendor/katex/fonts/KaTeX_Caligraphic-Regular.woff2', './vendor/katex/fonts/KaTeX_Fraktur-Bold.woff2', './vendor/katex/fonts/KaTeX_Fraktur-Regular.woff2', './vendor/katex/fonts/KaTeX_Main-Bold.woff2', './vendor/katex/fonts/KaTeX_Main-BoldItalic.woff2', './vendor/katex/fonts/KaTeX_Main-Italic.woff2', './vendor/katex/fonts/KaTeX_Main-Regular.woff2', './vendor/katex/fonts/KaTeX_Math-BoldItalic.woff2', './vendor/katex/fonts/KaTeX_Math-Italic.woff2', './vendor/katex/fonts/KaTeX_SansSerif-Bold.woff2', './vendor/katex/fonts/KaTeX_SansSerif-Italic.woff2', './vendor/katex/fonts/KaTeX_SansSerif-Regular.woff2', './vendor/katex/fonts/KaTeX_Script-Regular.woff2', './vendor/katex/fonts/KaTeX_Size1-Regular.woff2', './vendor/katex/fonts/KaTeX_Size2-Regular.woff2', './vendor/katex/fonts/KaTeX_Size3-Regular.woff2', './vendor/katex/fonts/KaTeX_Size4-Regular.woff2', './vendor/katex/fonts/KaTeX_Typewriter-Regular.woff2'
];

// Labo : scripts liés à la version (cache LAB) et moteurs lourds (Python, SQLite, Clang),
// téléchargés à la première utilisation puis gardés hors connexion. Le cache des moteurs
// NE dépend PAS de la version de l'appli : pas de nouveau téléchargement de ~110 Mo à chaque
// mise à jour (changer VENDOR uniquement si les moteurs changent).
const LAB = 'e4-lab-' + VERSION;
const VENDOR = 'e4-vendor-py314-sql117-clang22-wasi042';
const KEEP = [VERSION, LAB, VENDOR];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION)
      .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
      .then(carryLab)
      .then(garderTrois)
      .then(() => self.skipWaiting())
  );
});

// Moteur 3D du réseau : gardé avec les moteurs du Labo, téléchargé une seule fois (le nom du fichier porte sa version).
// Ainsi la salle s'ouvre hors connexion même si on ne l'avait jamais visitée. Un échec ne bloque pas la mise à jour.
const TROIS = './vendor/three/three-188.js';
function garderTrois() { return caches.open(VENDOR).then((c) => c.match(TROIS).then((hit) => hit || c.add(new Request(TROIS, { cache: 'reload' })))).catch(() => null); }

// Les scripts du Labo déjà utilisés avec l'ancienne version sont retéléchargés (nouvelle version)
// dans le nouveau cache : le Labo reste utilisable hors connexion juste après une mise à jour.
// Rien n'est téléchargé pour qui n'a jamais ouvert le Labo. Une erreur ne bloque pas la mise à jour.
function carryLab() {
  return caches.keys().then((keys) => {
    const old = keys.filter((k) => /^e4-lab-/.test(k) && k !== LAB);
    if (!old.length) return null;
    return Promise.all(old.map((k) => caches.open(k).then((c) => c.keys()))).then((lists) => {
      const paths = new Set();
      for (const list of lists) for (const r of list) paths.add(new URL(r.url).pathname);
      return caches.open(LAB).then((c) => Promise.all([...paths].map((p) =>
        fetch(p, { cache: 'reload' }).then((res) => (res.ok ? c.put(p, res) : null)).catch(() => null))));
    });
  }).catch(() => null);
}

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => KEEP.indexOf(k) < 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// compatibilité avec les anciennes pages qui demandent l'activation à la main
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
// lecture dans UN cache précis (jamais caches.match global, qui pourrait trouver un ancien cache)
function fromCache(name, req, ignoreSearch) {
  return caches.open(name).then((c) => c.match(req, { ignoreSearch }).then((hit) => {
    if (hit) return hit;
    return fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok && res.type === 'basic') c.put(req, res.clone());
      return res;
    });
  }));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (/\/sw\.js$/.test(url.pathname)) return;

  // Navigation : l'application de CETTE version (même hors connexion)
  if (req.mode === 'navigate') {
    // Autres pages du site (ex : revision-un-fichier.html) : réseau, sinon l'application
    if (!/\/(index\.html)?$/.test(url.pathname)) {
      e.respondWith(fetch(req).catch(() => caches.open(VERSION).then((c) => c.match('./index.html'))));
      return;
    }
    e.respondWith(
      caches.open(VERSION).then((c) => c.match('./index.html'))
        .then((hit) => hit || fetch(req))
        .catch(() => caches.open(VERSION).then((c) => c.match('./index.html')))
        .then(isolate)
    );
    return;
  }
  // Moteurs du Labo : fichiers figés, cache d'abord
  if (/\/vendor\//.test(url.pathname)) { e.respondWith(fromCache(VENDOR, req, true).then(isolate)); return; }
  // Scripts du Labo : cache de la version courante
  if (/\/lab\//.test(url.pathname)) { e.respondWith(fromCache(LAB, req, true).then(isolate)); return; }
  // Ressources de l'appli : cache de la version courante (le ?v= ne sert qu'au cache HTTP)
  e.respondWith(fromCache(VERSION, req, true).then(isolate).catch(() => Response.error()));
});
