/* =====================================================================
   Exécution du code dans le navigateur, sans serveur :
   - Python  : Pyodide dans un Web Worker
   - C / C++ : Clang (WebAssembly) dans un worker, exécution WASI dans un autre
   - SQL     : SQLite (sql.js) dans la page
   Sécurité : le code tourne dans le bac à sable du navigateur (pas d'accès aux
   fichiers de l'ordinateur, pas de réseau depuis Python/C), avec un délai
   maximal, une sortie plafonnée et un arrêt possible à tout moment.
   ===================================================================== */
(function () {
  'use strict';
  const base = (p) => new URL(p, document.baseURI).href;
  const ISO = !!window.crossOriginIsolated && typeof SharedArrayBuffer === 'function';

  // canal d'entrée clavier interactive (si la page est isolée)
  function makeSab() { return ISO ? new SharedArrayBuffer(8 + 8192) : null; }
  function answer(sab, text, eof) {
    const a = new Int32Array(sab); const bytes = new TextEncoder().encode(text);
    new Uint8Array(sab, 8, bytes.length).set(bytes.slice(0, 8192)); a[1] = Math.min(bytes.length, 8192);
    Atomics.store(a, 0, eof ? 2 : 1); Atomics.notify(a, 0);
  }

  /* ----------------------------- Python ----------------------------- */
  const PY = { w: null, ready: null, version: '', busy: false };
  function pyWorker(onStatus) {
    if (PY.w) return PY.ready;
    PY.w = new Worker(base('lab/py-worker.js'), { type: 'module' });
    PY.ready = new Promise((res, rej) => {
      PY.w.onmessage = (e) => { if (e.data.type === 'ready') { PY.version = e.data.version; res(); } else if (e.data.type === 'fatal') rej(new Error(e.data.error)); };
      PY.w.onerror = (e) => rej(new Error(e.message || 'Le moteur Python n’a pas pu démarrer'));
    });
    if (onStatus) onStatus('Chargement de Python (≈ 13 Mo la première fois)…');
    PY.w.postMessage({ type: 'init' });
    return PY.ready;
  }
  function pyKill() { if (PY.w) { PY.w.terminate(); PY.w = null; PY.ready = null; } PY.busy = false; }
  // opts : { stdin, onOut(s), onErr(s), onEcho(s), onInput() → Promise<string|null>, timeout (ms), files, onStatus }
  async function runPython(code, opts) {
    opts = opts || {};
    await pyWorker(opts.onStatus);
    return new Promise((resolve) => {
      const sab = opts.interactive !== false ? makeSab() : null; let timer = null; let out = '', err = '';
      PY.busy = true;
      const finish = (r) => { clearTimeout(timer); PY.busy = false; PY.w && (PY.w.onmessage = null); resolve(Object.assign({ out, err }, r)); };
      const arm = () => { clearTimeout(timer); timer = setTimeout(() => { pyKill(); finish({ ok: false, timeout: true, error: 'Temps limite dépassé (' + Math.round((opts.timeout || 8000) / 1000) + ' s) : boucle infinie ? Le programme a été arrêté.' }); }, opts.timeout || 8000); };
      PY.stop = () => { pyKill(); finish({ ok: false, stopped: true, error: 'Programme arrêté.' }); };
      PY.w.onmessage = async (e) => {
        const m = e.data;
        if (m.type === 'out') { out += m.s; opts.onOut && opts.onOut(m.s); }
        else if (m.type === 'err') { err += m.s; opts.onErr && opts.onErr(m.s); }
        else if (m.type === 'echo') { opts.onEcho && opts.onEcho(m.s); }
        else if (m.type === 'input') {
          clearTimeout(timer);                                   // l'attente de l'élève ne compte pas dans le délai
          const v = opts.onInput ? await opts.onInput() : null;
          answer(sab, v == null ? '' : v, v == null); arm();
        }
        else if (m.type === 'done') finish({ ok: m.ok, error: m.error, ms: m.ms });
      };
      arm();
      PY.w.postMessage({ type: 'run', code, stdin: opts.stdin, sab, files: opts.files });
    });
  }

  /* ----------------------------- C / C++ ----------------------------- */
  const CC = { comp: null, run: null, loaded: false };
  function compWorker() { if (!CC.comp) CC.comp = new Worker(base('lab/cpp-worker.js'), { type: 'module' }); return CC.comp; }
  function compile(code, lang, onProgress) {
    const w = compWorker();
    return new Promise((resolve) => {
      w.onmessage = (e) => {
        const m = e.data;
        if (m.type === 'progress') { onProgress && onProgress(m.done, m.total); }
        else if (m.type === 'compiled') { CC.loaded = true; resolve(m); }
      };
      w.onerror = (e) => resolve({ ok: false, stderr: 'Le compilateur n’a pas pu démarrer : ' + (e.message || 'erreur inconnue') + '\n(Hors connexion ? Le compilateur doit avoir été téléchargé une première fois.)', diags: [] });
      w.postMessage({ type: 'compile', code, lang });
    });
  }
  function runWasm(wasm, opts) {
    opts = opts || {};
    if (CC.run) { CC.run.terminate(); CC.run = null; }
    const w = CC.run = new Worker(base('lab/cpp-worker.js'), { type: 'module' });
    return new Promise((resolve) => {
      const sab = opts.interactive !== false ? makeSab() : null; let timer = null; let out = '', err = '';
      const finish = (r) => { clearTimeout(timer); w.onmessage = null; w.terminate(); if (CC.run === w) CC.run = null; resolve(Object.assign({ out, err }, r)); };
      const arm = () => { clearTimeout(timer); timer = setTimeout(() => finish({ ok: false, timeout: true, error: 'Temps limite dépassé (' + Math.round((opts.timeout || 5000) / 1000) + ' s) : boucle infinie ? Le programme a été arrêté.' }), opts.timeout || 5000); };
      CC.stop = () => finish({ ok: false, stopped: true, error: 'Programme arrêté.' });
      w.onmessage = async (e) => {
        const m = e.data;
        if (m.type === 'out') { out += m.s; opts.onOut && opts.onOut(m.s); }
        else if (m.type === 'err') { err += m.s; opts.onErr && opts.onErr(m.s); }
        else if (m.type === 'echo') { opts.onEcho && opts.onEcho(m.s); }
        else if (m.type === 'input') { clearTimeout(timer); const v = opts.onInput ? await opts.onInput() : null; answer(sab, v == null ? '' : v, v == null); arm(); }
        else if (m.type === 'done') finish({ ok: m.ok, code: m.code, error: m.error, ms: m.ms, files: m.files });
      };
      w.onerror = (e) => finish({ ok: false, error: 'Erreur du moteur d’exécution : ' + (e.message || '') });
      arm();
      // le module wasm est copié (le même binaire sert à plusieurs tests)
      w.postMessage({ type: 'run', wasm: wasm.slice(0), stdin: opts.stdin, sab, files: opts.files });
    });
  }

  /* ----------------------------- SQL ----------------------------- */
  let SQLP = null;
  function sqlReady() {
    if (SQLP) return SQLP;
    SQLP = new Promise((res, rej) => {
      const go = () => window.initSqlJs({ locateFile: (f) => base('vendor/sqljs/' + f) }).then(res, rej);
      if (window.initSqlJs) return go();
      const s = document.createElement('script'); s.src = base('vendor/sqljs/sql-wasm.js'); s.onload = go; s.onerror = () => { SQLP = null; rej(new Error('SQLite (sql.js) introuvable — hors connexion ?')); };
      document.head.appendChild(s);
    });
    return SQLP;
  }
  // exécute une ou plusieurs requêtes ; renvoie [{columns, values}] + nombre de lignes modifiées
  function sqlRun(db, sql) {
    const t0 = performance.now();
    try {
      const res = db.exec(sql);
      return { ok: true, sets: res, changes: db.getRowsModified(), ms: Math.round(performance.now() - t0) };
    } catch (e) { return { ok: false, error: String(e.message || e), ms: Math.round(performance.now() - t0) }; }
  }

  window.Runners = {
    ISO,
    python: { run: runPython, stop: () => PY.stop && PY.stop(), kill: pyKill, get version() { return PY.version; }, get loaded() { return !!PY.ready; } },
    cpp: { compile, run: runWasm, stop: () => CC.stop && CC.stop(), get loaded() { return CC.loaded; } },
    sql: { ready: sqlReady, run: sqlRun },
  };
})();
