// Design « Le fil » : contrastes WCAG des jetons dans les deux thèmes, un seul système de couleurs,
// polices embarquées hors ligne, icônes, absence des anciennes palettes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');

// Lit les jetons « --nom:#rrggbb » d'un bloc de sélecteur exact (tous les blocs de ce sélecteur)
function tokens(css, sel) {
  const out = {};
  let i = 0;
  while ((i = css.indexOf(sel + '{', i)) !== -1) {
    const before = css[i - 1];
    if (i > 0 && before !== '\n' && before !== '}' && before !== '\r') { i++; continue; }
    const end = css.indexOf('}', i);
    for (const m of css.slice(i + sel.length + 1, end).matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6}\b|var\(--[\w-]+\))/g)) out[m[1]] = m[2].toLowerCase();
    i = end;
  }
  return out;
}
const css = read('app.css') + '\n' + read('lab/lab.css');
const dark = tokens(css, ':root');
const light = { ...dark, ...tokens(css, ':root[data-theme=light]') };
const lum = (h) => {
  const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// un jeton peut renvoyer à un autre : --d-pc: var(--f-bleu)
const col = (t, k) => { let v = k[0] === '#' ? k : t[k]; for (let i = 0; i < 5 && v && v.startsWith('var('); i++) v = t[v.slice(6, -1)]; return v; };

// Texte (4,5:1 minimum, WCAG AA) et éléments graphiques (3:1, WCAG 1.4.11)
const TEXT = [['tx', 'bg'], ['tx', 's1'], ['tx', 'bg2'], ['tx2', 's1'], ['tx2', 's2'], ['mut', 'bg'], ['mut', 's1'], ['mut', 's2'], ['mut', 'bg2'],
  ['mut2', 's1'], ['blue', 's1'], ['blue', 'bg'], ['okt', 's1'], ['badt', 's1'], ['warnt', 's1'], ['infot', 's1'], ['hors', 's1'],
  ['codetx', 'code'], ['tx', 'cv'], ['mut', 'cv'], ['btx', 'btn'], ['contx', 'con'], ['mut2', 'bg'], ['okt', 'bg'], ['badt', 'bg'], ['warnt', 'bg'], ['infot', 'bg'],
  ...['k', 's', 'n', 'c', 'f', 't', 'p', 'o'].map((x) => ['sy-' + x, 'code']), ['#ffffff', 'btn2'], ['#ffffff', 'ok2'], ['#ffffff', 'bad2']];
const GRAPH = ['d-pc', 'd-laptop', 'd-server', 'd-switch', 'd-router', 'd-firewall', 'd-ap', 'd-cloud', 'wifi', 'mut2', 'ok', 'amber'];
// les douze fibres (thèmes) se lisent sur le fond de page comme sur les panneaux
const FIBRES = ['bleu', 'orange', 'vert', 'marron', 'ardoise', 'encre', 'rouge', 'jaune', 'violet', 'rose', 'aqua', 'citron'];

for (const [name, t] of [['sombre', dark], ['clair', light]]) {
  test('contrastes du thème ' + name + ' (texte ≥ 4,5:1, tracés ≥ 3:1)', () => {
    const bad = [];
    for (const [a, b] of TEXT) {
      assert.ok(col(t, a) && col(t, b), 'jeton manquant : ' + a + ' ou ' + b);
      const r = ratio(col(t, a), col(t, b));
      if (r < 4.5) bad.push(a + ' sur ' + b + ' = ' + r.toFixed(2));
    }
    for (const g of GRAPH) { const r = ratio(col(t, g), col(t, 'cv')); if (r < 3) bad.push(g + ' sur le canevas = ' + r.toFixed(2)); }
    for (const f of FIBRES) for (const b of ['bg', 's1']) { assert.ok(t['f-' + f], 'fibre ' + f); const r = ratio(t['f-' + f], t[b]); if (r < 3) bad.push('fibre ' + f + ' sur ' + b + ' = ' + r.toFixed(2)); }
    assert.deepEqual(bad, []);
  });
}

test('bandeau : lisible éteint comme allumé, dans les deux thèmes', () => {
  for (const [n, t] of [['sombre', dark], ['clair', light]]) for (const [f, p] of [['plaque', t.pmut], ['lueur', '#c4ddd5']]) {
    for (const c of [t.ptx, p]) assert.ok(ratio(c, t[f]) >= 4.5, n + ' : ' + c + ' sur ' + f + ' ' + ratio(c, t[f]).toFixed(2));
    for (const c of ['#22deb4', '#ff7a55']) assert.ok(ratio(c, t[f]) >= 3, n + ' : voyant ' + c + ' sur ' + f + ' ' + ratio(c, t[f]).toFixed(2));
  }
  assert.match(css, /\.bandeau\.lu\{--pmut:#c4ddd5\}/);
  for (const t of [dark, light]) assert.doesNotMatch(t.bg, /^#(000000|ffffff)$/, 'ni noir pur, ni blanc pur');
});

test('le thème clair redéfinit bien les surfaces et le texte', () => {
  for (const k of ['bg', 's1', 'tx', 'mut', 'blue', 'cv']) assert.notEqual(light[k], dark[k], k);
  assert.ok(lum(light.bg) > lum(light.tx), 'fond clair, texte foncé');
});

test('polices embarquées : présentes, déclarées, en cache hors ligne et dans l’appli Windows', () => {
  const faces = [...read('app.css').matchAll(/url\((fonts\/[\w.-]+\.woff2)\)/g)].map((m) => m[1]);
  assert.deepEqual(faces.sort(), ['barlow-400', 'barlow-600', 'jetbrains-mono-400', 'jetbrains-mono-700'].map((n) => 'fonts/' + n + '.woff2'));
  // aucune page ne demande une police qui n'est plus livrée
  for (const p of ['app.css', 'lab/lab.css', 'index.html', 'confidentialite.html', 'connexion-appli.html', 'sw.js']) {
    for (const m of read(p).matchAll(/(?<!katex\/)fonts\/([\w.-]+\.woff2)/g)) assert.ok(fs.existsSync(path.join(root, 'fonts', m[1])), p + ' : ' + m[1]);
  }
  const sw = read('sw.js');
  for (const f of faces) {
    const b = fs.readFileSync(path.join(root, f));
    assert.equal(b.slice(0, 4).toString('latin1'), 'wOF2', f + ' doit être un WOFF2');
    assert.ok(sw.includes(f), f + ' doit être dans le cache du service worker');
  }
  assert.ok(fs.existsSync(path.join(root, 'fonts', 'LICENSE.txt')), 'licence OFL fournie');
  assert.ok(require('../package.json').build.files.includes('fonts/**'));
  assert.match(read('desktop/main.js'), /woff2/);
});

test('icônes « Le fil » (plus de dégradé ni d’ancienne palette)', () => {
  const svg = read('icons/favicon.svg');
  assert.doesNotMatch(svg, /Gradient|#7c3aed|#db2777|#f97316/i);
  assert.match(svg, /#10161d/); assert.match(svg, /#5aa2f7/, 'le fil bleu');
  for (const f of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'build/icon.png']) {
    const b = fs.readFileSync(path.join(root, f));
    assert.equal(b.readUInt32BE(0), 0x89504e47, f);
    // pixel central de l'en-tête IHDR : largeur = hauteur
    assert.equal(b.readUInt32BE(16), b.readUInt32BE(20), f + ' carré');
  }
  const ico = fs.readFileSync(path.join(root, 'build/icon.ico'));
  assert.equal(ico.readUInt16LE(2), 1); assert.ok(ico.readUInt16LE(4) >= 5, 'plusieurs tailles dans le .ico');
  const mf = JSON.parse(read('manifest.webmanifest'));
  assert.equal(mf.theme_color, '#071814'); assert.equal(mf.background_color, '#071814');
});

test('plus aucune trace de l’ancienne palette dans les styles et l’écran de démarrage', () => {
  for (const f of ['app.css', 'lab/lab.css', 'index.html', 'confidentialite.html', 'connexion-appli.html', 'scripts/build-icons.js']) {
    assert.doesNotMatch(read(f), /#7c3aed|#db2777|#f97316|#312e81|#818cf8|#090b14|linear-gradient\(90deg,#db2777/i, f);
  }
});

test('choix du thème : script anti-flash dans index.html, réglage dans l’appli', () => {
  const html = read('index.html'), js = read('app.js');
  const head = html.slice(0, html.indexOf('app.css'));
  assert.match(head, /btsE4theme/, 'le thème est appliqué avant le chargement de la CSS');
  assert.match(js, /function setTheme\(/);
  assert.match(js, /data-act="theme"',\[\['dark','Sombre'\],\['light','Clair'\],\['auto','Selon l’appareil'\]\]/, 'les trois choix sont dans les réglages');
  assert.match(js, /act==='theme'\)\{setTheme\(/, 'et ils appliquent le thème');
  assert.match(js, /prefers-color-scheme: light/);
  assert.match(js, /getItem\('btsE4theme'\)\|\|'dark'/, 'sombre tant que rien n’est choisi');
  assert.match(head, /m==='light'\|\|m==='auto'&&/, 'même règle avant l’affichage');
});

test('appli : chaque champ branché avec .onchange / .onclick / .onsubmit existe bien dans une page', () => {
  const js = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const ids = [...new Set([...js.matchAll(/\$\('#([\w-]+)'\)\.on(?:change|click|submit|input)\s*=/g)].map((m) => m[1]))];
  assert.ok(ids.length > 15, ids.length + ' champs');
  const missing = ids.filter((id) => !js.includes('id="' + id + '"') && !html.includes('id="' + id + '"'));
  assert.deepEqual(missing, []);
});

test('fenêtre Windows : boutons intégrés à la barre, couleur limitée à clair ou sombre, jamais invisible', () => {
  const m = read('desktop/main.js'), p = read('desktop/preload.js'), a = read('app.js'), c = read('app.css');
  assert.match(m, /titleBarStyle: 'hidden', titleBarOverlay: controles\(\)/);
  assert.match(m, /e\.sender !== mainWin\.webContents \|\| \(t !== 'light' && t !== 'dark'\)\) return;/, 'message vérifié : expéditeur et valeur');
  assert.match(m, /once\('ready-to-show', montre\);\s*setTimeout\(montre, \d+\)/);
  assert.doesNotMatch(m, /splash\.html/); assert.ok(!fs.existsSync(path.join(root, 'desktop', 'splash.html')));
  assert.match(p, /setTitleBar: \(theme\) => ipcRenderer\.send\('window:theme', theme === 'light' \? 'light' : 'dark'\)/);
  assert.match(a, /desktop\.setTitleBar\(c==='#f2f8f5'\?'light':'dark'\)/);
  assert.match(c, /-webkit-app-region:\s*drag/); assert.match(c, /-webkit-app-region:\s*no-drag/); assert.match(c, /titlebar-area-width/);
});

test('écran de lancement : il part sans dépendre des images d’animation (page en arrière-plan)', () => {
  const a = read('app.js');
  assert.match(a, /var sp=\$\('#splash'\);if\(sp\)Promise\.race\(\[FXP,new Promise\(function\(f\)\{setTimeout\(f,FXP\?900:0\);\}\)\]\)\.then\(function\(\)\{sp\.classList\.add\('hide'\)/);
  assert.match(read('index.html'), /<div id="splash" aria-hidden="true">/);
});

test('feuilles enchaînées : la fermeture de la première ne referme jamais la seconde', () => {
  const u = read('ui.js');
  assert.match(u, /setTimeout\(rend, 0\)/, 'l’étape d’historique est rendue après coup');
  assert.match(u, /if \(ouverte \|\| enRecul \|\| !marque\(\)\) return;/, 'et pas si une autre feuille est ouverte');
  assert.match(u, /if \(!enRecul\) empile\(\);/);
  assert.equal((u.match(/history\.back\(\)/g) || []).length, 2, 'aucun autre retour automatique');
});

test('écran de lancement : chargement impossible, on le dit et on propose de réessayer', () => {
  const h = read('index.html');
  assert.match(h, /<div id="lent" hidden><p>[^<]+<\/p><a class="btn pri" href="\.\/">Réessayer<\/a><\/div>/);
  assert.match(h, /if\(!s\|\|!l\)return;/, 'rien si l’appli s’est ouverte');
});

test('app.js : jamais deux fonctions du même nom au premier niveau (la seconde écraserait la première)', () => {
  const noms = [...read('app.js').matchAll(/^(?:async )?function (\w+)\(/gm)].map((m) => m[1]);
  assert.ok(noms.length > 100);
  assert.deepEqual(noms.filter((n, i) => noms.indexOf(n) !== i), []);
});
