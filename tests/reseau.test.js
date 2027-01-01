/* Le réseau : aucun exercice perdu, et chaque exercice rattaché une seule fois. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm'), { pathToFileURL } = require('url');
const racine = path.join(__dirname, '..');
function donnees() {
  const html = fs.readFileSync(path.join(racine, 'index.html'), 'utf8'), c = { console }; c.window = c; c.self = c; vm.createContext(c);
  vm.runInContext(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/.exec(html)[1], c);
  for (const m of html.matchAll(/<script defer src="(data\/[^"?]+)/g)) vm.runInContext(fs.readFileSync(path.join(racine, m[1]), 'utf8'), c);
  return c.REV;
}
const REV = donnees();
// nombre d'exercices par thème dans la version 2.5.0, relevé sur son tag
const V250 = {"uml":55,"sql":58,"ip":51,"proto":46,"wifi":35,"iot":34,"secu":44,"web":51,"prog":52,"bus":35,"phys":78,"sys":39,"m-num":6,"m-suites":6,"m-fonc":6,"m-deriv":6,"m-integ":6,"m-cplx":6,"m-proba":6,"m-mat":6,"a-net":4,"a-secu":3,"a-elec":3,"a-ent":2,"a-job":3,"a-doc":3,"a-oral":2,"o-methode":3,"o-jury":3,"o-e5":2,"o-e6":2,"m-oral":5,"m-outils":6,"m-prof":2,"c-corpus":2,"c-essai":2,"c-image":2,"c-rediger":2};
const BLANCS250 = [[1,27],[2,28],[3,27],[4,26],[5,25],[6,25]];

test('aucun exercice perdu depuis la 2.5.0', () => {
  for (const id of Object.keys(V250)) assert.ok(REV.themes[id] && REV.themes[id].ex.length >= V250[id], id + ' : il manque des exercices');
  for (const [id, n] of BLANCS250) assert.ok(REV.blancs.find((b) => b.id === id).q.length >= n, 'sujet blanc ' + id);
  const ex = Object.values(V250).reduce((a, b) => a + b, 0), bl = BLANCS250.reduce((a, b) => a + b[1], 0);
  assert.deepStrictEqual([ex, bl, ex + bl], [677, 158, 835]);
});

test('chaque exercice d’un thème rattaché est dans une seule baie', async () => {
  const { RATTACHEMENT, identifiant } = await import(pathToFileURL(path.join(racine, 'reseau', 'rattachement.js')));
  for (const [id, r] of Object.entries(RATTACHEMENT)) {
    const t = REV.themes[id], vus = [...r.chapitres.flat(), ...r.melange].sort((a, b) => a - b);
    assert.strictEqual(r.chapitres.length, t.fiche.length, id + ' : une liste par chapitre');
    assert.ok(r.chapitres.every((c) => c.length), id + ' : aucun chapitre vide');
    assert.deepStrictEqual(vus, Array.from(t.ex, (_, i) => i + 1), id + ' : chaque exercice une fois, et une seule');
  }
  assert.strictEqual(identifiant('proto', 7), 'proto-07');
});
