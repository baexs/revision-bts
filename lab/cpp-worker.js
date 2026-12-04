/* Worker C / C++ : compilation réelle par Clang 22 (WebAssembly, YoWASP) puis exécution du
   programme compilé (cible wasm32-wasi) dans un environnement WASI en mémoire.
   Un worker « compile » et un worker « run » séparés : arrêter un programme bloqué
   (boucle infinie) ne force pas à recharger le compilateur.
   Limites : pas d'exceptions C++ (-fno-exceptions), pas de threads ni de sockets,
   mémoire du programme plafonnée à 64 Mo, fichiers uniquement dans un disque virtuel. */
const dec = new TextDecoder(), enc = new TextEncoder();
let clang = null;

async function getClang() {
  if (!clang) clang = import('../vendor/clang/bundle.js');
  return clang;
}

// Diagnostics « main.cpp:4:12: error: … » → objets
function parseDiag(text) {
  const out = [];
  for (const l of text.split('\n')) {
    const m = l.match(/^(?:\/[\w/]*)?(main\.(?:c|cpp)):(\d+):(\d+): (error|warning|note|fatal error): (.*)$/);
    if (m) out.push({ line: +m[2], col: +m[3], type: m[4] === 'fatal error' ? 'error' : m[4], msg: m[5] });
  }
  return out;
}

async function compile(m) {
  const { runClang } = await getClang();
  const isC = m.lang === 'c';
  const file = isC ? 'main.c' : 'main.cpp';
  const args = isC
    ? ['clang', '-std=c11', '-O1', '-Wall', '-fno-color-diagnostics', file, '-o', 'prog.wasm', '-lm', '-Wl,--max-memory=67108864']
    : ['clang++', '-std=c++17', '-O1', '-Wall', '-fno-exceptions', '-fno-color-diagnostics', file, '-o', 'prog.wasm', '-Wl,--max-memory=67108864'];
  let err = '';
  const t0 = performance.now();
  try {
    const out = await runClang(args, { [file]: m.code }, {
      stdout: () => {}, stderr: (b) => { if (b) err += dec.decode(b); },
      fetchProgress: (p) => postMessage({ type: 'progress', done: p.doneLength, total: p.totalLength }),
    });
    const wasm = out['prog.wasm'];
    postMessage({ type: 'compiled', ok: true, wasm, stderr: err, diags: parseDiag(err), ms: Math.round(performance.now() - t0) }, [wasm.buffer]);
  } catch (e) {
    if (!err) err = String(e && e.message || e);
    if (/__cxa_throw|__cxa_allocate_exception/.test(err)) err += '\n\nℹ Les exceptions C++ (throw / try / catch) ne sont pas disponibles dans le compilateur du labo : utilisez des codes de retour.';
    postMessage({ type: 'compiled', ok: false, stderr: err, diags: parseDiag(err), ms: Math.round(performance.now() - t0) });
  }
}

async function run(m) {
  const W = await import('../vendor/wasi/index.js');
  const sab = m.sab ? new Int32Array(m.sab) : null;
  let pending = enc.encode(m.stdin || '');
  let outBytes = 0; const LIMIT = 200000;
  class Stdin extends W.Fd {
    fd_fdstat_get() { const f = new W.wasi.Fdstat(W.wasi.FILETYPE_CHARACTER_DEVICE, 0); f.fs_rights_base = BigInt(W.wasi.RIGHTS_FD_READ); return { ret: 0, fdstat: f }; }
    fd_read(size) {
      if (!pending.length && sab) {
        flush(); Atomics.store(sab, 0, 0); postMessage({ type: 'input' }); Atomics.wait(sab, 0, 0);
        if (Atomics.load(sab, 0) !== 2) { const n = sab[1]; pending = new Uint8Array(sab.buffer, 8, n).slice(); const s = dec.decode(pending); if (!/\n$/.test(s)) pending = enc.encode(s + '\n'); }
      }
      const take = pending.slice(0, size); pending = pending.slice(take.length);
      if (take.length && !sab) postMessage({ type: 'echo', s: dec.decode(take) });
      return { ret: 0, data: take };
    }
  }
  const pend = { out: '', err: '' };
  const flush = () => { for (const k of ['out', 'err']) if (pend[k]) { postMessage({ type: k, s: pend[k] }); pend[k] = ''; } };
  const outFd = (kind) => new W.ConsoleStdout((buf) => {
    outBytes += buf.length;
    if (outBytes > LIMIT) throw new Error('OUTPUT_LIMIT');
    pend[kind] += dec.decode(buf); if (pend[kind].length > 4096) flush();
  });
  const files = new Map();
  for (const f in (m.files || {})) files.set(f, new W.File(enc.encode(m.files[f])));
  const root = new W.PreopenDirectory('.', files);
  const wasi = new W.WASI(['programme'], [], [new Stdin(), outFd('out'), outFd('err'), root]);
  const t0 = performance.now();
  try {
    const mod = await WebAssembly.compile(m.wasm);
    const inst = await WebAssembly.instantiate(mod, { wasi_snapshot_preview1: wasi.wasiImport });
    const code = wasi.start(inst);
    flush();
    const outFiles = {};
    for (const [name, f] of root.dir.contents) if (f.data) outFiles[name] = dec.decode(f.data);
    postMessage({ type: 'done', ok: code === 0, code, ms: Math.round(performance.now() - t0), files: outFiles });
  } catch (e) {
    flush();
    const s = String(e && e.message || e);
    let why = s;
    if (/OUTPUT_LIMIT/.test(s)) why = 'Sortie trop longue (plus de 200 Ko) : boucle infinie ?';
    else if (/out of bounds/.test(s)) why = 'Erreur d’exécution : accès mémoire hors limites (tableau dépassé, pointeur invalide ?)';
    else if (/unreachable/.test(s)) why = 'Programme interrompu (abort, assert échoué, ou comportement indéfini)';
    else if (/divide by zero|integer divide/.test(s)) why = 'Erreur d’exécution : division entière par zéro';
    else if (/call stack|stack overflow|recursion/i.test(s)) why = 'Erreur d’exécution : pile dépassée (récursion infinie ?)';
    else if (/memory/.test(s)) why = 'Erreur d’exécution : mémoire insuffisante (limite 64 Mo)';
    postMessage({ type: 'done', ok: false, code: -1, error: why, raw: s, ms: Math.round(performance.now() - t0) });
  }
}

self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'compile') compile(m);
  else if (m.type === 'run') run(m);
  else if (m.type === 'warm') getClang().then(() => postMessage({ type: 'warm' }));
};
