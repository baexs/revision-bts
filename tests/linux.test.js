// Labs d'administration Linux : chaque lab échoue au départ et réussit avec sa solution.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../lab/linux/all.js');
const L = require('../lab/linux/labs.js');

test('au moins 15 labs Linux, identifiants uniques', () => {
  assert.ok(L.LABS.length >= 15, L.LABS.length + ' labs');
  assert.equal(new Set(L.LABS.map((l) => l.id)).size, L.LABS.length);
});
for (const lab of L.LABS) {
  test('lab Linux « ' + lab.title + ' » : échec au départ, réussite avec la solution', () => {
    const t = L.build(lab);
    assert.equal(L.check(lab, t).ok, false, 'déjà réussi sans rien faire');
    L.solve(lab, t);
    const bad = L.check(lab, t).res.filter((r) => !r.ok).map((r) => r.label + ' → ' + r.why);
    assert.deepEqual(bad, []);
    assert.ok(lab.brief && lab.hints.length && L.solText(lab));
  });
}
