'use strict';
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('../data/coach.js');
const root = path.join(__dirname, '..');
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
vm.runInContext(html.match(/<script>\s*(window\.REV=[\s\S]*?)<\/script>/)[1], ctx);
for (const m of html.matchAll(/<script defer src="(data\/[\w.-]+\.js)/g)) vm.runInContext(fs.readFileSync(path.join(root, m[1]), 'utf8'), ctx);
const R = ctx.REV, all = [];
const mk = (id, t, a, docs) => ({ id, t, title: a[1], ctx: a[2], q: a[3], simple: a[4], hint: a[5], sol: a[6], docs });
R.order.concat(R.epOrder).forEach((t) => R.themes[t].ex.forEach((a, i) => all.push(mk(t + '-' + (i + 1), t, a, R.themes[t].docs || {}))));
R.blancs.forEach((b) => b.q.forEach((a, i) => all.push(mk('b' + b.id + '-' + (i + 1), a[0], a.slice(1), b.docs || {}))));
const verbs = (q, sol) => C.wants(q, sol).map((w) => w.part + w.verb);

test('aide : chaque exercice a une aide utilisable', () => {
  assert.ok(all.length > 800);
  let named = 0;
  for (const e of all) {
    const w = C.wants(e.q, e.sol); assert.ok(w.length >= 1 && w.length <= 8, e.id);
    assert.ok(w.every((x) => x.what && !/undefined|null/.test(x.what)), e.id); if (w[0].verb) named++;
    assert.ok(e.hint, e.id + ' sans indice');
    const c = C.chapter(e, R.themes[e.t].fiche); if (c) assert.ok(R.themes[e.t].fiche[c.i].h, e.id);
  }
  assert.ok(named / all.length > 0.97, 'consignes reconnues : ' + named + '/' + all.length);
});

test('aide : le début de la correction ne la donne jamais en entier', () => {
  for (const e of all) {
    const s = C.start(e.sol); if (!s) continue;
    assert.ok(s.length <= e.sol.trim().length * 0.55 + 6, e.id);
    assert.equal((s.match(/~~~/g) || []).length % 2, 0, e.id + ' : bloc de code ouvert');
    assert.ok(e.sol.includes(s.replace(/\n…\n~~~$/, '')), e.id + ' : texte différent de la correction');
  }
  assert.equal(C.start('**42**'), ''); assert.equal(C.start(''), ''); assert.equal(C.start('| a | b |\n|---|---|\n| 1 | 2 |'), '');
});

test('aide : consignes reconnues, récit ignoré', () => {
  assert.deepEqual(verbs('a) Calculer le débit. b) Justifier. c) Pourquoi du RS485 ?'), ['a)Calculer', 'b)Justifier', 'c)Expliquer']);
  assert.deepEqual(verbs('L’adhérent doit s’identifier pour réserver. **Q.** Écrire le diagramme.'), ['Écrire']);
  assert.deepEqual(verbs('PC1 peut-il joindre PC2 ? Justifier.'), ['Oui ou non ?', 'Justifier']);
  assert.deepEqual(verbs('Que se passe-t-il si le cookie est supprimé ?'), ['Question directe']);
  assert.deepEqual(verbs('a) Gain total ? b) Conclure.'), ['a)Trouver', 'b)Conclure']);
  assert.match(C.wants('Afficher les capteurs.', '~~~sql\nSELECT 1;\n~~~')[0].what, /requête SQL/);
});

test('aide : données repérées sans en inventer', () => {
  assert.deepEqual(C.given('', 'Soit 192.168.10.77/26. Et la passerelle 10.0.0.1.'), ['192.168.10.77/26', '10.0.0.1']);
  assert.deepEqual(C.given('Filtre **R = 10 kΩ**, \\(C = 100\\,\\text{nF}\\).', 'Gain à 2,4 GHz pour −40 dBm ?'), ['10 kΩ', '100 nF', '2,4 GHz', '−40 dBm']);
  assert.deepEqual(C.given('', 'Expliquer le rôle du port 443 et de 0x7F.'), ['port 443', '0x7F']);
  const sq = (s) => s.toLowerCase().replace(/\{,\}/g, ',').replace(/\\omega/g, 'ω').replace(/\\mu\b/g, 'µ').replace(/\\text|\\[,;()[\]]|[\s\u202f\u00a0~{}*=[\]]/g, '');
  for (const e of all) for (const g of C.given(e.ctx, e.q)) assert.ok(sq((e.ctx || '') + '\n' + e.q).includes(sq(g)), e.id + ' : ' + g);
});

test('aide : bon chapitre quand le lien est net, rien sinon', () => {
  const ch = (id) => { const e = all.find((x) => x.id === id), f = R.themes[e.t].fiche, c = C.chapter(e, f); return c ? f[c.i].h : null; };
  assert.match(ch('ip-18'), /routage/); assert.match(ch('uml-33'), /séquence/); assert.match(ch('b2-8'), /NAT/); assert.match(ch('phys-8'), /CAN/); assert.match(ch('sql-34'), /UPDATE/);
  assert.equal(ch('b5-11'), null); assert.equal(ch('b6-10'), null); assert.equal(ch('b6-14'), null);
});
