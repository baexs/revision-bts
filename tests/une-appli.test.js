/* Une seule appli : chaque carte, chaque question et chaque labo mène à un chapitre, et rien n'est perdu en route. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const racine = path.join(__dirname, '..'), lire = (f) => fs.readFileSync(path.join(racine, f), 'utf8');
const c = { console }; c.window = c; c.self = c; vm.createContext(c);
vm.runInContext(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/.exec(lire('index.html'))[1], c);
for (const m of lire('index.html').matchAll(/<script defer src="(data\/[^"?]+)/g)) vm.runInContext(lire(m[1]), c);
const REV = c.REV, Reseau = require('../data/reseau.js'), app = lire('app.js'), moteur = lire('reseau/reseau.js');

test('cartes, questions et réflexes : rattachés une seule fois, à un vrai chapitre du même thème', () => {
  const vus = new Map();
  for (const [t, L] of Object.entries(Reseau.CARTES)) {
    assert.strictEqual(L.length, REV.themes[t].fiche.length, t + ' : une liste par chapitre');
    L.forEach((l, i) => l.split(' ').filter(Boolean).forEach((id) => { assert.ok(!vus.has(id), id + ' rattaché deux fois'); vus.set(id, t);
      const x = { q: REV.quiz, f: REV.flash, p: REV.prio }[id[0]][+id.slice(1)]; assert.ok(x, id + ' : introuvable'); if (id[0] === 'q' && !/^m-/.test(t)) assert.strictEqual(x[0], t, id + ' : autre thème'); /* l’oral de maths partage ses questions entre fiches */ }));
  }
  const orphelins = REV.quiz.map((_, i) => 'q' + i).concat(REV.flash.map((_, i) => 'f' + i)).filter((k) => !vus.has(k));
  assert.strictEqual(Array.from(orphelins).sort().join(), 'f13,q4', 'deux cartes de physique restent rattachées au thème entier');
});

test('labos : chaque lien mène à un exercice qui existe, avec le même titre', () => {
  global.NetAddr = require('../lab/net/addr.js');
  const l = (f) => require('../lab/' + f), idx = (L) => new Map(L.map((x) => [x.id, x.title]));
  const M = { net: idx(l('net/labs.js').LABS), cap: idx(l('net/capex.js').LIST), linux: idx(l('linux/labs.js').LABS), code: idx(l('codeex.js').LIST), term: idx(l('term.js').TEX), iot: idx(l('iot/iotex.js').LIST), phys: idx(l('phys/physex.js').LIST), uml: idx(l('uml.js').EXS) };
  let n = 0;
  for (const [t, L] of Object.entries(Reseau.LABOS)) { assert.strictEqual(L.length, REV.themes[t].fiche.length, t);
    L.forEach((_, i) => Reseau.labos(t, i).forEach((x) => { n++; const k = x.k.indexOf(':'), a = x.k.slice(0, k), id = x.k.slice(k + 1); assert.ok(x.t, x.k + ' : sans titre'); if (M[a]) { assert.ok(M[a].has(id), x.k + ' : introuvable'); assert.strictEqual(x.t, M[a].get(id), x.k); assert.ok(x.cle, x.k); } else if (a === 'schema') assert.ok(require('../data/schemas.js').S[id], x.k); else assert.match(a, /^(outil|gen)$/); })); }
  assert.ok(n > 80, n + ' liens');
});

test('cours lus : une clé à plat, fusionnée entre appareils sans rien perdre', () => {
  const Core = require('../sync-core.js');
  assert.match(app, /S\.lu=S\.lu\|\|\{\}/); assert.match(app, /k in S\.lu\?!!S\.lu\[k\]:!!\(S\.th\[t\]\|\|\{\}\)\.revu/, 'un thème déjà « Revu » garde ses cours lus');
  const T0 = 1.7e12, suivi = (lu) => { const d = { doc: Core.makeDoc({ lu, ex: {} }, {}, {}) }, r = Core.track(d.doc, null, {}, T0); d.doc.meta = r.meta; d.snap = r.snap; return d; };
  const change = (d, f, t) => { f(d.doc.state.lu); const r = Core.track(d.doc, d.snap, d.doc.meta, t); d.doc.meta = r.meta; d.snap = r.snap; };
  const A = suivi({ 'proto:3': T0 }), B = suivi({ 'proto:3': T0 });
  change(A, (l) => { l['ip:0'] = T0 + 5000; }, T0 + 5000); change(B, (l) => { l['sql:1'] = T0 + 6000; }, T0 + 6000); change(B, (l) => { l['proto:3'] = 0; }, T0 + 7000);
  const attendu = { 'proto:3': 0, 'ip:0': T0 + 5000, 'sql:1': T0 + 6000 };
  assert.deepStrictEqual({ ...Core.merge(A.doc, B.doc).doc.state.lu }, attendu, 'les lectures des deux appareils, et la marque retirée le reste'); assert.deepStrictEqual({ ...Core.merge(B.doc, A.doc).doc.state.lu }, attendu);
  const V = { doc: Core.makeDoc({ ex: { 'ip-01': { ok: 1 } } }, {}, {}) }; assert.deepStrictEqual({ ...Core.merge(A.doc, V.doc).doc.state.lu }, { 'proto:3': T0, 'ip:0': T0 + 5000 }, 'une ancienne version sans cours lus n’efface rien');
});

test('la salle, la liste et les pages utilisent les mêmes actions', () => {
  for (const k of ['cleCours', 'lu', 'actions', 'labos', 'page']) { assert.match(moteur, new RegExp('api\\.' + k + '\\(')); assert.match(app, new RegExp('RZAPI=\\{[\\s\\S]{0,400}' + k + ':')); }
  assert.ok((app.match(/baieBtns\(/g) || []).length >= 4, 'liste, cours, cartes et quiz');
  assert.match(app, /cle&&!lu\?'cours'/, 'le cours est mis en avant tant qu’il n’est pas lu');
  assert.match(app, /'Commencer'\)/); assert.match(app, /'Voir le cours'/);
});

test('mise en forme : italique et multiplicités UML rendues, jamais d’astérisque perdu', () => {
  const src = /function inl\(s\)\{[\s\S]*?\n(?=function |\/\/ )/.exec(app)[0], ctx = { window: {}, typo: (x) => x, esc: (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;'), ico: () => '' }; vm.createContext(ctx); vm.runInContext(src + ';this.inl=inl', ctx);
  assert.strictEqual(ctx.inl('HTTP est **sans état** (*stateless*) : voir.'), 'HTTP est <strong>sans état</strong> (<em>stateless</em>) : voir.');
  assert.strictEqual(ctx.inl('une Serre **1 —— 0..*** Capteur'), 'une Serre <strong>1 —— 0..*</strong> Capteur');
  assert.strictEqual(ctx.inl('2 * 3 * 4, COUNT(*) et 0 2 * * *'), '2 * 3 * 4, COUNT(*) et 0 2 * * *');
  assert.strictEqual(ctx.inl('la table {{cours:4.3}}. Ensuite'), 'la table. <span class="chip src">4.3</span> Ensuite');
});

test('cartes d’une baie : noter une carte passe à la suivante, au doigt comme au clavier', () => {
  // l'adresse est #flash/<thème>/<chapitre> : une comparaison exacte avec « flash » bloquait sur la première carte
  const corps = /function surCartes\(\)\{[^\n]*\}\r?\nfunction fcNext\(\)\{[^\n]*\}/.exec(app)[0];
  for (const route of ['flash', 'flash/web/0']) {
    const ctx = { peint: 0, fin: 0, curRoute: () => route, FCS: { queue: ['a'], cur: 'z' } }; vm.createContext(ctx);
    vm.runInContext('function fcPaint(){peint++}function vFlash(){fin++}function anime(f){f()}' + corps + ';fcNext();fcNext();', ctx);
    assert.deepStrictEqual([ctx.peint, ctx.fin], [1, 1], route);
  }
  assert.ok(!/curRoute\(\)===?'flash'/.test(app) && !/r==='flash'&&FCS/.test(app));
});

test('questions « 1. … 2. … » : une réponse par partie en maths et en anglais, sans rien perdre', () => {
  const src = app.replace(/\r/g, ''), ctx = {}; vm.createContext(ctx);
  vm.runInContext(/function qParts[\s\S]*?\n(?=function dockHTML)/.exec(src)[0], ctx);
  const q = '1. Exprimer \\(u_n\\). 2. Calculer \\(2. 3\\).', P = ctx.qParts(q, 'u3').p;
  assert.strictEqual(P.map((p) => p.k + ':' + p.t).join('|'), '1:Exprimer \\(u_n\\).|2:Calculer \\(2. 3\\).');
  assert.strictEqual(ctx.qParts(q).p.length, 1, 'ailleurs : énoncé en un bloc');
  assert.strictEqual(ctx.ansSplit(P, ctx.ansJoin(P, ['x = 3', 'y\n\nz'])).join('|'), 'x = 3|y\n\nz');
  assert.strictEqual(ctx.ansSplit(P, 'une ancienne réponse').join('|'), 'une ancienne réponse|', 'réponse écrite avant : gardée');
  for (const t in REV.themes) for (const e of REV.themes[t].ex) { const r = ctx.qParts(e[3] || e.q, REV.themes[t].ep); assert.ok(r.p.every((p) => p.t), t); }
});
