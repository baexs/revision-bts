/* Le réseau : aucun exercice perdu, et chaque exercice rattaché une seule fois. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const racine = path.join(__dirname, '..');
function donnees() {
  const html = fs.readFileSync(path.join(racine, 'index.html'), 'utf8'), c = { console }; c.window = c; c.self = c; vm.createContext(c);
  vm.runInContext(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/.exec(html)[1], c);
  for (const m of html.matchAll(/<script defer src="(data\/[^"?]+)/g)) vm.runInContext(fs.readFileSync(path.join(racine, m[1]), 'utf8'), c);
  return c.REV;
}
const REV = donnees(), Reseau = require('../data/reseau.js');
// nombre d'exercices par thème dans la version 2.5.0, relevé sur son tag
const V250 = {"uml":55,"sql":58,"ip":51,"proto":46,"wifi":35,"iot":34,"secu":44,"web":51,"prog":52,"bus":35,"phys":78,"sys":39,"m-num":6,"m-suites":6,"m-fonc":6,"m-deriv":6,"m-integ":6,"m-cplx":6,"m-proba":6,"m-mat":6,"a-net":4,"a-secu":3,"a-elec":3,"a-ent":2,"a-job":3,"a-doc":3,"a-oral":2,"o-methode":3,"o-jury":3,"o-e5":2,"o-e6":2,"m-oral":5,"m-outils":6,"m-prof":2,"c-corpus":2,"c-essai":2,"c-image":2,"c-rediger":2};
const BLANCS250 = [[1,27],[2,28],[3,27],[4,26],[5,25],[6,25]];

test('l’accueil nomme le thème d’une erreur, jamais son code', () => {
  const Planner = require('../data/planner.js'), base = { now: Date.UTC(2027, 0, 4, 10), exam: new Date(2027, 4, 11), minutes: 60, themes: [], exercises: [], fcDue: 0, fcNew: 0, labs: [] };
  const p = Planner.plan({ ...base, errors: [{ id: 'm-suites-01', t: 'm-suites', n: 'Suites', lvl: 1, d: 0 }] }), e = p.steps.find((s) => s.kind === 'err');
  assert.match(e.why, /Suites/); assert.doesNotMatch(e.why, /m-suites/);
});

test('aucun exercice perdu depuis la 2.5.0', () => {
  for (const id of Object.keys(V250)) assert.ok(REV.themes[id] && REV.themes[id].ex.length >= V250[id], id + ' : il manque des exercices');
  for (const [id, n] of BLANCS250) assert.ok(REV.blancs.find((b) => b.id === id).q.length >= n, 'sujet blanc ' + id);
  const ex = Object.values(V250).reduce((a, b) => a + b, 0), bl = BLANCS250.reduce((a, b) => a + b[1], 0);
  assert.deepStrictEqual([ex, bl, ex + bl], [677, 158, 835]);
});

test('chaque exercice d’un thème rattaché est dans un seul chapitre', () => {
  for (const [id, r] of Object.entries(Reseau.RATTACHE)) {
    const t = REV.themes[id], vus = [...r.c.flat(), ...(r.m || [])].sort((a, b) => a - b);
    assert.strictEqual(r.c.length, t.fiche.length, id + ' : une liste par chapitre');
    assert.deepStrictEqual(vus, Array.from(t.ex, (_, i) => i + 1), id + ' : chaque exercice une fois, et une seule');
  }
});

test('la salle contient les 835 exercices, une seule fois chacun', () => {
  const S = Reseau.secteurs(REV), ids = S.flatMap((s) => s.zones.flatMap((z) => z.baies.flatMap((b) => b.ex)));
  assert.strictEqual(ids.length, 835); assert.strictEqual(new Set(ids).size, 835);
  for (const id of ids) { const m = /^(.+)-(\d+)$/.exec(id), b = /^b(\d)$/.exec(m[1]), L = b ? REV.blancs.find((x) => x.id === +b[1]).q : REV.themes[m[1]].ex; assert.ok(L[m[2] - 1], id); }
  for (const s of S) for (const z of s.zones) { assert.ok(z.baies.length && z.nom, z.id); for (const b of z.baies) assert.ok(b.ex.length && b.ex.length <= Reseau.MAX && b.nom && b.court.length < 40 && !b.provisoire, z.id + ' ' + b.nom); }
  for (const id of REV.epOrder) assert.ok(Reseau.RATTACHE[id], id + ' : exercices lus et rattachés à la main');
  assert.strictEqual(new Set(S.flatMap((s) => s.zones.map((z) => z.id))).size, S.reduce((n, s) => n + s.zones.length, 0));
});

test('l’état d’un voyant suit le dernier essai', () => {
  assert.deepStrictEqual([undefined, {}, { a: 'brouillon' }, { ko: 1, last: 'ko' }, { ok: 1, ko: 2, last: 'ok' }].map(Reseau.etat), [0, 0, 0, 1, 2]);
});

const R = path.join(__dirname, '..'), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\r\n/g, '\n'), app = lire('app.js'), sw = lire('sw.js'), html = lire('index.html');

test('rien de 3D dans la page de départ, et CSP inchangée', () => {
  assert.ok(!/three|reseau\/[\w.-]+\.js/.test(html.replace(/data\/reseau\.js/g, ''))); assert.ok(!/<script[^>]+type="module"/.test(html)); assert.match(app, /import\('\.\/reseau\/reseau\.js'/);
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(html)[1]; assert.match(csp, /default-src 'self'/);
  assert.deepStrictEqual(/script-src ([^;]+)/.exec(csp)[1].split(' ').filter((x) => !/^'sha256-/.test(x)).sort(), ["'self'", "'wasm-unsafe-eval'"]);
});

test('la salle : aucune adresse extérieure, aucun code évalué, textes posés sans HTML', () => {
  for (const f of fs.readdirSync(path.join(R, 'reseau')).filter((x) => /\.js$/.test(x))) { const s = lire('reseau/' + f); assert.ok(!/https?:\/\//.test(s), f); assert.ok(!/\beval\(|new Function/.test(s), f); }
  assert.deepStrictEqual([...lire('reseau/reseau.js').matchAll(/innerHTML = ([^;]+);/g)].map((m) => m[1]), ['api.ico(t)']);
});

test('hors ligne et appli Windows : tous les fichiers de la salle sont livrés', () => {
  const permis = new RegExp(/const ALLOWED = \/(.+)\/;/.exec(lire('desktop/main.js'))[1]), build = JSON.parse(lire('package.json')).build.files;
  for (const f of fs.readdirSync(path.join(R, 'reseau'))) { assert.ok(sw.includes("'./reseau/" + f + "'"), f + ' dans sw.js'); assert.ok(permis.test('/reseau/' + f), f + ' servi par l’appli Windows'); }
  assert.ok(permis.test('/vendor/three/three-188.js')); assert.ok(build.includes('reseau/**')); assert.ok(!permis.test('/reseau/../cours/x.js')); assert.match(sw, /vendor\/three\/three-188\.js/);
  assert.match(sw, /e4-vendor-py314-sql117-clang22-wasi042/, 'le cache des moteurs garde son nom : pas de nouveau téléchargement de 110 Mo');
  assert.match(lire('vendor/three/LICENSE.txt'), /MIT/); assert.strictEqual(JSON.parse(lire('package.json')).devDependencies.three, '0.188.0');
});

/* ---------- les intrus ---------- */
const appli = fs.readFileSync(path.join(racine, 'app.js'), 'utf8').replace(/\r\n/g, '\n'), fiches = appli.slice(appli.indexOf('var SECRETS={'), appli.indexOf('function rzSecret('));
test('chaque intrus a sa place dans la salle, sa notion et son cours', () => {
  const lieux = [.../\['(\w+)', '([\w-]+)', (\d+)\]/g[Symbol.matchAll](/LIEUX = (.+);/.exec(fs.readFileSync(path.join(racine, 'reseau/secrets.js'), 'utf8'))[1])].map((m) => [m[1], m[2], +m[3]]);
  const noms = [...fiches.matchAll(/^ {2}(\w+):\{n:/gm)].map((m) => m[1]);
  assert.deepStrictEqual(lieux.map((l) => l[0]), ['theiere', 'canard', 'cable', 'chat']); assert.deepStrictEqual([...noms].sort(), lieux.map((l) => l[0]).sort());
  const zones = [].concat(...Array.from(Reseau.secteurs(REV, (t) => t.name)).map((s) => Array.from(s.zones)));
  for (const [id, z, c] of lieux) { const Z = zones.find((x) => x.id === z); assert.ok(Z && Z.baies.some((b) => b.chap === c), id + ' : baie introuvable'); }
  for (const [, t] of fiches.matchAll(/lien:\['#t\/([\w-]+)'/g)) assert.ok(REV.themes[t], 'cours ' + t);
  assert.match(appli, /Les intrus de la salle/, 'la version en liste les donne tous');
});
test('les exemples des intrus sont justes', () => {
  const m = /consomme (\d+) kWh, dont (\d+) kWh.*?<strong>([\d,]+)<\/strong>.*?dépense ([\d,]+) kWh/.exec(fiches), n = (x) => +x.replace(',', '.');
  assert.strictEqual(n(m[1]) / n(m[2]), n(m[3])); assert.ok(Math.abs(n(m[1]) / n(m[2]) - 1 - n(m[4])) < 1e-9);
  let tours = 0; for (let i = 0; i <= 5; i++) tours++; assert.strictEqual(tours, 6); assert.match(fiches, /Cela fait 6 tours : la case 5 n’existe pas/);
  assert.match(fiches, /418 I’m a teapot/); assert.match(fiches, /RFC 2324/); assert.match(fiches, /18 à 27 °C/);
});
test('rien ne se calcule quand rien ne bouge, et les animations réduites sont respectées', () => {
  const r = fs.readFileSync(path.join(racine, 'reseau/reseau.js'), 'utf8'); assert.strictEqual((r.match(/requestAnimationFrame\(/g) || []).length, 1, 'une seule boucle');
  assert.match(r, /if \(!raf && monte\)/); assert.match(r, /if \(calme \|\| !ms\)/); assert.match(appli, /vue\?vue==='liste':RM/);
});
