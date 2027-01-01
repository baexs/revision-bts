// Exercices de code : chaque solution doit réussir dans les VRAIS moteurs
// (Pyodide, Clang WebAssembly + WASI, SQLite), et chaque code de départ doit échouer.
// Ici : le catalogue, Python et SQL. Le C et le C++ sont dans code-ex-c1 à c4 (voir code-ex.helper.js).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const CodeEx = require('../lab/codeex.js');
const { PARTS, partOf, runPart } = require('./code-ex.helper.js');

test('catalogue : identifiants uniques, au moins 30 exercices, tests cachés présents', () => {
  const L = CodeEx.LIST;
  assert.ok(L.length >= 30, L.length + ' exercices');
  assert.equal(new Set(L.map((e) => e.id)).size, L.length);
  for (const e of L) {
    assert.ok(e.enonce && e.goals.length && e.tests.length && e.solution && e.explain, e.id);
    for (const t of e.tests) assert.ok(t.hint, e.id + ' : indice manquant');
  }
  assert.ok(L.filter((e) => e.tests.some((t) => t.hidden)).length >= 25);
});

test('répartition : chaque exercice est exécuté par un fichier de test et un seul', () => {
  const launched = fs.readdirSync(__dirname).filter((f) => /^code-ex.*\.test\.js$/.test(f))
    .flatMap((f) => [...fs.readFileSync(path.join(__dirname, f), 'utf8').matchAll(/^runPart\((\d+)\)/gm)].map((m) => +m[1])).sort();
  assert.deepEqual(launched, Array.from({ length: PARTS + 1 }, (_, i) => i));
  for (const ex of CodeEx.LIST) assert.ok(launched.includes(partOf(ex)), ex.id);
});

runPart(0);

test('comparaison de sortie : tolère les invites, refuse les lignes en trop', () => {
  assert.equal(CodeEx.outMatch('Bonjour Bob', 'Nom ? Bonjour Bob\n'), true);
  assert.equal(CodeEx.outMatch('3\n4', '3\n4\n5'), false);
  assert.equal(CodeEx.outMatch('a\nb', 'b\na'), false);
});
