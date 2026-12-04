/* Worker Python (Pyodide, MPL-2.0). Exécute le code de l'élève hors du fil principal :
   l'interface reste fluide et le programme peut être arrêté (terminate) à tout moment.
   Entrée clavier : soit des lignes fournies à l'avance (tests, zone « Entrée »),
   soit, si la page est « cross-origin isolated », une saisie interactive bloquante (SharedArrayBuffer). */
import { loadPyodide } from '../vendor/pyodide/pyodide.mjs';

let py = null, ready = null;
const enc = new TextEncoder(), dec = new TextDecoder();

function init() {
  if (!ready) ready = loadPyodide({ indexURL: new URL('../vendor/pyodide/', import.meta.url).href, stdout: () => {}, stderr: () => {} })
    .then((p) => { py = p; postMessage({ type: 'ready', version: p.version }); return p; });
  return ready;
}

self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'init') { try { await init(); } catch (err) { postMessage({ type: 'fatal', error: String(err && err.message || err) }); } return; }
  if (m.type !== 'run') return;
  try { await init(); } catch (err) { postMessage({ type: 'fatal', error: String(err && err.message || err) }); return; }
  const lines = m.stdin != null ? String(m.stdin).replace(/\r/g, '').split('\n') : [];
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  const sab = m.sab ? new Int32Array(m.sab) : null;           // [0] = état, [1] = longueur, puis octets
  let outBytes = 0; const LIMIT = 200000; let over = false;
  // la sortie est envoyée par blocs (moins de messages = interface fluide)
  const buf = { out: '', err: '' };
  const flush = () => { for (const k of ['out', 'err']) if (buf[k]) { postMessage({ type: k, s: buf[k] }); buf[k] = ''; } };
  py.setStdin({
    stdin: () => {
      if (lines.length) { const l = lines.shift(); postMessage({ type: 'echo', s: l + '\n' }); return l; }
      if (!sab) return null;                                 // fin de l'entrée → EOFError en Python
      flush();
      Atomics.store(sab, 0, 0);
      postMessage({ type: 'input' });
      Atomics.wait(sab, 0, 0);
      if (Atomics.load(sab, 0) === 2) return null;           // Ctrl+D / arrêt
      const n = sab[1]; const bytes = new Uint8Array(sab.buffer, 8, n).slice();
      return dec.decode(bytes);
    },
  });
  const write = (kind) => (b) => {
    outBytes += b.length;
    if (outBytes > LIMIT) { over = true; throw new Error('OUTPUT_LIMIT'); }
    buf[kind] += dec.decode(b); if (buf[kind].length > 4096) flush();
    return b.length;
  };
  py.setStdout({ write: write('out') });
  py.setStderr({ write: write('err') });
  const t0 = performance.now();
  const g = py.globals.get('dict')();
  try {
    if (m.files) for (const f in m.files) py.FS.writeFile('/home/pyodide/' + f, m.files[f]);
    await py.runPythonAsync(m.code, { globals: g, filename: 'programme.py' });
    flush();
    postMessage({ type: 'done', ok: true, ms: Math.round(performance.now() - t0) });
  } catch (err) {
    let msg = String(err && err.message || err);
    // on retire les lignes internes de Pyodide de la trace
    msg = msg.split('\n').filter((l) => !/\/lib\/python|_pyodide|pyodide\/|eval_code|run_async|coroutine|CodeRunner|^\s*\.\.\.<\d+ lines?>\.\.\./.test(l)).join('\n');
    if (over) msg = 'Sortie trop longue (plus de 200 Ko) : le programme a été arrêté. Boucle infinie qui affiche en continu ?';
    flush();
    postMessage({ type: 'done', ok: false, error: msg.trim(), ms: Math.round(performance.now() - t0) });
  } finally { try { g.destroy(); } catch (e2) { /* ignoré */ } }
};
