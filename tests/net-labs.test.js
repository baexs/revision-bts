// Chaque lab guidé doit échouer au départ et réussir une fois la solution appliquée.
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lab/net/labs.js');
const { Net } = require('../lab/net/engine.js');

test('au moins 15 labs, identifiants uniques', () => {
  assert.ok(L.LABS.length >= 15, L.LABS.length + ' labs');
  assert.equal(new Set(L.LABS.map((l) => l.id)).size, L.LABS.length);
});

for (const lab of L.LABS) {
  test('lab « ' + lab.title + ' » : échec au départ, réussite après correction', () => {
    const net = L.build(lab);
    const before = L.check(lab, net);
    assert.equal(before.ok, false, 'le lab est déjà réussi sans rien faire');
    L.solve(lab, net);
    const after = L.check(lab, net);
    const bad = after.res.filter((r) => !r.ok).map((r) => r.label + ' → ' + r.why);
    assert.deepEqual(bad, []);
    // la topologie survit à une sauvegarde / un rechargement (JSON)
    const net2 = new Net(JSON.parse(JSON.stringify(net.toJSON())));
    const again = L.check(lab, net2);
    assert.deepEqual(again.res.filter((r) => !r.ok).map((r) => r.label + ' → ' + r.why), []);
    assert.ok(lab.brief && lab.hints.length && (lab.sol || lab.solution));
  });
}
