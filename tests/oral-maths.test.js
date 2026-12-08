// Oral de mathématiques (U3) : méthode, fiches outils, sujets générés, simulation, grille
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const TeX = require('../math.js');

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
const MATH = /\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g;
const plain = (s) => String(s).replace(MATH, '');

test('chapitres de l’oral dans l’espace U3, mis en avant', () => {
  for (const id of ['m-oral', 'm-outils', 'm-prof']) {
    const t = REV.themes[id];
    assert.ok(t, id); assert.equal(t.ep, 'u3'); assert.equal(t.group, 'oral');
    assert.ok(!REV.order.includes(id), id + ' hors progression E4');
  }
  const u3 = REV.epreuves.find((e) => e.id === 'u3');
  assert.deepEqual(Array.from(u3.feature.tools, (t) => t[0]), ['#ep/u3/sujet', '#ep/u3/simu', '#ep/u3/grille']);
  assert.ok(html.indexOf('data/ep_msujet.js') > html.indexOf('data/ep_gen.js'), 'le générateur de sujets utilise les outils de ep_gen.js');
  for (const f of ['data/ep_moral.js', 'data/ep_msujet.js']) assert.ok(read('sw.js').includes("'./" + f + "'"), f + ' en cache hors ligne');
});

test('méthode en 7 étapes : brouillon et phrase à dire pour chaque étape, traduction des critères', () => {
  const memo = REV.themes['m-oral'].fiche.find((f) => /7 étapes/.test(f.h)).memo;
  const rows = memo.split('\n').filter((l) => /^\| \*\*\d\./.test(l));
  assert.equal(rows.length, 7);
  ['Lire la décision', 'Nommer les données', 'Traduire', 'Choisir l’outil', 'Calculer', 'Contrôler', 'Décider'].forEach((n, i) => {
    assert.ok(rows[i].includes(n), n);
    const cells = rows[i].split('|').map((c) => c.trim()).filter(Boolean);
    assert.equal(cells.length, 3, n + ' : brouillon + phrase');
    assert.match(cells[2], /^« .+ »$/, n + ' : phrase à dire entre guillemets');
  });
  const trad = REV.themes['m-oral'].fiche.find((f) => /Traduire les mots/.test(f.h)).memo;
  for (const k of ['au moins', 'au plus', 'strictement', 'au moins un']) assert.ok(trad.includes(k), k);
  const outils = REV.themes['m-outils'].fiche.map((f) => f.h).join(' | ');
  for (const k of ['Suites', 'affine et quadratique', 'complexes', 'Matrices 2×2', 'Statistiques', 'Probabilités']) assert.ok(outils.includes(k), k);
  assert.match(JSON.stringify(REV.themes['m-outils']), /σx/);
  const prof = REV.themes['m-prof'].fiche.map((f) => f.h).join(' | ');
  assert.match(prof, /recherche incomplète/); assert.match(prof, /erreur trouvée/);
});

test('grille : 5 compétences × 4 niveaux × 4 points = 20, checklist de 10 contrôles', () => {
  const M = REV.moral;
  assert.deepEqual(Array.from(M.grid, (g) => g[0]), ['Modéliser', 'Choisir un outil', 'Justifier', 'Calculer', 'Interpréter']);
  for (const g of M.grid) { assert.equal(g[1], 4); assert.equal(g[3].length, 4, g[0] + ' : 4 descriptions'); }
  assert.deepEqual(Array.from(M.levels, (l) => l[2]), [1, 2, 3, 4]);
  assert.equal(M.grid.length * Math.max(...M.levels.map((l) => l[2])), 20);
  assert.equal(M.checklist.length, 10);
});

test('simulation : préparation 60 min avec repères 5/10/35/45/55, exposé et entretien réglables', () => {
  const p = REV.moral.presets[0];
  assert.equal(p.phases[0].min, 60);
  assert.deepEqual(Array.from(p.phases[0].at, (m) => m[0]), [5, 10, 35, 45, 55]);
  assert.ok(p.phases[1].adj && p.phases[2].adj, 'durées réglables');
  assert.match(p.phases[1].name, /Exposé/); assert.match(p.phases[2].name, /Entretien/);
  const js = read('app.js');
  assert.match(js, /function chMarks\(/); assert.match(js, /data-chm/);
});

// ---------- recalcul indépendant de chaque partie (force brute à partir des paramètres) ----------
const brute = {
  suiteA: ({ u0, r, N, S }) => { for (let n = 0; n <= N; n++) if (u0 + r * n >= S) return n; return null; },
  suiteG: ({ A0, q, N, S }) => { let u = A0; for (let n = 0; n <= N; n++) { if (u <= S + 1e-9) return n; u *= q; } return null; },
  affine: ({ a, b, T, S }) => { for (let t = 0; t <= T; t++) if (b + a * t >= S) return t; return null; },
  proba: ({ p, s }) => { for (let n = 1; n <= 8; n++) if (1 - (1 - p) ** n >= s - 1e-12) return n; return null; },
  quad: ({ c, h, T, k, M }) => { let m = Infinity; for (let i = 0; i <= T * 1000; i++) { const t = i / 1000; m = Math.min(m, c * t * t - 2 * c * h * t + c * h * h + k); } return m <= M + 1e-9; },
  cplx: ({ a, b, A, V }) => A * Math.hypot(a, b) <= V + 1e-9,
  matrice: ({ a, b, c, d, y1, y2 }) => { const det = a * d - b * c, x = (d * y1 - b * y2) / det, y = (a * y2 - c * y1) / det; return Number.isInteger(x) && Number.isInteger(y) && x >= 0 && x <= 255 && y >= 0 && y <= 255; },
  stats: ({ X, lo, hi, SM }) => { const v = X.map((x) => x / 10), m = v.reduce((s, x) => s + x, 0) / v.length, sd = Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / v.length); return m >= lo / 10 - 1e-9 && m <= hi / 10 + 1e-9 && sd <= SM / 100 + 1e-9; },
};

test('sujets d’oral : 2 thèmes différents, une seule bonne décision, valeurs vérifiées', () => {
  const seen = new Set(); let n = 0;
  for (let seed = 1; seed <= 2500; seed++) {
    const o = REV.msujet.make(seed * 7919 + 3);
    assert.equal(o.parts.length, 2);
    assert.notEqual(o.parts[0].theme, o.parts[1].theme, 'deux thèmes différents');
    seen.add(o.parts.map((p) => p.type).sort().join('+'));
    const truth = o.parts.map((p) => brute[p.type](p.p));
    o.parts.forEach((p, i) => {
      assert.notEqual(truth[i], null, p.type + '#' + seed + ' : une réponse existe');
      assert.equal(p.ans, truth[i], p.type + '#' + seed + ' : réponse recalculée');
      if (p.kind === 'int') assert.ok(truth[i] >= 1, 'le rang précédent existe pour le contrôle');
    });
    const ok = o.options.filter((x) => x.va === truth[0] && x.vb === truth[1]);
    assert.equal(o.options.length, 4); assert.equal(ok.length, 1, '#' + seed + ' : une seule bonne décision');
    assert.ok(ok[0].ok && o.options[o.answer] === ok[0]);
    assert.equal(new Set(o.options.map((x) => x.label)).size, 4, 'propositions distinctes');
    assert.equal(o.steps.length, 7);
    assert.match(o.steps[6], /Phrase de conclusion attendue/);
    for (const s of [o.intro, o.simple, o.oral, ...o.steps, ...o.parts.map((p) => p.text), ...o.options.map((x) => x.label)]) {
      assert.doesNotMatch(s, /undefined|NaN|Infinity/, '#' + seed);
      assert.doesNotMatch(plain(s), /\{,\}|\\[a-zA-Z]/, '#' + seed + ' : pas de TeX hors formule');
      for (const m of s.matchAll(MATH)) assert.doesNotMatch(TeX.mml(m[1] || m[2]), /<mtext>\\/, '#' + seed + ' : ' + m[0]);
    }
    assert.equal(REV.msujet.make(seed * 7919 + 3).options[0].label, o.options[0].label, 'reproductible');
    n++;
  }
  assert.ok(seen.size >= 20, seen.size + ' combinaisons de thèmes');
  assert.equal(n, 2500);
});

test('aucun texte des supports de cours recopié sur plus de 6 mots', (t) => {
  const r = require('../scripts/anti-copie.js').check();
  if (r.skipped) { t.skip(r.skipped); return; }
  assert.ok(r.sources > 0);
  assert.deepEqual(r.hits.map((h) => h.words + ' mots | ' + h.file + ' ← ' + h.source + ' : ' + h.text), []);
});
