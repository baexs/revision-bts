// Autres épreuves du BTS CIEL : U3 Mathématiques, U2 Anglais, oraux E5 / E6 (data/ep_*.js, math.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const TeX = require('../math.js');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const html = read('index.html');

// charge l'amorce REV de index.html puis tous les scripts de données dans l'ordre de la page
function loadAll() {
  const ctx = { console, Math, Date, JSON, String, Number, Object, Array, RegExp, Error, isFinite, parseFloat, parseInt };
  ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
  vm.createContext(ctx);
  const boot = html.match(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/);
  assert.ok(boot, 'amorce window.REV trouvée dans index.html');
  vm.runInContext(boot[1], ctx);
  const files = [...html.matchAll(/<script defer src="(data\/[\w.-]+\.js)/g)].map((m) => m[1]);
  for (const f of files) vm.runInContext(read(f), ctx, { filename: f });
  return { REV: ctx.REV, files };
}
const { REV, files } = loadAll();
const EP = REV.epreuves.map((e) => e.id);
const epThemes = (id) => REV.epOrder.filter((t) => REV.themes[t].ep === id).map((t) => REV.themes[t]);

// toutes les formules \( … \) et \[ … \] d'un texte
const formulas = (s) => [...String(s).matchAll(/\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g)].map((m) => m[1] || m[2]);
function texts(t) {
  const out = [t.name, t.desc];
  for (const f of t.fiche || []) out.push(f.h, f.simple, f.exam, f.memo, f.pieges, f.exemples);
  for (const e of t.ex || []) out.push(...e.slice(1));
  return out.filter((x) => typeof x === 'string');
}

test('math.js : TeX → MathML hors ligne', () => {
  const flat = (s) => TeX.mml(s).replace(/<\/?mrow>/g, '');
  assert.match(flat(R`\frac{1}{2}`), /<mfrac><mn>1<\/mn><mn>2<\/mn><\/mfrac>/);
  assert.match(flat(R`\dfrac{a}{b}`), /<mfrac><mi>a<\/mi><mi>b<\/mi><\/mfrac>/);
  assert.match(TeX.mml(R`\sqrt{x}`), /<msqrt>/);
  assert.match(TeX.mml(R`\sqrt[3]{x}`), /<mroot>/);
  assert.match(flat('x^{2}'), /<msup><mi>x<\/mi><mn>2<\/mn><\/msup>/);
  assert.match(TeX.mml('u_{n+1}'), /<msub><mi>u<\/mi><mrow>/);
  assert.match(TeX.mml(R`\sum_{k=0}^{n} k`), /<munderover>/);
  assert.match(TeX.mml(R`\int_0^1 f(x)\,dx`), /<msubsup><mo[^>]*>∫<\/mo>/);
  assert.match(flat(R`\begin{pmatrix}1 & 2\\ 3 & 4\end{pmatrix}`), /\(<\/mo><mtable><mtr><mtd><mn>1<\/mn>[\s\S]*<mtd><mn>4<\/mn><\/mtd><\/mtr><\/mtable><mo[^>]*>\)/);
  assert.match(TeX.mml(R`\overline{A} \cdot B`), /<mover[^>]*><mrow><mi>A<\/mi><\/mrow><mo[^>]*>‾<\/mo><\/mover><mo>·<\/mo>/);
  assert.match(TeX.mml(R`\text{si } x`), /<mtext>si <\/mtext>/, 'les espaces de \\text sont conservées');
  assert.match(TeX.mml('z', true), /display="block"/);
  assert.doesNotMatch(TeX.mml('a<b'), /<b>/, 'les chevrons sont échappés');
  assert.match(TeX.mml(R`\inconnu`), /<mtext>\\inconnu<\/mtext>/, 'commande inconnue signalée');
  assert.equal(TeX.plain(R`\frac{1}{2}`).replace(/\s/g, ''), '(1)/(2)');
});

test('scripts : chargés après le planning et avant app.js, en cache hors ligne et dans l’appli Windows', () => {
  const ep = ['data/ep_meta.js', 'data/ep_math.js', 'data/ep_gen.js', 'data/ep_eng.js', 'data/ep_oral.js', 'data/ep_moral.js', 'data/ep_msujet.js', 'data/ep_cge.js'];
  const pos = (f) => html.indexOf('src="' + f);
  for (const f of ep) {
    assert.ok(pos(f) > pos('data/planner.js'), f + ' après planner.js (ids des flashcards E4 inchangés)');
    assert.ok(read('sw.js').includes("'./" + f + "'"), f + ' dans le cache du service worker');
  }
  assert.ok(pos('math.js') > 0 && pos('math.js') < pos('app.js'), 'math.js avant app.js');
  assert.ok(read('sw.js').includes("'./math.js'"));
  assert.match(read('desktop/main.js'), /math\\\.js/);
  assert.ok(require('../package.json').build.files.includes('math.js'), 'math.js empaqueté dans l’appli Windows');
  assert.match(read('scripts/sync-version.js'), /math/);
});

test('trois espaces d’épreuve complets et séparés de l’E4', () => {
  assert.deepEqual(Array.from(EP), ['u3', 'u2', 'oral', 'cge']);
  for (const e of REV.epreuves) {
    for (const k of ['id', 'short', 'name', 'color', 'icon', 'pitch', 'intro', 'format']) assert.ok(e[k], e.id + '.' + k);
    assert.ok(Array.isArray(e.tools) && e.tools.length >= 2, e.id + ' : outils');
    assert.ok(epThemes(e.id).length >= 4, e.id + ' : au moins 4 chapitres');
  }
  for (const id of REV.epOrder) {
    assert.ok(!REV.order.includes(id), id + ' ne doit pas compter dans la progression E4');
    assert.ok(EP.includes(REV.themes[id].ep), id + ' : épreuve connue');
  }
  assert.ok(REV.order.length >= 10, 'thèmes E4 toujours présents');
});

test('chapitres au format de l’appli : fiche, pièges, exercices 🟢🟠🔴 avec « en mots simples »', () => {
  for (const id of REV.epOrder) {
    const t = REV.themes[id];
    for (const k of ['name', 'abbr', 'color', 'desc']) assert.ok(t[k], id + '.' + k);
    assert.ok(['cours', 'part', 'hors'].includes(t.cov), id + '.cov');
    assert.ok(t.fiche.length >= 1, id + ' : fiche');
    for (const f of t.fiche) { assert.ok(f.h && f.simple, id + ' : section « en mots simples »'); assert.ok(f.memo || f.exam, id + ' / ' + f.h + ' : mémo'); }
    assert.ok(t.ex.length >= 2, id + ' : exercices');
    for (const e of t.ex) {
      assert.ok([1, 2, 3].includes(e[0]), id + ' : niveau 🟢🟠🔴');
      for (const k of [1, 3, 4, 5, 6]) assert.ok(typeof e[k] === 'string' && e[k].trim(), id + ' / ' + e[1] + ' : champ ' + k);
      assert.ok(e[7] > 0, id + ' / ' + e[1] + ' : points');
    }
  }
  const lv = new Set(epThemes('u3').flatMap((t) => t.ex.map((e) => e[0])));
  assert.deepEqual(Array.from(lv).sort(), [1, 2, 3], 'les trois niveaux en mathématiques');
});

test('U3 : programme couvert et formules toutes reconnues par math.js', () => {
  const names = epThemes('u3').map((t) => t.name.toLowerCase()).join(' | ');
  for (const k of ['suites', 'fonction', 'dériv', 'intégr', 'complexes', 'probabilit', 'matri', 'numération']) assert.ok(names.includes(k), 'chapitre « ' + k + ' »');
  let n = 0;
  const all = REV.epOrder.flatMap((id) => texts(REV.themes[id]))
    .concat(REV.quiz.filter((q) => REV.themes[q[0]] && REV.themes[q[0]].ep).flatMap((q) => [q[1], ...q[2], q[4]]))
    .concat(REV.flash.filter((c) => REV.themes[c[0]] && REV.themes[c[0]].ep).flatMap((c) => [c[1], c[2]]));
  for (const s of all) for (const f of formulas(s)) {
    n++;
    const out = TeX.mml(f);
    assert.doesNotMatch(out, /<mtext>\\/, 'commande TeX inconnue dans : ' + f);
    assert.doesNotMatch(out, /undefined|NaN/, f);
  }
  assert.ok(n > 300, n + ' formules');
});

test('générateur infini : 22 types, réponses finies, reproductibles et bien corrigées', () => {
  const G = REV.gen, { rng, check, value } = G.tools;
  assert.ok(G.types.length >= 20);
  const chap = new Set(G.chapters.map((c) => c[0]));
  for (const g of G.types) {
    assert.ok(g.id && g.name && chap.has(g.ch), g.id + ' : nom et chapitre');
    for (let seed = 1; seed <= 150; seed++) {
      const o = g.make(rng(seed * 7919), G.tools);
      const again = g.make(rng(seed * 7919), G.tools);
      assert.equal(again.q, o.q, g.id + ' : même graine, même énoncé');
      for (const k of ['q', 'simple', 'sol']) assert.ok(typeof o[k] === 'string' && o[k] && !/undefined|NaN|Infinity/.test(o[k]), g.id + '#' + seed + '.' + k);
      if (typeof o.a === 'number') {
        assert.ok(Number.isFinite(o.a), g.id + '#' + seed + ' : réponse finie');
        const fr = String(o.a).replace('.', ',');
        assert.ok(check(o, fr), g.id + '#' + seed + ' : la réponse attendue (' + fr + ') est acceptée');
        assert.ok(!check(o, String(o.a + Math.max(1, Math.abs(o.a)))), g.id + '#' + seed + ' : une réponse fausse est refusée');
      } else {
        assert.ok(typeof o.a === 'string' && o.a, g.id + '#' + seed + ' : réponse texte');
        assert.ok(check(o, ' ' + o.a.toUpperCase() + ' '), g.id + '#' + seed + ' : casse et espaces ignorés');
      }
      for (const f of formulas(o.q + o.sol)) assert.doesNotMatch(TeX.mml(f), /<mtext>\\/, g.id + ' : ' + f);
    }
  }
  assert.equal(value('12,5'), 12.5); assert.equal(value('−3'), -3); assert.equal(value('3/4'), 0.75); assert.equal(value('1 024'), 1024); assert.equal(value('abc'), null);
});

test('U2 : lexique anglais ↔ français sans doublon, rangé par chapitre', () => {
  assert.ok(REV.vocab.length >= 150, REV.vocab.length + ' mots');
  const seen = new Set();
  for (const v of REV.vocab) {
    assert.ok(REV.themes[v[0]] && REV.themes[v[0]].ep === 'u2', v[1] + ' : chapitre anglais');
    assert.ok(v[1] && v[2], 'mot et traduction');
    const k = v[1].toLowerCase();
    assert.ok(!seen.has(k), 'doublon : ' + v[1]);
    seen.add(k);
  }
  const by = (id) => REV.vocab.filter((v) => v[0] === id).length;
  for (const id of ['a-net', 'a-secu', 'a-elec', 'a-ent', 'a-job']) assert.ok(by(id) >= 15, id + ' : vocabulaire');
});

test('quiz et flashcards des épreuves : thèmes connus, bonne réponse valide', () => {
  const q = REV.quiz.filter((x) => REV.themes[x[0]] && REV.themes[x[0]].ep);
  for (const id of EP) assert.ok(q.some((x) => REV.themes[x[0]].ep === id), id + ' : quiz');
  for (const x of q) { assert.ok(x[2].length >= 3 && x[3] >= 0 && x[3] < x[2].length, x[1]); }
  const f = REV.flash.filter((c) => REV.themes[c[0]] && REV.themes[c[0]].ep);
  for (const id of ['u3', 'oral']) assert.ok(f.some((c) => REV.themes[c[0]].ep === id), id + ' : flashcards');
  for (const c of REV.flash) assert.ok(REV.themes[c[0]], 'flashcard : thème ' + c[0]);
});

test('oraux : grille sur 20 et formats de chrono cohérents', () => {
  const G = REV.oral.grid;
  assert.equal(G.reduce((s, g) => s + g[1], 0), 20);
  for (const g of G) assert.ok(g[0] && g[1] > 0 && g[2] && g[3], g[0]);
  const P = REV.oral.presets;
  assert.ok(P.length >= 3 && P.some((p) => p.custom));
  for (const p of P) {
    assert.ok(p.name && p.phases.length >= 1, p.name);
    for (const ph of p.phases) {
      assert.ok(ph.name && ph.min > 0, p.name + ' / ' + ph.name);
      let last = 0;
      for (const m of ph.marks) { assert.ok(m[0] > last && m[0] < 1 && m[1], p.name + ' : repère ' + m[1]); last = m[0]; }
    }
  }
  const ths = epThemes('oral').map((t) => t.id);
  for (const k of ['o-methode', 'o-jury', 'o-e5', 'o-e6']) assert.ok(ths.includes(k), k);
});

test('application : routes, isolation de l’E4 et outils présents', () => {
  const js = read('app.js');
  assert.match(js, /case 'ep':vEp\(/);
  assert.match(js, /function thSel\(/);
  for (const f of ['vGen', 'vVocab', 'vGrille', 'vChrono', 'speak', 'genOk']) assert.match(js, new RegExp('function ' + f + '\\('), f);
  assert.match(js, /TeX\.mml/);
  // le markdown ne coupe pas une formule : |z| dans un tableau, délimiteur non fermé sans récursion infinie
  const box = vm.createContext({ TeX, ico: () => '', TH: [], THM: {}, REV: { themes: {} } }); box.window = box;
  vm.runInContext('var KX={macros:{},cache:{}};' + ['esc', 'typo', 'mathHtml', 'inl', 'table'].map((f) => js.match(new RegExp('function ' + f + '\\([\\s\\S]*?\\n(?=function |/\\*)'))[0]).join('\n') + ';var out={inl,table};', box);
  const t = box.out.table(['| Notion | Formule |', '|---|---|', R`| Module | \(|z| = \sqrt{a^2+b^2}\) |`]);
  assert.match(t, /<td>Module<\/td><td><math/);
  assert.doesNotMatch(t, /\\\(/);
  assert.match(box.out.inl(R`prix \(non fermé`), /prix/);
  assert.ok(files.includes('data/ep_oral.js'));
});

function R(s, ...v) { return String.raw(s, ...v); }

test('supports de cours personnels : jamais publiés (git, installateur, cache hors ligne)', () => {
  assert.match(read('.gitignore'), /^cours\/\s*$/m, 'cours/ ignoré par git');
  const files = require('../package.json').build.files;
  assert.ok(!files.some((f) => /^cours|\*\*\/\*$|^\*\*$/.test(f)), 'cours/ absent de l’installateur Windows');
  assert.doesNotMatch(read('sw.js'), /cours\//, 'cours/ absent du cache hors ligne');
  assert.doesNotMatch(read('scripts/build-single.js'), /cours\//, 'cours/ absent de la version un fichier');
});
