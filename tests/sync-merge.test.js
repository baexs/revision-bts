// Synchronisation : fusion par élément (sync-core.js), sans réseau
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../sync-core.js');

const T0 = 1.7e12;                      // une date en millisecondes
// un appareil : état + suivi des modifications dans le temps
function device(state, lab) {
  const d = { doc: C.makeDoc(state, lab || {}, {}), snap: null };
  const r = C.track(d.doc, null, {}, T0); d.doc.meta = r.meta; d.snap = r.snap;
  return d;
}
function edit(d, fn, t) { fn(d.doc.state, d.doc.lab); const r = C.track(d.doc, d.snap, d.doc.meta, t); d.doc.meta = r.meta; d.snap = r.snap; return r.changed; }

test('compte vide : rien n’est perdu, tout part de l’appareil', () => {
  const A = device({ ex: { 'ip-1': { ok: 2, last: 'ok' } }, notes: { ip: 'masques' }, g: { xp: 40 } });
  const r = C.merge(A.doc, C.makeDoc({}, {}, {}));
  assert.deepEqual(r.doc.state, A.doc.state);
  assert.equal(r.stats.onlyA, 3); assert.equal(r.stats.onlyB, 0);
});

test('appareil vide : on récupère tout le compte', () => {
  const B = device({ ex: { 'sql-2': { ok: 1 } }, fc: { cards: { q1: { due: T0 + 5, n: 2 } } } });
  const r = C.merge(C.makeDoc({}, {}, {}), B.doc);
  assert.deepEqual(r.doc.state, B.doc.state);
  assert.equal(r.stats.onlyB, 2);
});

test('conflit : par élément, la version la plus récente gagne (dans les deux sens)', () => {
  const A = device({ ex: { a: { ok: 1 }, b: { ok: 1 } } }), B = device({ ex: { a: { ok: 1 }, b: { ok: 1 } } });
  edit(A, (s) => { s.ex.a = { ok: 5, last: 'ok' }; }, T0 + 2000);       // A modifie a plus tard
  edit(B, (s) => { s.ex.a = { ok: 3, last: 'ko' }; }, T0 + 1000);
  edit(B, (s) => { s.ex.b = { ok: 9 }; }, T0 + 3000);                     // B modifie b plus tard
  edit(A, (s) => { s.ex.b = { ok: 2 }; }, T0 + 1500);
  const r = C.merge(A.doc, B.doc);
  assert.deepEqual(r.doc.state.ex.a, { ok: 5, last: 'ok' });
  assert.deepEqual(r.doc.state.ex.b, { ok: 9 });
  assert.equal(r.stats.conflicts, 2); assert.equal(r.stats.fromA, 1); assert.equal(r.stats.fromB, 1);
  // la fusion est la même quel que soit le sens
  assert.deepEqual(C.merge(B.doc, A.doc).doc.state, r.doc.state);
});

test('aucune perte : éléments propres à chaque appareil, historiques réunis, compteurs au maximum', () => {
  const A = device({ notes: { ip: 'A' }, quiz: [{ d: 1, s: 3, n: 5 }], g: { xp: 120, days: { '2026-12-01': 30 } } });
  const B = device({ notes: { sql: 'B' }, quiz: [{ d: 2, s: 5, n: 5 }], g: { xp: 90, days: { '2026-12-02': 20 } } });
  edit(A, (s) => { s.g.xp = 150; s.g.days['2026-12-03'] = 10; }, T0 + 10);
  edit(B, (s) => { s.quiz.push({ d: 3, s: 4, n: 5 }); }, T0 + 20);
  const r = C.merge(A.doc, B.doc).doc.state;
  assert.deepEqual(r.notes, { ip: 'A', sql: 'B' });
  assert.deepEqual(r.quiz.map((q) => q.d), [1, 2, 3]);
  assert.equal(r.g.xp, 150);
  assert.deepEqual(Object.keys(r.g.days).sort(), ['2026-12-01', '2026-12-02', '2026-12-03']);
});

test('suppression : une suppression récente gagne, une ancienne ne fait pas disparaître une donnée plus récente', () => {
  const A = device({ err: { e1: { n: 1, d: T0 }, e2: { n: 1, d: T0 } } }), B = device({ err: { e1: { n: 1, d: T0 }, e2: { n: 1, d: T0 } } });
  edit(A, (s) => { delete s.err.e1; }, T0 + 5000);                        // erreur corrigée sur A
  edit(A, (s) => { delete s.err.e2; }, T0 + 1000);                        // suppression ancienne…
  edit(B, (s) => { s.err.e2 = { n: 2, d: T0 + 3000 }; }, T0 + 3000);      // …mais B l’a modifiée après
  const r = C.merge(A.doc, B.doc);
  assert.ok(!('e1' in r.doc.state.err), 'e1 supprimée');
  assert.deepEqual(r.doc.state.err.e2, { n: 2, d: T0 + 3000 });
  assert.ok(r.doc.meta['state/err/e1'] < 0, 'la suppression est mémorisée');
});

test('hors ligne : des modifications faites des deux côtés sans réseau sont rattrapées', () => {
  const base = { ex: { a: { ok: 1 } }, fc: { cards: { c1: { n: 1 } } } };
  const A = device(JSON.parse(JSON.stringify(base))), B = device(JSON.parse(JSON.stringify(base)));
  // A hors ligne : plusieurs sauvegardes ; B en ligne entre-temps
  edit(A, (s) => { s.ex.x = { ok: 1 }; }, T0 + 100);
  edit(A, (s) => { s.fc.cards.c2 = { n: 1 }; }, T0 + 200);
  edit(B, (s) => { s.fc.cards.c1 = { n: 4 }; }, T0 + 150);
  const server = C.merge(B.doc, C.makeDoc({}, {}, {})).doc;                // ce que B a envoyé
  const r = C.merge(A.doc, server).doc;                                    // A revient en ligne
  assert.deepEqual(r.state.ex, { a: { ok: 1 }, x: { ok: 1 } });
  assert.deepEqual(r.state.fc.cards, { c1: { n: 4 }, c2: { n: 1 } });
  // une seconde synchronisation ne change plus rien (stable)
  assert.ok(C.sameContent(C.merge(r, server).doc, r));
});

test('suivi local : seules les vraies modifications sont datées', () => {
  const A = device({ ex: { a: { ok: 1 } } });
  assert.equal(edit(A, () => {}, T0 + 10), false);
  assert.equal(edit(A, (s) => { s.ex.a.ok = 2; }, T0 + 20), true);
  assert.equal(A.doc.meta['state/ex/a'], T0 + 20);
});

test('confirmation demandée seulement si les deux progressions sont remplies et très différentes', () => {
  const big = (p, n) => { const ex = {}; for (let i = 0; i < n; i++) ex[p + i] = { ok: 1 }; return ex; };
  const A = device({ ex: big('a', 30) }), B = device({ ex: big('b', 30) });
  const r = C.merge(A.doc, B.doc);
  assert.equal(C.needsConfirm(A.doc, B.doc, r.stats), true);
  const small = device({ ex: big('b', 3) });
  assert.equal(C.needsConfirm(A.doc, small.doc, C.merge(A.doc, small.doc).stats), false);
  const same = device({ ex: big('a', 30) });
  assert.equal(C.needsConfirm(A.doc, same.doc, C.merge(A.doc, same.doc).stats), false);
});

test('validation : format, version et taille maximale (512 Ko)', () => {
  assert.equal(C.validate(C.makeDoc({ ex: {} }, {}, {})).ok, true);
  assert.equal(C.validate({ app: 'autre', v: 2, state: {}, meta: {} }).ok, false);
  assert.equal(C.validate({ app: 'btsE4rev', v: 3, state: {}, meta: {} }).reason, 'version');
  assert.equal(C.validate({ app: 'btsE4rev', v: 2, state: [], meta: {} }).ok, false);
  assert.equal(C.validate({ app: 'btsE4rev', v: 2, state: {}, meta: { x: 'pas un nombre' } }).ok, false);
  const huge = C.makeDoc({ notes: { x: 'a'.repeat(530 * 1024) } }, {}, {});
  assert.equal(C.validate(huge).reason, 'taille');
});

test('données reçues piégées : pas de pollution de prototype', () => {
  const evil = JSON.parse('{"app":"btsE4rev","v":2,"state":{"__proto__":{"pwned":1},"ex":{"constructor":{"x":1},"ok":{"__proto__":{"y":1}}}},"meta":{}}');
  const r = C.merge(C.makeDoc({}, {}, {}), evil);
  assert.equal(({}).pwned, undefined); assert.equal(({}).y, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(r.doc.state.ex || {}, 'constructor'), false);
});

test('le labo (stockage séparé) est fusionné de la même façon', () => {
  const A = device({}, { done: { 'net-1': 1 } }), B = device({}, { done: { 'linux-2': 1 } });
  const r = C.merge(A.doc, B.doc);
  assert.deepEqual(r.doc.lab.done, { 'net-1': 1, 'linux-2': 1 });
});
