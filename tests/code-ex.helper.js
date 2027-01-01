// Vrais moteurs (Pyodide, Clang WebAssembly + WASI, SQLite) partagés par les fichiers tests/code-ex*.test.js.
// Les exercices sont répartis en plusieurs fichiers : node --test lance un processus par fichier,
// les compilations C/C++ se font donc en parallèle.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { pathToFileURL } = require('url');
const CodeEx = require('../lab/codeex.js');

const ROOT = path.join(__dirname, '..');
let rt = null;
async function runtime() {
  if (rt) return rt;
  const { loadPyodide } = await import('pyodide');
  const py = await loadPyodide();
  const initSqlJs = require('sql.js');
  const SQL = await initSqlJs();
  const { runClang } = await import(pathToFileURL(path.join(ROOT, 'vendor/clang/bundle.js')).href);
  const W = await import(pathToFileURL(path.join(ROOT, 'vendor/wasi/index.js')).href);
  const SqlDB = loadSqlDB();
  const dec = new TextDecoder(), enc = new TextEncoder();
  rt = {
    async python(code, o) {
      const lines = (o.stdin || '').split('\n'); if (lines[lines.length - 1] === '') lines.pop();
      let out = '', err = '';
      py.setStdin({ stdin: () => (lines.length ? lines.shift() : null) });
      py.setStdout({ write: (b) => { out += dec.decode(b); return b.length; } });
      py.setStderr({ write: (b) => { err += dec.decode(b); return b.length; } });
      for (const f in (o.files || {})) py.FS.writeFile('/home/pyodide/' + f, o.files[f]);
      const g = py.globals.get('dict')();
      try { await py.runPythonAsync(code, { globals: g }); return { out, err }; }
      catch (e) { return { out, err, error: String(e.message).split('\n').slice(-2).join(' ') }; }
      finally { g.destroy(); for (const f in (o.files || {})) try { py.FS.unlink('/home/pyodide/' + f); } catch (e) { /* */ } }
    },
    async compile(code, lang) {
      const file = lang === 'c' ? 'main.c' : 'main.cpp';
      const args = lang === 'c' ? ['clang', '-std=c11', '-O1', file, '-o', 'p.wasm', '-lm'] : ['clang++', '-std=c++17', '-O1', '-fno-exceptions', file, '-o', 'p.wasm'];
      let stderr = '';
      try { const o = await runClang(args, { [file]: code }, { stdout: () => {}, stderr: (b) => { if (b) stderr += dec.decode(b); } }); return { ok: true, wasm: o['p.wasm'] }; }
      catch (e) { return { ok: false, stderr }; }
    },
    async run(wasm, o) {
      let pending = enc.encode(o.stdin || ''); let out = '';
      class Stdin extends W.Fd { fd_read(n) { const t = pending.slice(0, n); pending = pending.slice(t.length); return { ret: 0, data: t }; } }
      const files = new Map(); for (const f in (o.files || {})) files.set(f, new W.File(enc.encode(o.files[f])));
      const wasi = new W.WASI(['p'], [], [new Stdin(), new W.ConsoleStdout((b) => { out += dec.decode(b); }), new W.ConsoleStdout(() => {}), new W.PreopenDirectory('.', files)]);
      try { const inst = await WebAssembly.instantiate(await WebAssembly.compile(wasm), { wasi_snapshot_preview1: wasi.wasiImport }); const code = wasi.start(inst); return { ok: code === 0, code, out }; }
      catch (e) { return { ok: false, code: -1, out, error: String(e.message) }; }
    },
    async sqlFresh(k) { const db = new SQL.Database(); db.exec(SqlDB.DBS[k].sql); return db; },
    sqlExec(db, sql) { try { return { ok: true, sets: db.exec(sql) }; } catch (e) { return { ok: false, error: e.message }; } },
  };
  return rt;
}
function loadSqlDB() {
  const vm = require('vm'); const ctx = { window: {} };
  vm.runInNewContext(require('fs').readFileSync(path.join(ROOT, 'lab/sqldb.js'), 'utf8'), ctx);
  return ctx.window.SqlDB;
}

const PARTS = 4;
const isC = (e) => e.lang === 'c' || e.lang === 'cpp';
// Part 0 : Python et SQL. Parts 1 à 4 : C et C++, distribués à tour de rôle.
function partOf(ex) {
  if (!isC(ex)) return 0;
  return 1 + (CodeEx.LIST.filter(isC).indexOf(ex) % PARTS);
}
function runPart(n) {
  const list = CodeEx.LIST.filter((e) => partOf(e) === n);
  assert.ok(list.length, 'partie vide : ' + n);
  for (const ex of list) {
    test(ex.lang + ' — ' + ex.title + ' : solution validée, code de départ refusé', { timeout: 120000 }, async () => {
      const r = await runtime();
      const good = await CodeEx.grade(ex, ex.solution, r);
      assert.equal(good.ok, true, JSON.stringify(good.compileError || good.res.filter((x) => !x.ok), null, 1));
      const bad = await CodeEx.grade(ex, ex.starter, r);
      assert.equal(bad.ok, false, 'le code de départ réussit déjà les tests');
    });
  }
}

module.exports = { PARTS, partOf, runPart };
