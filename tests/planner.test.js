// Planning automatique « Aujourd'hui » (data/planner.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../data/planner.js');

const NOW = new Date(2026, 11, 7, 18, 0, 0).getTime();
const BLANC = new Date(2026, 11, 9, 8, 0, 0);
const BTS = new Date(2027, 4, 11, 8, 0, 0);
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

test('BTS : travail de fond avec un lab, sprint : pas de lab', () => {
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

test('date visée : épreuve notée, puis date réglée, puis simple repère', () => {
  const now = new Date(2027, 0, 1, 20, 0, 0).getTime();
  // ancien réglage « examen blanc » (9 décembre 2026, passé) : on vise le BTS, sans rien demander
  const d = P.target({ dur: 90, exam: 'blanc', btsDate: '' }, undefined, now);
  assert.equal(d.exact, false);
  assert.equal(P.daysUntil(now, d.date), 130);
  assert.equal(P.phaseOf(P.daysUntil(now, d.date)).id, 'fond');
  // date d'E4 réglée par l'élève
  const s = P.target({ btsDate: '2027-05-18' }, [], now);
  assert.ok(s.exact); assert.equal(s.iso, '2027-05-18');
  // une épreuve E4 notée passe devant ; les épreuves passées ou d'une autre matière sont ignorées
  const list = [{ k: 'e4', d: '2026-12-09', h: '08:00' }, { k: 'cge', d: '2027-01-05', h: '09:00' }, { k: 'e4', d: '2027-05-20', h: '08:00' }, { k: 'phys', d: '2027-02-10', h: '13:30', l: 'Blanc physique' }, { k: 'e4', d: 'n’importe quoi' }, null];
  const o = P.target({ btsDate: '2027-05-18' }, list, now);
  assert.equal(o.iso, '2027-02-10'); assert.equal(o.label, 'Blanc physique'); assert.ok(o.own && o.exact); assert.equal(o.date.getHours(), 13);
});

test('date visée : jamais « passée » pendant la période des écrits si la vraie date n’est pas notée', () => {
  const during = new Date(2027, 4, 14, 10, 0, 0).getTime();
  const d = P.target({}, [], during);
  assert.equal(d.exact, false); assert.equal(P.daysUntil(during, d.date), 0);
  const after = new Date(2027, 5, 10, 10, 0, 0).getTime();
  assert.ok(P.daysUntil(after, P.target({}, [], after).date) < 0);
});

test('appli : plus de date d’examen écrite en dur, le repère est présenté comme tel', () => {
  const js = require('fs').readFileSync(require('path').join(__dirname, '..', 'app.js'), 'utf8');
  assert.doesNotMatch(js, /2026-12-09|2027-06-01|BTS de juin/);
  assert.match(js, /function examInfo\(\)\{return Planner\.target\(S\.plan,S\.mesep,Date\.now\(\)\);\}/);
  assert.match(js, /premier jour des écrits communs/);
});

test('séance courte : 5 et 15 minutes tenues, quelle que soit la progression', () => {
  const sets = { neuf: {}, cartes: { fcDue: 40, fcNew: 15 }, peu: { fcDue: 3, fcNew: 0 }, nouvelles: { fcDue: 0, fcNew: 15 }, erreurs: { errors: [{ id: 'ip-3', t: 'ip', lvl: 3 }, { id: 'sql-4', t: 'sql', lvl: 1 }], fcDue: 8 }, dures: { errors: [{ id: 'ip-3', t: 'ip', lvl: 9 }] } };
  for (const k in sets) for (const m of [5, 15]) {
    const p = P.short(Object.assign(base(), sets[k]), m);
    assert.ok(p.steps.length >= 1 && p.short, k + ' ' + m);
    assert.ok(p.total <= m + 1 && p.total >= m * 0.6, k + ', ' + m + ' min → ' + p.total);
    assert.ok(p.steps.every((s) => s.min >= 1 && s.title && s.why), k);
    assert.ok(!p.steps.some((s) => s.kind === 'lab'), 'pas de simulateur réseau sur téléphone');
    if (m === 5) assert.ok(p.steps.every((s) => s.kind === 'flash' || s.kind === 'quiz'), '5 min : rien à rédiger');
    for (const s of p.steps) { if (s.kind === 'flash') assert.equal(s.n, s.due + s.fresh); if (s.kind === 'quiz') assert.ok(s.n >= 2 && s.n <= 10); if (s.ids) assert.equal(s.ids.length, 1); }
  }
});

test('séance courte : erreur d’abord, sinon le thème le plus faible ; cartes dues avant les nouvelles', () => {
  const e = P.short(Object.assign(base(), { errors: [{ id: 'sql-4', t: 'sql', lvl: 1 }, { id: 'ip-3', t: 'ip', lvl: 2 }] }), 15);
  assert.equal(e.steps[0].kind, 'err'); assert.deepEqual(e.steps[0].ids, ['ip-3']);
  const x = P.short(base(), 15); assert.equal(x.steps[0].kind, 'ex'); assert.equal(x.steps[0].theme, P.plan(base()).focus[0]);
  const c = P.short(Object.assign(base(), { fcDue: 40, fcNew: 15 }), 5); assert.deepEqual([c.steps[0].due, c.steps[0].fresh], [10, 0]);
  const done = P.short(Object.assign(base(), { exercises: exercises(['ip']).map((y) => Object.assign(y, { last: 'ok' })) }), 15);
  assert.ok(!done.steps.some((s) => s.kind === 'ex'), 'aucun exercice déjà réussi n’est reproposé');
  assert.deepEqual(P.short(base(), 15), P.short(base(), 15));
});

test('séance courte : bilan sans reproche quand il n’y avait rien à noter', () => {
  const plan = P.short(Object.assign(base(), { fcDue: 4 }), 5);
  const r = P.summary({ t0: NOW, plan, log: { ok: 0, ko: 0, fc: 4, quiz: '3/3' }, doneSteps: { 0: 1, 1: 1 }, xp0: 0, xpEnd: 30 }, NOW + 5 * 60000);
  assert.match(r.advice, /C’est fait/); assert.equal(r.quiz, '3/3'); assert.equal(r.steps, r.of);
});

// Bulletin officiel de l'éducation nationale n° 38 du 8 octobre 2026 (session 2027)
test('dates officielles : CGE et maths exactes, jours et durées cohérents, aucune date d’E4 inventée', () => {
  const cge = P.OFFICIAL.find((o) => o.k === 'cge'), u3 = P.OFFICIAL.find((o) => o.k === 'u3');
  assert.deepEqual([cge.d, cge.h, cge.fin, cge.min], ['2027-05-11', '09:00', '12:00', 180]);
  assert.deepEqual([u3.d, u3.h, u3.fin, u3.min], ['2027-05-14', '10:30', '12:30', 120]);
  assert.equal(P.at(cge.d, cge.h).getDay(), 2, 'le 11 mai 2027 est un mardi');
  assert.equal(P.at(u3.d, u3.h).getDay(), 5, 'le 14 mai 2027 est un vendredi');
  for (const o of P.OFFICIAL) assert.equal((P.at(o.d, o.fin) - P.at(o.d, o.h)) / 60000, o.min, o.nom + ' : durée = fin - début');
  assert.deepEqual(P.OFFICIAL.map((o) => o.k), ['cge', 'u3'], 'seules les épreuves du calendrier national');
  assert.ok(!P.target({}, [], new Date(2027, 0, 1).getTime()).exact, 'sans convocation, la date d’E4 reste un repère');
});

test('dates officielles : les textes et les chronos disent la même chose que le calendrier', () => {
  const read = (f) => require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8');
  const js = read('app.js');
  assert.match(js, /mardi 11 mai 2027 de 9 h à 12 h/); assert.match(js, /vendredi 14 mai 2027 de 10 h 30 à 12 h 30/);
  const somme = (src, nom) => { const i = src.indexOf("name: '" + nom); assert.ok(i >= 0, nom); const fin = src.indexOf('note:', i) < 0 ? src.length : src.indexOf('note:', i); return [...src.slice(i, fin).matchAll(/min: (\d+)/g)].reduce((a, m) => a + +m[1], 0); };
  assert.equal(somme(read('data/ep_cge.js'), 'Épreuve en 3 h'), 180);
  assert.equal(somme(read('data/ep_cge.js'), 'Épreuve en 4 h (temps majoré)'), 240, 'un tiers de temps en plus');
  const m = read('data/ep_moral.js'), i = m.indexOf("name: 'Écrit de mathématiques (2 h)'");
  assert.equal(+m.slice(i).match(/min: (\d+)/)[1], 120);
});
