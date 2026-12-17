// Page de retour de la connexion depuis l'appli Windows (connexion-appli.html + .js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'connexion-appli.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'connexion-appli.js'), 'utf8');

// exécute le script dans un faux navigateur arrivé sur l'adresse donnée
function run(search) {
  const els = {}, replaced = [], timers = [];
  for (const id of ['wait', 'ok', 'ko', 'again', 'again-ko', 'close', 'close-ko']) {
    els[id] = { hidden: id !== 'wait' && id !== 'again' && id !== 'again-ko' && id !== 'close' && id !== 'close-ko' ? true : false,
      attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener() {} };
  }
  els.ok.hidden = true; els.ko.hidden = true;
  const loc = { pathname: '/revision-bts/connexion-appli.html', search, href: 'https://baexs.github.io/revision-bts/connexion-appli.html' + search };
  const ctx = {
    URLSearchParams, location: loc, encodeURIComponent,
    history: { replaceState: (_s, _t, url) => { replaced.push(url); loc.search = ''; } },
    document: { getElementById: (id) => els[id] },
    window: { close() {} }, setTimeout: (fn, ms) => timers.push(ms),
  };
  vm.createContext(ctx); vm.runInContext(js, ctx);
  return { els, replaced, timers, href: loc.href };
}

test('code valide : transmis à l’appli, effacé de l’adresse, message « Connexion réussie »', () => {
  const r = run('?code=abcDEF123-._~xyz');
  assert.equal(r.href, 'revision-e4://auth/callback?code=abcDEF123-._~xyz');
  assert.deepEqual(r.replaced, ['/revision-bts/connexion-appli.html'], 'adresse sans ?code');
  assert.equal(r.els.wait.hidden, true); assert.equal(r.els.ok.hidden, false); assert.equal(r.els.ko.hidden, true);
  assert.equal(r.els.again.attrs.href, 'revision-e4://auth/callback?code=abcDEF123-._~xyz', 'bouton « Rouvrir l’appli »');
  assert.deepEqual(r.timers, [8000], 'une tentative de fermeture, différée');
});

test('code piégé, absent ou erreur de connexion : rien n’est transmis, message d’échec', () => {
  for (const s of ['?code=%3Cscript%3E', '?code=abc', '', '?error=access_denied&error_description=refus', '?code=abcdefgh1234&error=server_error',
    '?code=' + 'a'.repeat(513), '?code=abcdefgh%26access_token%3Dx']) {
    const r = run(s);
    assert.equal(r.href, 'revision-e4://auth/callback?error=1', s);
    assert.equal(r.els.ko.hidden, false, s); assert.equal(r.els.ok.hidden, true, s);
    assert.deepEqual(r.replaced, ['/revision-bts/connexion-appli.html'], s);
  }
});

test('page de retour : CSP stricte, aucun script en ligne, pas de fuite par le Referer, non indexée', () => {
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)[1];
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self'(;|$)/);
  assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline|https?:/);
  assert.match(csp, /base-uri 'none'/); assert.match(csp, /form-action 'none'/);
  assert.deepEqual([...html.matchAll(/<script\b([^>]*)>/g)].map((m) => m[1].trim()), ['src="connexion-appli.js"']);
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /Connexion réussie/); assert.match(html, /Tu peux fermer cet onglet et revenir dans l’appli/);
  assert.match(html, /Rouvrir l’appli/);
  // le code n'est jamais écrit dans la page (seulement dans le lien du bouton, via setAttribute)
  assert.doesNotMatch(js, /innerHTML|document\.write|localStorage|sessionStorage|fetch\(/);
});
