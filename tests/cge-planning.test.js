// CGE (culture générale et expression) et page « Mes épreuves »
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
const all = (id) => JSON.stringify(REV.themes[id]);

test('espace CGE au même format que U2/U3', () => {
  const e = REV.epreuves.find((x) => x.id === 'cge');
  assert.ok(e && e.tools.some((t) => t[0] === '#ep/cge/chrono'));
  const ids = REV.epOrder.filter((t) => REV.themes[t].ep === 'cge');
  assert.deepEqual(Array.from(ids), ['c-corpus', 'c-essai', 'c-image', 'c-rediger']);
  for (const id of ids) assert.ok(!REV.order.includes(id), id + ' hors progression E4');
  assert.ok(REV.flash.filter((c) => /^c-/.test(c[0])).length >= 10, 'flashcards CGE');
  assert.ok(REV.quiz.filter((q) => /^c-/.test(q[0])).length >= 5, 'quiz CGE');
  assert.ok(read('sw.js').includes("'./data/ep_cge.js'"));
});

test('méthodes : corpus 15/15/15/45, essai 15/30/45, plans selon le type de sujet', () => {
  const corpus = REV.themes['c-corpus'].fiche[0].memo;
  assert.deepEqual([...corpus.matchAll(/\*\*(\d+) min\*\*/g)].map((m) => +m[1]), [15, 15, 15, 45]);
  const essai = REV.themes['c-essai'].fiche[0].memo;
  assert.deepEqual([...essai.matchAll(/\*\*(\d+) min\*\*/g)].map((m) => +m[1]), [15, 30, 45]);
  const plans = REV.themes['c-essai'].fiche[1].memo;
  assert.match(plans, /Donner son avis[\s\S]*Pour \/ contre/);
  assert.match(plans, /Expliquer[\s\S]*Thématique[\s\S]*causes \/ conséquences/);
  const verbes = REV.themes['c-corpus'].fiche[1].memo;
  for (const v of ['Identifier', 'Expliquer', 'Comparer', 'Montrer']) assert.ok(verbes.includes(v), v);
});

test('lecture d’image en 5 points, modèles rédigés et connecteurs', () => {
  const img = REV.themes['c-image'].fiche[0].memo;
  ['Paratexte', 'Couleurs', 'Composition', 'Éléments', 'Message'].forEach((k, i) => assert.ok(img.includes('**' + (i + 1) + '. ' + k + '**'), k));
  const red = all('c-rediger');
  for (const k of ['Accroche', 'Problématique', 'Annonce du plan', 'Idée', 'Exemple', 'Bilan', 'Transition', 'ouverture', 'Opposer', 'Conséquence', 'Concéder']) assert.ok(red.includes(k), k);
  assert.ok((red.match(/Exemple rédigé|Exemple de conclusion/g) || []).length >= 2, 'exemples rédigés');
  const titles = ['c-corpus', 'c-essai', 'c-image', 'c-rediger'].flatMap((id) => REV.themes[id].ex.map((e) => e[1]));
  for (const t of ['Trouver le verbe', 'Reconnaître le type de sujet', 'Écrire une accroche', 'Construire un plan', 'Analyser une image décrite', 'Choisir le bon connecteur']) assert.ok(titles.includes(t), t);
});

test('chrono CGE : 3 h ou 4 h, étapes enchaînées automatiquement', () => {
  const [p3, p4] = REV.cge.presets;
  const sum = (p) => p.phases.reduce((s, x) => s + x.min, 0);
  assert.equal(sum(p3), 180); assert.equal(sum(p4), 240);
  assert.ok(p3.auto && p4.auto, 'enchaînement automatique');
  assert.equal(p3.phases.length, 7);
  p3.phases.forEach((ph, i) => assert.equal(p4.phases[i].min * 3, ph.min * 4, ph.name + ' : ×4/3'));
  const js = read('app.js');
  assert.match(js, /p\.auto&&CH\.run&&left<=0/, 'passage automatique à l’étape suivante');
  assert.match(js, /if\(p\[1\]==='chrono'\)return vChrono\(e,id==='cge'\?'cge':'oral'\)/);
});

test('Mes épreuves : planning dans la progression, texte honnête sur la synchronisation, compte à rebours, liens', () => {
  const js = read('app.js');
  assert.match(js, /case 'mesepreuves':vMesEp\(\)/);
  assert.match(js, /navA\('mesepreuves'/);
  assert.match(js, /S\.mesep\.push\(/, 'enregistré dans l’état local (localStorage)');
  // le planning fait partie de la progression synchronisée : ne pas promettre qu'il reste sur l'appareil
  assert.doesNotMatch(js, /envoyées nulle part/); assert.match(js, /Avec un compte, elles te suivent/);
  assert.match(js, /id="mecd"/, 'compte à rebours');
  for (const h of ['#blancs', '#t/phys', '#ep/u3', '#ep/u3/sujet', '#ep/u2', '#ep/cge', '#ep/oral']) assert.ok(js.includes("'" + h + "'"), 'lien ' + h);
  assert.match(js, /esc\(mepSalle\(x\)\)/); assert.match(js, /esc\(n\.l\|\|K\[1\]\)/);
  // aucune donnée de planning dans le dépôt
  for (const f of fs.readdirSync(path.join(root, 'data'))) assert.doesNotMatch(read('data/' + f), /mesep/, f);
  assert.doesNotMatch(read('sw.js'), /mesep/);
});
