// Écran de bienvenue (welcome.js) : une seule fois, jamais connecté, connexion facultative
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const W = require('../welcome.js');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

function store(init) { const m = Object.assign({}, init); return { m, get: (k) => (k in m ? m[k] : null), set: (k, v) => { m[k] = String(v); } }; }

test('affiché une seule fois par appareil, jamais si l’appareil est connecté', () => {
  const s = store();
  assert.equal(W.shouldShow(s.get, false), true, 'première ouverture');
  W.markSeen(s.set);
  assert.equal(W.shouldShow(s.get, false), false, 'déjà vu : plus jamais');
  assert.equal(W.shouldShow(store().get, true), false, 'appareil connecté : jamais');
  assert.equal(W.shouldShow(() => { throw new Error('stockage bloqué'); }, false), false, 'stockage indisponible : on ne dérange pas');
  assert.equal(W.KEY, 'btsE4welcome.v2');
  // dans l'appli : marqué « vu » dès l'ouverture, et pas d'écran « Quoi de neuf » en plus le même jour
  const app = read('app.js');
  assert.match(app, /function welcomeOpen\(manual\)\{if\(!window\.Welcome\|\|WEL\)return;var prev=document\.activeElement,st=\{step:0\};\s*Welcome\.markSeen/);
  assert.match(app, /connected=!!localStorage\.getItem\('btsE4auth'\)/);
  assert.match(app, /if\(checkWelcome\(\)\)\{S\.ver=VERSION;save\(\);\}else checkWhatsNew\(\);syncInit\(\);/);
});

function deps() {
  const log = [];
  return { log, d: { render: () => log.push('render'), close: () => log.push('close'), seen: () => log.push('seen'), login: (p) => log.push('login:' + p), go: (h) => log.push('go:' + h) } };
}

test('« Continuer sans compte », « Passer » et Échap : rien d’autre que fermer (aucune connexion, aucun réseau)', () => {
  const realFetch = global.fetch; let calls = 0; global.fetch = () => { calls++; return Promise.reject(new Error('réseau interdit')); };
  try {
    for (const a of ['nologin', 'skip']) {
      const { log, d } = deps(); const st = { step: 2 };
      W.act(a, st, d);
      assert.deepEqual(log, ['seen', 'close'], a);
      assert.ok(!log.some((x) => x.startsWith('login')), a + ' ne connecte pas');
    }
    assert.equal(calls, 0, 'aucun appel réseau');
  } finally { global.fetch = realFetch; }
  // Échap = « Passer » dans l'appli
  assert.match(read('app.js'), /if\(ev\.key==='Escape'\)\{ev\.preventDefault\(\);ev\.stopPropagation\(\);Welcome\.act\('skip',st,deps\);return;\}/);
});

test('Google / GitHub : fermeture puis connexion, dans le même geste (fenêtre iPhone possible)', () => {
  for (const p of ['google', 'github']) {
    const { log, d } = deps();
    W.act(p, { step: 2 }, d);
    assert.deepEqual(log, ['seen', 'close', 'login:' + p]);
  }
  const { log, d } = deps(); const st = { step: 0 };
  W.act('next', st, d); W.act('next', st, d); W.act('next', st, d);
  assert.equal(st.step, 2, 'pas au-delà de la dernière étape');
  W.act('prev', st, d); assert.equal(st.step, 1);
  W.act('privacy', st, d); assert.deepEqual(log.slice(-3), ['seen', 'close', 'go:#confidentialite']);
});

test('étapes : visite des cinq onglets, choix équitable avec ou sans compte, lien confidentialité, accessibilité', () => {
  const ico = (n) => '<svg data-i="' + n + '"></svg>';
  const s0 = W.html(0, { ico }), s1 = W.html(1, { ico }), s2 = W.html(2, { ico, configured: true }), s2off = W.html(2, { ico, configured: false });
  for (const [i, h] of [[0, s0], [1, s1], [2, s2]]) {
    assert.match(h, new RegExp('Étape ' + (i + 1) + ' sur 3'));
    assert.match(h, /aria-live="polite"/);
    assert.match(h, /data-w="skip">Passer</);
    assert.match(h, /<h2 id="welT">/, 'titre relié au dialogue');
  }
  // la visite décrit exactement les onglets de la barre, dans le même ordre
  const barre = [...read('app.js').match(/TABS=\[[\s\S]*?\];/)[0].matchAll(/\['\w+','\w+','([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(W.ONGLETS.map((o) => o[1]), barre);
  for (const o of W.ONGLETS) { assert.ok(s1.includes(o[1]) && s1.includes(o[2]), o[1]); assert.ok(read('index.html').includes('id="i-' + o[0] + '"'), 'icône ' + o[0]); }
  assert.match(s0, /ta progression est conservée/); assert.doesNotMatch(s0 + s1, /version 2|eyebrow/);
  assert.match(s2, /Retrouve ta progression partout/);
  // les trois choix ont exactement la même classe (même taille, même poids) : aucun n'est mis en avant
  const choices = [...s2.matchAll(/<button type="button" class="([^"]+)" data-w="(google|github|nologin)">/g)].map((m) => [m[2], m[1]]);
  assert.deepEqual(choices, [['google', 'btn wb-choice'], ['github', 'btn wb-choice'], ['nologin', 'btn wb-choice']]);
  assert.match(s2, /Continuer sans compte/); assert.match(s2, /C’est facultatif/);
  assert.match(s2, /href="#confidentialite" data-w="privacy"/);
  assert.doesNotMatch(s2off, /data-w="google"|data-w="github"/, 'pas de connexion proposée si elle est indisponible');
  // logos intégrés, jamais chargés depuis un autre domaine
  assert.doesNotMatch(JSON.stringify(W.LOGO), /https?:|<image|xlink:href/);
  // animations : désactivées si l'utilisateur réduit les animations
  assert.match(read('app.css'), /@media \(prefers-reduced-motion:no-preference\)\{\.wb-step\{animation:wbIn/);
});

test('appli : dialogue accessible, piège du focus, à revoir depuis Plus, fichier chargé partout', () => {
  const app = read('app.js');
  assert.match(app, /d\.className='palette wel';d\.setAttribute\('role','dialog'\);d\.setAttribute\('aria-modal','true'\);d\.setAttribute\('aria-labelledby','welT'\)/);
  assert.match(app, /if\(ev\.key==='Tab'\)\{var f=\[\]\.slice\.call\(d\.querySelectorAll\('button,a\[href\]'\)\)/);
  assert.match(app, /modeCard\('#bienvenue',/); assert.match(app, /case 'bienvenue':vMore\(\);welcomeOpen\(true\);break;/);
  assert.ok(read('sw.js').includes("'./welcome.js'"), 'hors ligne');
  assert.ok(require('../package.json').build.files.includes('welcome.js'), 'appli Windows');
  assert.match(read('desktop/main.js'), /\|welcome\\\.js\|/, 'autorisé par le protocole app://');
  const html = read('index.html'); assert.ok(html.indexOf('src="welcome.js') > 0 && html.indexOf('src="welcome.js') < html.indexOf('src="app.js'));
});
