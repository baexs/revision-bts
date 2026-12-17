// Connexion depuis l'appli ajoutée à l'écran d'accueil d'un iPhone (PWA « standalone »).
// Faux navigateur + faux client Supabase : on vérifie l'ordre des opérations, sans réseau.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const CORE = fs.readFileSync(path.join(root, 'sync-core.js'), 'utf8');
const CLOUD = fs.readFileSync(path.join(root, 'sync-cloud.js'), 'utf8');
const CFG = JSON.parse(fs.readFileSync(path.join(root, 'sync-config.js'), 'utf8').match(/SYNC_CONFIG\s*=\s*(\{[\s\S]*?\});/)[1]);
const AUTH_URL = 'https://projet.supabase.co/auth/v1/authorize?provider=google&code_challenge=x&code_challenge_method=s256';

function browser({ href, standalone, popupBlocked, initError, store, session }) {
  const u = new URL(href);
  const log = { opened: [], oauth: [], replaced: [], closed: 0, toasts: [], waits: [], appended: [], events: [] };
  const mem = store || {};
  const popup = { location: { href: 'about:blank' }, closed: false, close() { this.closed = true; } };
  const fakeClient = {
    auth: {
      onAuthStateChange() {},
      signOut: () => { log.events.push('signOut'); return Promise.resolve({ error: null }); },
      signInWithOAuth: (a) => { log.events.push('signIn'); log.oauth.push(JSON.parse(JSON.stringify(a))); return Promise.resolve({ data: { url: AUTH_URL }, error: null }); },
      initialize: () => Promise.resolve(initError ? { error: initError } : { error: null }),
      getSession: () => Promise.resolve({ data: { session: session ? { user: { id: 'u1' } } : null } }),
    },
  };
  const loc = { origin: u.origin, pathname: u.pathname, search: u.search, hash: u.hash, protocol: u.protocol, href };
  const win = {
    SYNC_CONFIG: CFG, navigator: { standalone: !!standalone },
    supabase: { createClient: () => fakeClient },
    open: (url, target) => { log.events.push('open'); log.opened.push([url, target]); return popupBlocked ? null : popup; },
    close: () => { log.closed++; },
    addEventListener() {},
  };
  const el = () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, textContent: '' });
  const ctx = {
    window: win, location: loc, navigator: win.navigator, console, URL, URLSearchParams, setTimeout: (fn) => fn(), clearTimeout() {}, atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    localStorage: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } },
    history: { state: null, replaceState: (_s, _t, url) => { log.replaced.push(url); loc.search = ''; } },
    document: { addEventListener() {}, createElement: el, body: { appendChild: (x) => log.appended.push(x) }, visibilityState: 'visible' },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ external: { google: true, github: true } }) }),
  };
  win.close = () => { log.closed++; };
  vm.createContext(ctx);
  ctx.globalThis = ctx;
  vm.runInContext('var window = this.window;', ctx);
  vm.runInContext(CORE, ctx); vm.runInContext(CLOUD, ctx);
  const SYNC = ctx.window.SYNC;
  SYNC.attach({ get: () => ({ state: {}, lab: {} }), set() {}, flush() {}, toast: (m) => log.toasts.push(m), ask: () => Promise.resolve('merge'), wait: (on) => log.waits.push(on) });
  return { SYNC, log, popup, mem, loc };
}
const tick = () => new Promise((r) => setImmediate(r));

test('iPhone, écran d’accueil : la fenêtre est ouverte pendant le toucher, puis dirigée vers Google', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/index.html', standalone: true });
  assert.equal(b.SYNC.iosHome, true);
  const p = b.SYNC.login('google');
  // ouverte immédiatement (geste de l'utilisateur), AVANT toute attente réseau
  assert.deepEqual(b.log.opened, [['about:blank', '_blank']]);
  assert.ok(+b.mem['btsE4sync.popup'] > 0, 'connexion en fenêtre mémorisée');
  await p;
  assert.equal(b.log.oauth[0].options.skipBrowserRedirect, true, 'pas de redirection de la fenêtre principale');
  assert.equal(b.log.oauth[0].options.redirectTo, 'https://baexs.github.io/revision-bts/', 'adresse exacte de la liste blanche');
  assert.equal(b.popup.location.href, AUTH_URL);
  assert.deepEqual(b.log.waits, [true], 'fenêtre « Connexion en cours » affichée');
});

test('Safari normal, ordinateur, Android : aucune fenêtre, redirection habituelle', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/', standalone: false });
  await b.SYNC.login('github');
  assert.equal(b.log.opened.length, 0);
  assert.equal(b.log.oauth[0].options.skipBrowserRedirect, undefined);
  assert.equal(b.log.oauth[0].options.redirectTo, 'https://baexs.github.io/revision-bts/');
});

test('iPhone : fenêtre bloquée → redirection habituelle (pas d’échec silencieux)', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/index.html', standalone: true, popupBlocked: true });
  await b.SYNC.login('google');
  assert.equal(b.log.opened.length, 1);
  assert.equal(b.log.oauth[0].options.skipBrowserRedirect, undefined);
  assert.equal(b.mem['btsE4sync.popup'], undefined);
});

test('fenêtre de retour (même stockage) : code échangé, adresse nettoyée, pas de synchro, fermeture', async () => {
  const store = { 'btsE4sync.popup': String(Date.now() - 5000) };
  const b = browser({ href: 'https://baexs.github.io/revision-bts/?code=abcdefgh12345678', standalone: true, store, session: true });
  await tick(); await tick();
  assert.equal(b.SYNC.popupReturn, true);
  assert.deepEqual(b.log.replaced, ['/revision-bts/'], 'code retiré de l’adresse');
  assert.equal(b.mem['btsE4sync.popup'], undefined, 'marqueur effacé');
  assert.ok(b.log.appended.length === 1 && b.log.closed >= 1, 'message « Connexion réussie » puis tentative de fermeture');
});

test('retour dans un contexte sans le secret PKCE (Safari) : message clair, adresse nettoyée', async () => {
  const err = Object.assign(new Error('PKCE code verifier not found in storage.'), { name: 'AuthPKCECodeVerifierMissingError' });
  const b = browser({ href: 'https://baexs.github.io/revision-bts/?code=abcdefgh12345678', standalone: false, initError: err });
  await tick(); await tick();
  assert.match(b.SYNC.notice, /Safari et l’appli ajoutée à l’écran d’accueil ne partagent pas leurs données/);
  assert.equal(b.loc.hash, '#compte');
  assert.deepEqual(b.log.replaced, ['/revision-bts/']);
  assert.equal(b.SYNC.popupReturn, false);
});

test('retour SANS secret PKCE ici (cas réel : supabase-js n’échange pas et ne signale rien) : message clair', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/?code=abcdefgh12345678', standalone: false });
  await tick(); await tick();
  assert.match(b.SYNC.notice, /depuis cette fenêtre-ci/);
  assert.equal(b.loc.hash, '#compte');
  assert.deepEqual(b.log.replaced, ['/revision-bts/']);
});

test('connexion web normale réussie : aucun message', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/?code=abcdefgh12345678', standalone: false, session: true });
  await tick(); await tick();
  assert.equal(b.SYNC.notice, ''); assert.equal(b.SYNC.popupReturn, false); assert.equal(b.log.appended.length, 0);
});

test('marqueur périmé (> 10 min) : la fenêtre n’est pas prise pour une fenêtre de connexion iPhone', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/?code=abcdefgh12345678', standalone: true, store: { 'btsE4sync.popup': String(Date.now() - 11 * 60000) } });
  await tick();
  assert.equal(b.SYNC.popupReturn, false);
});

test('sélecteur de compte demandé à chaque connexion (Google et GitHub, web, iPhone)', async () => {
  for (const [p, standalone] of [['google', false], ['github', false], ['google', true], ['github', true]]) {
    const b = browser({ href: 'https://baexs.github.io/revision-bts/', standalone });
    await b.SYNC.login(p);
    assert.deepEqual(b.log.oauth[0].options.queryParams, { prompt: 'select_account' }, p + (standalone ? ' iPhone' : ''));
  }
});

test('« Changer de compte » : fenêtre iPhone ouverte pendant le toucher, puis déconnexion, puis connexion avec sélecteur', async () => {
  const b = browser({ href: 'https://baexs.github.io/revision-bts/index.html', standalone: true });
  const p = b.SYNC.switchAccount('github');
  const early = b.log.events.slice();                                   // instantané, avant toute attente
  assert.equal(early[0], 'open', 'fenêtre ouverte en premier, pendant le geste');
  assert.ok(!early.includes('signIn'), 'la connexion ne commence qu’après la déconnexion');
  await p;
  assert.deepEqual(b.log.events, ['open', 'signOut', 'signIn'], 'déconnexion puis connexion');
  assert.equal(b.log.oauth[0].provider, 'github');
  assert.deepEqual(b.log.oauth[0].options.queryParams, { prompt: 'select_account' });
  assert.equal(b.popup.location.href, AUTH_URL);
  // web : pas de fenêtre, redirection normale après la déconnexion
  const w = browser({ href: 'https://baexs.github.io/revision-bts/' });
  await w.SYNC.switchAccount('google');
  assert.deepEqual(w.log.events, ['signOut', 'signIn']);
  // fournisseur inconnu : refusé avant d'ouvrir quoi que ce soit
  const x = browser({ href: 'https://baexs.github.io/revision-bts/', standalone: true });
  await assert.rejects(() => x.SYNC.switchAccount('facebook'), /Fournisseur non autorisé/);
  assert.deepEqual(x.log.events, [], 'ni fenêtre ni déconnexion');
});
