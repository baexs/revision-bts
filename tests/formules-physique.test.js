// 1.7 : formules rendues par KaTeX (hors ligne) et physique de l'E4 selon le référentiel
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');
function loadAll() {
  const ctx = { console, Math, Date, JSON, String, Number, Object, Array, RegExp, Error, isFinite, parseFloat, parseInt };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(html.match(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/)[1], ctx);
  for (const f of [...html.matchAll(/<script defer src="(data\/[\w.-]+\.js)/g)].map((m) => m[1])) vm.runInContext(read(f), ctx, { filename: f });
  return ctx.REV;
}
const REV = loadAll();

test('KaTeX embarqué : licence MIT, polices woff2, hors ligne partout', () => {
  assert.match(read('vendor/katex/LICENSE.txt'), /MIT License/);
  const css = read('vendor/katex/katex.min.css');
  const fonts = [...css.matchAll(/url\((fonts\/[\w.-]+\.woff2)\)/g)].map((m) => m[1]);
  assert.ok(fonts.length >= 15, 'polices déclarées');
  assert.doesNotMatch(css, /\.woff\)|\.ttf\)/, 'seulement des woff2');
  const sw = read('sw.js');
  for (const f of fonts) {
    assert.ok(fs.existsSync(path.join(root, 'vendor/katex', f)), f + ' présent');
    assert.ok(sw.includes("'./vendor/katex/" + f + "'"), f + ' dans le cache hors ligne');
  }
  for (const f of ['vendor/katex/katex.min.js', 'vendor/katex/katex.min.css']) assert.ok(sw.includes("'./" + f + "'"), f);
  // chargement : feuille de style, puis KaTeX avant math.js (secours) et app.js
  assert.ok(html.indexOf('vendor/katex/katex.min.css') > 0);
  const k = html.indexOf('src="vendor/katex/katex.min.js'), m = html.indexOf('src="math.js'), a = html.indexOf('src="app.js');
  assert.ok(k > 0 && k < m && m < a);
  // appli Windows : chemins autorisés et fichiers empaquetés
  const src = read('desktop/main.js').match(/const ALLOWED = \/(.*)\/([a-z]*);/);   // expression régulière relue depuis main.js
  const ALLOWED = new RegExp(src[1], src[2]);
  for (const p of ['/vendor/katex/katex.min.js', '/vendor/katex/katex.min.css', '/vendor/katex/fonts/' + path.basename(fonts[0])]) assert.ok(ALLOWED.test(p), p + ' autorisé');
  assert.ok(require('../package.json').build.files.includes('vendor/**'));
  // version un fichier : CSS KaTeX intégrée avec ses polices en data URI
  const single = read('scripts/build-single.js');
  assert.ok(single.includes("read('vendor/katex/katex.min.css')") && single.includes("dataUri('vendor/katex/' + f)"), 'CSS KaTeX et polices intégrées');
  assert.match(read('scripts/sync-version.js'), /vendor\\\/katex/);
});

test('rendu : KaTeX d’abord, math.js en secours, étiquette accessible', () => {
  const js = read('app.js');
  assert.match(js, /function mathHtml\(t,disp\)/);
  assert.match(js, /katex\.renderToString\(t,\{displayMode:!!disp,throwOnError:true/);
  assert.match(js, /role="math" aria-label="/);
  assert.match(js, /out=window\.TeX\?TeX\.mml\(t,disp\)/, 'secours math.js');
  assert.match(read('app.css'), /\.mblock \.katex-display\{[^}]*overflow-x:auto/);
  const TeX = require('../math.js');
  assert.match(TeX.mml(String.raw`\begin{aligned} a &= b \\ &= c \end{aligned}`, true), /columnalign="right left"/);
});

test('matrices : chaque ligne finit par \\\\, sinon tout s’affiche sur une seule ligne', () => {
  const fs = require('node:fs'), dir = path.join(__dirname, '..', 'data'), mauvais = [];
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.js')))
    for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/\\begin\{pmatrix\}([\s\S]*?)\\end\{pmatrix\}/g))
      if (/(^|[^\\])\\ /.test(m[1])) mauvais.push(f + ' : ' + m[0]);
  assert.deepEqual(mauvais, []);
});

test('toutes les données : aucune erreur KaTeX, aucune formule restée en texte brut', () => {
  const r = require('../scripts/formules.js').check();
  assert.ok(r.formulas > 6000, r.formulas + ' formules');
  assert.deepEqual(r.errors.map((e) => e.where + ' : ' + e.tex + ' → ' + e.msg), []);
  assert.deepEqual(r.raw.map((x) => x.where + ' : ' + x.text), []);
});

test('physique E4 : les manques du référentiel sont couverts, exercices 🟢🟠🔴 en contexte réseau', () => {
  const P = REV.themes.phys, heads = P.fiche.map((f) => f.h).join(' | ');
  for (const k of ['Ondes', 'Lignes de transmission', 'Antennes', 'PIRE', 'Codage en bande de base', 'Régime sinusoïdal', 'Thévenin', 'Bode', 'échelon', 'RIF et RII', 'asservis', 'profondeur mémoire', 'Wheatstone']) assert.ok(heads.includes(k), k);
  assert.ok(P.ex.length >= 75, P.ex.length + ' exercices');
  const added = P.ex.slice(-31);
  assert.deepEqual([1, 2, 3].map((l) => added.some((e) => e[0] === l)), [true, true, true]);
  assert.ok(added.filter((e) => /\\begin\{aligned\}/.test(e[6])).length >= 15, 'corrections aux calculs alignés');
  assert.ok(added.every((e) => e[4] && e[5] && e[6]), 'mots simples, coup de pouce et correction');
  assert.match(P.banner, /1 h 30[\s\S]*30 points[\s\S]*4 h 30[\s\S]*70 points/);
  assert.deepEqual(Array.from(P.tools, (t) => t[0]), ['#phys/gen', '#phys/chrono']);
  assert.match(read('app.js'), /partie physique est conseillée en 1 h 30 et notée sur 30 points, le domaine professionnel en 4 h 30[^']{0,40}70 points/);
  assert.ok(fs.existsSync(path.join(root, 'docs/couverture-physique-E4.md')), 'tableau de couverture');
});

test('générateur : 9 types de physique, réponses justes et corrections alignées', () => {
  const G = REV.gen, ids = G.types.filter((g) => g.ch === 'phys').map((g) => g.id);
  assert.deepEqual(Array.from(ids), ['ohm', 'periode', 'attenu', 'bilanwifi', 'rapidite', 'filtrerc', 'shannon', 'quantum', 'incert']);
  assert.ok(G.chapters.some((c) => c[0] === 'phys'));
  for (const id of ids) {
    const g = G.types.find((x) => x.id === id);
    for (let s = 1; s <= 300; s++) {
      const o = g.make(G.tools.rng(s * 104729), G.tools);
      assert.ok(Number.isFinite(o.a), id + '#' + s);
      assert.ok(G.tools.check(o, String(o.a).replace('.', ',')), id + '#' + s + ' : réponse attendue acceptée');
      assert.ok(!G.tools.check(o, String(o.a + Math.max(1, Math.abs(o.a)))), id + '#' + s + ' : réponse fausse refusée');
      assert.match(o.sol, /\\begin\{aligned\}|\\\[/, id + ' : correction en formule');
      assert.doesNotMatch(o.q + o.sol + o.simple, /undefined|NaN|Infinity/, id + '#' + s);
    }
  }
  // valeurs de référence recalculées
  const fc = (R, C) => 1 / (2 * Math.PI * R * C);
  assert.ok(Math.abs(fc(10e3, 100e-9) - 159.15) < 0.01);
  assert.equal(20 * Math.log2(16), 80);                       // 20 Mbauds en 16-QAM = 80 Mbit/s
});

test('chrono « partie physique E4 » : 1 h 30, et E4 complète 4 h 30 + 1 h 30', () => {
  const [p, full] = REV.physE4.presets;
  assert.equal(p.phases.reduce((s, x) => s + x.min, 0), 90);
  assert.deepEqual(Array.from(full.phases, (x) => x.min), [270, 90]);
  assert.match(full.phases[0].name, /70 pts/); assert.match(full.phases[1].name, /30 pts/);
  const js = read('app.js');
  assert.match(js, /case 'phys':vPhysTool\(p\[1\]\)/);
  assert.match(js, /phys:\{src:function\(\)\{return \(REV\.physE4&&REV\.physE4\.presets\)/);
  assert.ok(read('sw.js').includes("'./data/t_phys2.js'"));
});
