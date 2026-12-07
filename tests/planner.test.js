// Planning automatique « Aujourd'hui » (data/planner.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../data/planner.js');

const NOW = new Date(2026, 11, 7, 18, 0, 0).getTime();
const BLANC = new Date(2026, 11, 9, 8, 0, 0);
const BTS = new Date(2027, 5, 1, 8, 0, 0);
function themes(rates) { return Object.keys(rates).map((id) => ({ id, name: id.toUpperCase(), rate: rates[id], prog: rates[id] == null ? 0 : rates[id], prio: 0 })); }
function exercises(ids) { const out = []; for (const t of ids) for (let i = 1; i <= 30; i++) out.push({ id: t + '-' + i, t, lvl: 1 + (i % 3) }); return out; }
const base = () => ({ now: NOW, exam: BLANC, minutes: 90, themes: themes({ ip: 40, sql: 90, uml: 85, secu: null }), exercises: exercises(['ip', 'sql', 'uml', 'secu']), errors: [], fcDue: 0, fcNew: 0 });

test('jours restants et phase', () => {
  assert.equal(P.daysUntil(NOW, BLANC), 2);
  assert.equal(P.phaseOf(2).id, 'sprint');
  assert.equal(P.phaseOf(10).id, 'final');
  assert.equal(P.phaseOf(176).id, 'fond');
  assert.equal(P.phaseOf(-1).id, 'apres');
});

test('la durée totale respecte la durée demandée (±10 %)', () => {
  for (const minutes of [30, 45, 60, 90, 120, 180]) {
    const p = P.plan(Object.assign(base(), { minutes, errors: [{ id: 'ip-3', t: 'ip', lvl: 2 }], fcDue: 30, fcNew: 10 }));
    assert.ok(p.total <= minutes * 1.1 + 2, minutes + ' min → ' + p.total);
    assert.ok(p.total >= minutes * 0.75, minutes + ' min → ' + p.total);
  }
});

test('les thèmes faibles passent en premier, les maîtrisés sont écartés', () => {
  const p = P.plan(base());
  assert.deepEqual(p.focus.slice(0, 2).sort(), ['ip', 'secu']);
  const exThemes = p.steps.filter((s) => s.kind === 'ex').map((s) => s.theme);
  assert.ok(!exThemes.includes('sql'));
});

test('les erreurs ouvrent la séance et ne sont pas reproposées comme exercices', () => {
  const errors = [{ id: 'ip-3', t: 'ip', lvl: 2 }, { id: 'ip-4', t: 'ip', lvl: 3 }];
  const p = P.plan(Object.assign(base(), { errors }));
  assert.equal(p.steps[0].kind, 'err');
  assert.deepEqual(p.steps[0].ids, ['ip-3', 'ip-4']);
  const exIds = p.steps.filter((s) => s.kind === 'ex').flatMap((s) => s.ids);
  assert.ok(!exIds.includes('ip-3') && !exIds.includes('ip-4'));
});

test('flashcards dues incluses ; aucune étape vide', () => {
  const p = P.plan(Object.assign(base(), { fcDue: 12 }));
  const f = p.steps.find((s) => s.kind === 'flash');
  assert.ok(f && f.due === 12);
  assert.ok(p.steps.every((s) => s.min > 0 && s.title));
  const none = P.plan(Object.assign(base(), { fcDue: 0, fcNew: 0 }));
  assert.ok(!none.steps.find((s) => s.kind === 'flash'));
});

test('exercices déjà réussis exclus, programme stable dans la journée', () => {
  const ex = exercises(['ip', 'secu']).map((e, i) => (i % 2 ? Object.assign(e, { last: 'ok' }) : e));
  const inp = Object.assign(base(), { exercises: ex });
  const p1 = P.plan(inp), p2 = P.plan(Object.assign({}, inp, { now: NOW + 3600e3 }));
  const ids = p1.steps.filter((s) => s.kind === 'ex').flatMap((s) => s.ids);
  const okSet = new Set(ex.filter((e) => e.last === 'ok').map((e) => e.id));
  assert.ok(ids.length > 0 && ids.every((id) => !okSet.has(id)));
  assert.deepEqual(p1, Object.assign({}, p2));
});

test('BTS de juin : travail de fond avec un lab, sprint : pas de lab', () => {
  const labs = [{ id: 'vlan', title: 'VLAN', theme: 'ip', done: false, href: '#labo/net/vlan' }];
  const far = P.plan(Object.assign(base(), { exam: BTS, labs }));
  assert.equal(far.phase.id, 'fond');
  assert.ok(far.steps.find((s) => s.kind === 'lab'));
  const near = P.plan(Object.assign(base(), { labs }));
  assert.ok(!near.steps.find((s) => s.kind === 'lab'));
});

test('bilan de séance', () => {
  const plan = P.plan(base());
  const r = P.summary({ t0: NOW, plan, log: { ok: 6, ko: 2, fc: 10 }, doneSteps: { 0: 1 }, xp0: 100, xpEnd: 250 }, NOW + 47 * 60000);
  assert.equal(r.min, 47); assert.equal(r.rate, 75); assert.equal(r.xp, 150); assert.equal(r.steps, 1); assert.equal(r.fc, 10);
  assert.match(r.advice, /correcte/);
});
