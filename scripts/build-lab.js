/* Construit les fichiers « lourds » du Labo à partir de node_modules (npm install d'abord) :
   - lab/cm.js           : éditeur CodeMirror 6 en un seul fichier (MIT)
   - vendor/pyodide/     : Python 3 en WebAssembly (MPL-2.0)
   - vendor/sqljs/       : SQLite en WebAssembly (MIT)
   - vendor/clang/       : Clang/LLD en WebAssembly, YoWASP (ISC + Apache-2.0 avec exception LLVM)
   - vendor/wasi/        : petite implémentation WASI pour exécuter les programmes C/C++ (MIT/Apache-2.0)
   Ces fichiers sont versionnés (le site GitHub Pages et l'appli Windows les servent tels quels)
   et ne sont chargés par l'appli QUE lorsqu'on ouvre l'outil correspondant.
   Usage : npm run build:lab */
'use strict';
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const nm = (...p) => path.join(root, 'node_modules', ...p);
const out = (...p) => path.join(root, ...p);
const mk = (d) => fs.mkdirSync(d, { recursive: true });
const copy = (src, dst) => { mk(path.dirname(dst)); fs.copyFileSync(src, dst); };
const size = (f) => fs.statSync(f).size;
const mo = (n) => (n / 1048576).toFixed(2) + ' Mo';

async function main() {
  // 1. Éditeur
  const esbuild = require('esbuild');
  const ver = (p) => require(nm(p, 'package.json')).version;
  await esbuild.build({
    entryPoints: [path.join(__dirname, 'lab', 'editor-entry.mjs')],
    bundle: true, minify: true, format: 'iife', target: ['es2019'],
    outfile: out('lab', 'cm.js'), legalComments: 'none',
    banner: { js: '/* CodeMirror ' + ver('@codemirror/view') + ' (MIT, https://codemirror.net) — bundle généré par scripts/build-lab.js */' },
  });
  // commentaires du code : un gris-vert lisible (4,5:1) à la place du gris d'origine du thème
  fs.writeFileSync(out('lab', 'cm.js'), fs.readFileSync(out('lab', 'cm.js'), 'utf8').replace('#7d8799', '#93afa6'));
  console.log('lab/cm.js', mo(size(out('lab', 'cm.js'))));

  // 2. Pyodide (fichiers nécessaires au cœur Python, sans paquets supplémentaires)
  for (const f of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json'])
    copy(nm('pyodide', f), out('vendor', 'pyodide', f));
  fs.writeFileSync(out('vendor', 'pyodide', 'LICENSE.txt'),
    'Pyodide ' + ver('pyodide') + ' — Mozilla Public License 2.0\nSource : https://github.com/pyodide/pyodide\n' +
    'Fichiers distribués sans modification. Texte de la licence : https://www.mozilla.org/MPL/2.0/\n' +
    'CPython est distribué sous la licence PSF : https://docs.python.org/3/license.html\n');

  // 3. sql.js
  for (const f of ['sql-wasm.js', 'sql-wasm.wasm']) copy(nm('sql.js', 'dist', f), out('vendor', 'sqljs', f));
  copy(nm('sql.js', 'LICENSE'), out('vendor', 'sqljs', 'LICENSE'));

  // 4. WASI (ES modules, copiés tels quels)
  const wasiDist = nm('@bjorn3/browser_wasi_shim', 'dist');
  for (const f of fs.readdirSync(wasiDist).filter((f) => f.endsWith('.js'))) copy(path.join(wasiDist, f), out('vendor', 'wasi', f));
  fs.writeFileSync(out('vendor', 'wasi', 'LICENSE.txt'), '@bjorn3/browser_wasi_shim ' + ver('@bjorn3/browser_wasi_shim') +
    ' — MIT OR Apache-2.0 — https://github.com/bjorn3/browser_wasi_shim\n');

  // 5. Clang : bundle + wasm, ressources élaguées (en-têtes d'autres processeurs et cibles inutiles)
  const cg = nm('@yowasp/clang', 'gen');
  for (const f of fs.readdirSync(cg).filter((f) => /^(bundle\.js|llvm\.core\d*\.wasm)$/.test(f))) copy(path.join(cg, f), out('vendor', 'clang', f));
  const tar = fs.readFileSync(path.join(cg, 'llvm-resources.tar'));
  const pruned = pruneTar(tar, (name) => keepClangFile(name));
  fs.writeFileSync(out('vendor', 'clang', 'llvm-resources.tar'), pruned.buf);
  console.log('clang resources', mo(tar.length), '→', mo(pruned.buf.length), '(' + pruned.removed + ' fichiers retirés)');
  fs.writeFileSync(out('vendor', 'clang', 'LICENSE.txt'),
    '@yowasp/clang ' + ver('@yowasp/clang') + ' — paquet ISC (https://github.com/YoWASP/clang)\n' +
    'LLVM, Clang, LLD, libc++, libc++abi, compiler-rt : Apache License 2.0 with LLVM Exceptions (https://llvm.org/LICENSE.txt)\n' +
    'wasi-libc : Apache-2.0 WITH LLVM-exception / MIT / CC0 (https://github.com/WebAssembly/wasi-libc)\n' +
    'Modification : llvm-resources.tar est élagué des en-têtes propres à d\'autres processeurs (x86, ARM, PowerPC, Hexagon…) et des bibliothèques d\'autres cibles.\n');

  let total = 0;
  for (const d of ['vendor/pyodide', 'vendor/sqljs', 'vendor/clang', 'vendor/wasi']) {
    const s = fs.readdirSync(out(d)).reduce((a, f) => a + size(out(d, f)), 0);
    total += s; console.log(d.padEnd(16), mo(s));
  }
  console.log('total vendor     ', mo(total));
}

// Garde seulement ce qui sert à compiler pour wasm32-wasip1 (cible par défaut).
function keepClangFile(name) {
  const n = name.replace(/^usr\//, '');
  if (n.endsWith('/') && !/^lib\/wasm32-(wasip2|wasip3|wasi-threads|wasip1-threads)/.test(n)) return true; // répertoires
  if (/^lib\/(wasm32-wasip1|wasm32-unknown-wasip1)\//.test(n)) return true;
  if (/^lib\//.test(n) && !/^lib\/clang\//.test(n)) return false;          // autres cibles (wasip2, threads, p3…)
  if (/^include\/(wasm32-wasip(2|3)|wasm32-wasi-threads|wasm32-wasip1-threads)\//.test(n)) return false;
  // en-têtes intrinsèques d'autres processeurs (uniquement à la racine de include/)
  if (/^include\/[^/]+\.h$/.test(n) &&
      /^include\/(avx|amx|hexagon|hvx_|altivec|htm|opencl|vecintrin|lasx|lsx|arm_|riscv_|sifive_|velintrin|ve_|ppc_|msa|s390|__clang_cuda|__clang_hip|__clang_spirv|[a-z0-9]*intrin\.h$|x86|ia32|mm_malloc|cet\.h|cpuid\.h)/.test(n) &&
      !/^include\/wasm_simd128\.h$/.test(n)) return false;
  if (/^include\/(cuda_wrappers|openmp_wrappers|ppc_wrappers|llvm_libc_wrappers|zos_wrappers|sanitizer|fuzzer|xray|profile|orc)\//.test(n)) return false;
  return true;
}

// Lecture / réécriture minimale d'une archive tar (blocs de 512 octets).
function pruneTar(buf, keep) {
  const parts = []; let off = 0, removed = 0, pending = null, paxPath = null;
  while (off + 512 <= buf.length) {
    const hdr = buf.subarray(off, off + 512);
    if (hdr.every((b) => b === 0)) break;
    const str = (a, b) => hdr.subarray(a, b).toString('latin1').replace(/\0.*$/s, '');
    let name = (str(345, 500) ? str(345, 500) + '/' : '') + str(0, 100);
    const sz = parseInt(str(124, 136).trim() || '0', 8);
    const total = 512 + Math.ceil(sz / 512) * 512;
    const type = String.fromCharCode(hdr[156] || 48);
    const block = buf.subarray(off, off + total);
    off += total;
    if (type === 'g') { parts.push(block); continue; }
    if (type === 'x' || type === 'L') {           // en-tête étendu : s'applique à l'entrée suivante
      const data = block.subarray(512, 512 + sz).toString('utf8');
      if (type === 'L') paxPath = data.replace(/\0.*$/s, '');
      else { const m = data.match(/\d+ path=([^\n]*)\n/); if (m) paxPath = m[1]; }
      pending = (pending || []).concat([block]);
      continue;
    }
    if (paxPath) name = paxPath;
    if (type === '5' || keep(name)) { if (pending) parts.push(...pending); parts.push(block); }
    else removed++;
    pending = null; paxPath = null;
  }
  parts.push(Buffer.alloc(1024));
  return { buf: Buffer.concat(parts), removed };
}

main().catch((e) => { console.error(e); process.exit(1); });
