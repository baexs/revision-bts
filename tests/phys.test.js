// Physique interactive : générateur, mesures d'oscilloscope, filtre RC (temps et fréquence), bilans de liaison, exercices
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lab/phys/engine.js');
const X = require('../lab/phys/physex.js');
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' ' + a + ' ≠ ' + b);

test('générateur et mesures : sinus, carré, triangle, PWM, bruit', () => {
  let m = P.measure(P.samples({ wave: 'sine', f: 1000, vpp: 4, offset: 1 }, 0, 0.004, 4000), 0.004);
  close(m.vpp, 4, 1e-3); close(m.mean, 1, 0.01); close(m.rms, Math.sqrt(3), 0.01, 'Veff sinus + offset'); close(m.freq, 1000, 2);
  m = P.measure(P.samples({ wave: 'square', f: 500, vpp: 10, offset: 0 }, 0, 0.01, 4000), 0.01); close(m.rms, 5, 0.02); close(m.duty, 0.5, 0.01);
  m = P.measure(P.samples({ wave: 'triangle', f: 50, vpp: 6, offset: 0 }, 0, 0.1, 5000), 0.1); close(m.rms, 3 / Math.sqrt(3), 0.01);
  m = P.measure(P.samples({ wave: 'pwm', f: 1000, vpp: 5, offset: 2.5, duty: 0.2 }, 0, 0.005, 5000), 0.005); close(m.mean, 1, 0.02); close(m.duty, 0.2, 0.01); close(m.vmin, 0, 1e-9);
  m = P.measure(P.samples({ wave: 'noise', f: 1000, vpp: 2, offset: 0 }, 0, 0.01, 4000), 0.01); assert.ok(m.vpp > 1.8 && m.vpp <= 2 && Math.abs(m.mean) < 0.1);
  // moins de deux périodes à l'écran : pas de fréquence (comme un oscilloscope)
  assert.equal(P.measure(P.samples({ wave: 'sine', f: 10, vpp: 1, offset: 0 }, 0, 0.05, 1000), 0.05).freq, null);
});
test('filtre RC : fc, gain, phase et réponse temporelle cohérents', () => {
  const lp = { r: 1000, c: 100e-9, kind: 'lp' }, hp = Object.assign({}, lp, { kind: 'hp' });
  close(P.fc(lp), 1591.55, 0.01); close(P.gainDb(lp, P.fc(lp)), -3.01, 0.01); close(P.H(lp, P.fc(lp)).phase, -45, 1e-9);
  close(P.gainDb(lp, 10 * P.fc(lp)), -20.04, 0.01); close(P.H(hp, P.fc(hp)).phase, 45, 1e-9); close(P.gainDb(hp, P.fc(hp) / 10), -20.04, 0.01);
  for (const f of [P.fc(lp) / 5, P.fc(lp), 5 * P.fc(lp)]) {
    const g = { wave: 'sine', f, vpp: 2, offset: 0 }, dur = 3 / f;
    const a = P.samples(g, 0, dur, 6000), b = P.filterSig(lp, g, 0, dur, 6000);
    close(P.measure(b, dur).vpp, 2 * P.H(lp, f).mod, 0.01, 'module à ' + f);
    close(P.phaseShift(a, b, dur, f).deg, P.H(lp, f).phase, 1, 'phase à ' + f);
  }
  // un passe-haut supprime la composante continue
  const g = { wave: 'sine', f: 5000, vpp: 2, offset: 3 };
  close(P.measure(P.filterSig(hp, g, 0, 3 / 5000, 3000), 3 / 5000).mean, 0, 0.05);
  // un passe-bas lisse un PWM vers sa valeur moyenne
  const pwm = { wave: 'pwm', f: 20000, vpp: 5, offset: 2.5, duty: 0.3 };
  const out = P.measure(P.filterSig({ r: 10000, c: 1e-6, kind: 'lp' }, pwm, 0, 0.001, 4000), 0.001);
  close(out.mean, 1.5, 0.05); assert.ok(out.vpp < 0.1);
});
test('bilans de liaison : Friis et fibre', () => {
  close(P.fspl(1, 2400), 100.044, 0.01);
  const r = P.radio({ ptx: 20, gtx: 2, grx: 2, ltx: 1, lrx: 1, f: 2400, d: 100, sens: -82 });
  close(r.fspl, 80.04, 0.01); close(r.prx, -58.04, 0.01); close(r.margin, 23.96, 0.01);
  close(P.radio({ ptx: 20, gtx: 2, grx: 2, ltx: 1, lrx: 1, f: 2400, d: r.dmax, sens: -82 }).margin, 0, 1e-6);
  close(P.radio({ ptx: 20, gtx: 0, grx: 0, f: 2400, d: 200, sens: -90 }).fspl - P.radio({ ptx: 20, gtx: 0, grx: 0, f: 2400, d: 100, sens: -90 }).fspl, 6.02, 0.01, 'distance ×2 = +6 dB');
  const o = P.optical({ ptx: -3, lambda: 1310, len: 12, nc: 4, lc: 0.5, ns: 3, ls: 0.1, sens: -28, margin: 3 });
  close(o.total, 6.5, 1e-9); close(o.margin, 18.5, 1e-9); close(o.lmaxMargin, 56.2857, 1e-3);
  close(P.dbm2mw(0), 1, 1e-12); close(P.mw2dbm(100), 20, 1e-12);
  assert.equal(P.eng(1591.55, 'Hz'), '1,59 kHz'); assert.equal(P.eng(4.7e-8, 'F'), '47 nF');
  assert.deepEqual(P.seq125(0.01, 1), [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1]);
});
test('lecture des réponses avec préfixes et unités', () => {
  assert.equal(X.parseQty('2,5 kHz'), 2500); assert.equal(X.parseQty('67.7n'), 67.7e-9); assert.equal(X.parseQty('-3 dB'), -3);
  assert.equal(X.parseQty('56,3k'), 56300); assert.equal(X.parseQty('1 V/div'), 1); assert.equal(X.parseQty('12 m'), 0.012); assert.equal(X.parseQty('abc'), null);
});
test('3 exercices par outil, identifiants uniques', () => {
  const by = {}; for (const x of X.LIST) by[x.tool === 'fiber' ? 'radio' : x.tool] = (by[x.tool === 'fiber' ? 'radio' : x.tool] || 0) + 1;
  assert.deepEqual(by, { oscillo: 3, rc: 3, radio: 3 });
  assert.equal(new Set(X.LIST.map((x) => x.id)).size, X.LIST.length);
});
for (const ex of X.LIST) {
  test('physique « ' + ex.title + ' » : bonnes réponses acceptées, état de départ et erreurs refusés', () => {
    const answers = ex.qs.map((q) => String(q.ans(ex.scenario)));
    const good = X.grade(ex, X.solvedState(ex), answers);
    assert.deepEqual(good.res.filter((r) => !r.ok).map((r) => r.label + ' → ' + r.why), []);
    const wrong = X.grade(ex, X.solvedState(ex), ex.qs.map((q) => String(q.ans(ex.scenario) * 1.5 + 7)));
    assert.equal(wrong.ok, false);
    if (ex.checks) assert.equal(X.grade(ex, JSON.parse(JSON.stringify(ex.start)), answers).ok, false, 'le réglage de départ ne doit pas suffire');
    assert.ok(ex.brief && ex.hints.length && ex.explain);
  });
}
