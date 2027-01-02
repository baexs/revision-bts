// Barème des sujets blancs et écrans de l'épreuve (3.2)
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const lis = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), js = lis('app.js'), B = require('../data/baremes.js');
const ctx = { REV: { blancs: [] }, console }; ctx.window = ctx; vm.createContext(ctx);
const html = lis('index.html'); vm.runInContext(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/.exec(html)[1], ctx);
for (const f of ['blancs1', 'blancs2', 'blancs3']) vm.runInContext(lis('data/' + f + '.js'), ctx);
const blancs = ctx.REV.blancs;

test('barème : une ligne par question, et le total de chaque question est respecté', () => {
  let n = 0; assert.equal(blancs.length, 6);
  for (const b of blancs) { assert.equal(B[b.id].length, b.q.length, 'sujet ' + b.id);
    b.q.forEach((q, i) => { n++; const l = B[b.id][i], s = Math.round(l.reduce((a, x) => a + x[0], 0) * 100) / 100;
      assert.equal(s, q[8], `sujet ${b.id}, question ${i + 1}`); assert.ok(l.length >= 2, `sujet ${b.id}, question ${i + 1} : au moins deux éléments`);
      for (const x of l) assert.ok(x[0] > 0 && x[1].length > 2); }); }
  assert.equal(n, 158);
});
test('barème : les adresses et les trames citées se trouvent dans le corrigé ou le sujet', () => {
  const sans = (t) => String(t).replace(/[\s*\u202f\u00a0]/g, '').toLowerCase();
  for (const b of blancs) b.q.forEach((q, i) => { const src = sans(q.join(' ') + JSON.stringify(b.docs) + b.ctx);
    for (const [, t] of B[b.id][i]) for (const m of t.match(/\b\d{1,3}(?:\.\d{1,3}){3}(?:\/\d+)?|0x[0-9A-F]+|\b(?:[0-9A-F]{2} ){3,}[0-9A-F]{2}\b/g) || []) {
      const c = sans(m), ip = c.split('/')[0]; // une route s'écrit « adresse | /masque » dans un tableau
      assert.ok(src.includes(c) || (src.includes(ip) && src.includes('/' + c.split('/')[1])), `sujet ${b.id}, question ${i + 1} : ${m}`); } });
});
test('épreuve : le format des passages enregistrés ne change pas', () => {
  assert.match(js, /S\.exams\.push\(\{id:E\.id,d:Date\.now\(\),note:note,per:per\}\)/);
  assert.match(js, /S\.examCur=\{id:eid,dur:\+\$\('#edur'\)\.value,start:Date\.now\(\),phase:'run',ans:\{\},grade:\{\}\}/);
  // une épreuve commencée en 3.1 n'a ni éléments cochés, ni temps, ni question courante
  assert.match(js, /if\(!l\)return \(E\.grade\[i\]\|\|0\)\*b\.qs\[i\]\.pts/);
});
test('épreuve : le barème est présenté comme celui de l’appli, et embarqué hors ligne', () => {
  assert.match(js, /pas un barème officiel/); assert.match(lis('sw.js'), /\.\/data\/baremes\.js/); assert.match(html, /data\/baremes\.js/);
});

test('les feuilles : aucune méthode qui n’existe pas (la grille de l’épreuve restait bloquée au téléphone)', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8');
  assert.ok(!/\.fermer\(/.test(app), 'UI.feuille() rend { el, corps, ferme, empile, titre }');
});
