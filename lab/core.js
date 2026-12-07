/* =====================================================================
   Labo d'entraînement — cœur : chargement à la demande, stockage local,
   console réutilisable, accueil du Labo, lien avec la progression.
   Chargé uniquement quand on ouvre la route #labo.
   ===================================================================== */
(function () {
  'use strict';
  const API = window.REVAPI;
  const esc = API.esc, ico = API.ico;
  const V = () => document.getElementById('view');
  const ver = API.version();
  const q = (u) => u + (ver && ver !== 'dev' ? '?v=' + ver : '');

  /* ---------------- chargement des modules ---------------- */
  const loaded = {}, loading = {};
  function load(src) {
    if (loaded[src]) return Promise.resolve();
    if (loading[src]) return loading[src];
    return (loading[src] = new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = q(src);
      s.onload = () => { loaded[src] = 1; res(); };
      s.onerror = () => { delete loading[src]; rej(new Error('Chargement impossible : ' + src + ' (hors connexion ?)')); };
      document.head.appendChild(s);
    }));
  }
  function need(list) { return list.reduce((p, s) => p.then(() => load(s)), Promise.resolve()); }
  // serveur Linux simulé (terminal, labs Linux, serveurs Linux du simulateur réseau)
  const LINUX = ['lab/term.js', 'lab/linux/shell.js', 'lab/linux/admin.js', 'lab/linux/svc.js', 'lab/linux/net.js', 'lab/linux/web.js', 'lab/linux/ssh.js', 'lab/linux/fw.js'];
  const NET = ['lab/net/addr.js', 'lab/net/engine.js', 'lab/net/cli.js', 'lab/net/pc.js'].concat(LINUX, ['lab/linux/bridge.js', 'lab/net/labs.js']);
  const MODS = {
    net: NET.concat(['lab/net/pcap.js', 'lab/net/wire.js', 'lab/linux/ui.js', 'lab/net/ui.js']),
    capture: NET.concat(['lab/net/pcap.js', 'lab/net/capex.js', 'lab/net/wire.js']),
    code: ['lab/cm.js', 'lab/runners.js', 'lab/sqldb.js', 'lab/codeex.js', 'lab/code.js'],
    terminal: LINUX.concat(['lab/linux/ui.js']),
    linux: LINUX.concat(['lab/linux/labs.js', 'lab/linux/ui.js']),
    outil: ['lab/net/addr.js', 'lab/tools.js'],
    uml: ['lab/uml.js'],
    gen: ['lab/net/addr.js', 'lab/gen.js'],
    phys: ['lab/phys/engine.js', 'lab/phys/physex.js', 'lab/phys/ui.js'],
    iot: ['lab/net/addr.js', 'lab/tools.js', 'lab/cm.js', 'lab/iot/cpp.js', 'lab/iot/mqtt.js', 'lab/iot/modbus.js', 'lab/iot/board.js', 'lab/iot/iotex.js', 'lab/iot/ui.js'],
  };

  /* ---------------- stockage du labo (séparé de la progression) ---------------- */
  const KEY = 'btsE4lab.v1';
  let DB = {};
  try { DB = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { DB = {}; }
  let saveT = null;
  const store = {
    get(k, def) { return DB[k] === undefined ? def : DB[k]; },
    set(k, v) {
      DB[k] = v; clearTimeout(saveT);
      saveT = setTimeout(() => {
        try { localStorage.setItem(KEY, JSON.stringify(DB)); }
        catch (e) { API.toast('Stockage local plein : supprime d’anciennes topologies (Labo → Simulateur → Ouvrir)'); }
      }, 300);
    },
    flush() { clearTimeout(saveT); try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) { /* ignoré */ } },
  };
  window.addEventListener('beforeunload', () => store.flush());

  /* ---------------- console réutilisable ---------------- */
  // adapter : { prompt(), exec(line) → string | Promise<string>, help?(line), complete?(line), password?(), qmark?: bool, ctrlZ?: string }
  function term(host, adapter, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="lb-term"><div class="out" aria-live="polite"></div><div class="ln"><span class="pr"></span><input type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Commande"></div></div>';
    const root = host.firstChild, out = root.querySelector('.out'), pr = root.querySelector('.pr'), inp = root.querySelector('input');
    const hist = (opts.history || []).slice(); let hi = hist.length, busy = false;
    function cls(line) {
      if (/^↳/.test(line)) return 'hint';
      if (/^%|^\s*\^$|Erreur|Error|Traceback|error:/.test(line)) return 'err';
      return '';
    }
    function print(text, c) {
      if (text == null) return;
      text = String(text);
      if (text.indexOf('\f') >= 0) { out.textContent = ''; text = text.replace(/\f/g, ''); if (!text) return; }
      const frag = document.createDocumentFragment();
      for (const line of text.split('\n')) {
        const d = document.createElement('div'); d.textContent = line || ' ';
        const k = c || cls(line); if (k) d.className = k;
        frag.appendChild(d);
      }
      out.appendChild(frag);
      while (out.childNodes.length > 1500) out.removeChild(out.firstChild);
      out.scrollTop = out.scrollHeight;
    }
    function refresh() {
      const p = adapter.prompt();
      pr.textContent = p;
      inp.type = adapter.password && adapter.password() ? 'password' : 'text';
    }
    async function run(line) {
      const pw = adapter.password && adapter.password();
      print(pr.textContent + (pw ? '' : line), pw ? 'dim' : 'cmd');
      if (!pw && line.trim()) { hist.push(line); hi = hist.length; if (opts.onHistory) opts.onHistory(hist); }
      busy = true; inp.disabled = true;
      try {
        let r = adapter.exec(line);
        if (r && typeof r.then === 'function') r = await r;
        if (r) {
          // une invite qui attend une réponse (Password:) s'affiche sans saut de ligne
          if (/^(Password|Username): $/.test(r) || /\n(Password|Username): $/.test(r)) print(r.replace(/(Password|Username): $/, '').replace(/\n$/, ''));
          else print(r);
        }
      } catch (e) { print('Erreur : ' + e.message, 'err'); }
      busy = false; inp.disabled = false; refresh(); inp.focus({ preventScroll: true });
      if (opts.onExec) opts.onExec(line);
    }
    inp.addEventListener('keydown', (e) => {
      if (busy) { e.preventDefault(); return; }
      if (e.key === 'Enter') { e.preventDefault(); const v = inp.value; inp.value = ''; run(v); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (hi > 0) { hi--; inp.value = hist[hi] || ''; } }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi < hist.length) { hi++; inp.value = hist[hi] || ''; } }
      else if (e.key === 'Tab') { e.preventDefault(); if (adapter.complete) inp.value = adapter.complete(inp.value); }
      else if (e.key === '?' && adapter.qmark && !(adapter.password && adapter.password())) {
        e.preventDefault(); print(pr.textContent + inp.value + '?', 'cmd'); print(adapter.help(inp.value));
      }
      else if (e.ctrlKey && (e.key === 'z' || e.key === 'Z') && adapter.ctrlZ) { e.preventDefault(); inp.value = ''; run(adapter.ctrlZ); }
      else if (e.ctrlKey && (e.key === 'c' || e.key === 'C') && !window.getSelection().toString()) { e.preventDefault(); print(pr.textContent + inp.value + '^C', 'dim'); inp.value = ''; if (adapter.interrupt) { adapter.interrupt(); refresh(); } }
      else if (e.ctrlKey && (e.key === 'l' || e.key === 'L')) { e.preventDefault(); out.textContent = ''; }
    });
    // claviers virtuels (téléphone) : « ? » arrive par l'événement input, pas keydown
    inp.addEventListener('input', () => {
      if (adapter.qmark && !(adapter.password && adapter.password()) && /\?$/.test(inp.value)) {
        const v = inp.value.slice(0, -1); inp.value = v;
        print(pr.textContent + v + '?', 'cmd'); print(adapter.help(v));
      }
    });
    root.addEventListener('mouseup', () => { if (!window.getSelection().toString()) inp.focus({ preventScroll: true }); });
    refresh();
    if (opts.welcome) print(opts.welcome, 'dim');
    return { print, refresh, focus: () => inp.focus({ preventScroll: true }), run, clear: () => { out.textContent = ''; }, input: inp };
  }

  /* ---------------- petits utilitaires d'interface ---------------- */
  function head(title, crumbs, extra) {
    return '<div class="lb-head"><div><div class="lb-crumb"><a href="#labo">Labo</a>' + (crumbs || []).map((c) => ' / ' + (c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : esc(c[0]))).join('') + '</div><h1>' + esc(title) + '</h1></div><span class="sp"></span>' + (extra || '') + '</div>';
  }
  function dl(name, text, mime) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: mime || 'text/plain' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function result(key, title, ok, xp, href) {
    const first = API.labResult(key, title, ok, xp, href);
    if (ok && first) { API.confetti(innerWidth / 2, innerHeight / 3, 70); API.toast('Réussi : ' + title + ' (+' + (xp || 30) + ' XP)'); }
    return first;
  }
  const done = (key) => !!API.S.lab.done[key];
  const CAP_N = 12, IOT_N = 14, PHYS_N = 9;
  const physDone = () => Object.keys(API.S.lab.done).filter((k) => k.indexOf('phys:') === 0).length;
  const iotDone = () => Object.keys(API.S.lab.done).filter((k) => k.indexOf('iot:') === 0).length;
  const capDone = () => Object.keys(API.S.lab.done).filter((k) => k.indexOf('cap:') === 0).length;

  /* ---------------- accueil du Labo ---------------- */
  const ENGINES = [
    ['Éditeur (CodeMirror 6)', ['lab/cm.js'], 0.6],
    ['Python 3 (Pyodide)', ['vendor/pyodide/pyodide.mjs', 'vendor/pyodide/pyodide.asm.mjs', 'vendor/pyodide/pyodide.asm.wasm', 'vendor/pyodide/python_stdlib.zip', 'vendor/pyodide/pyodide-lock.json', 'lab/py-worker.js'], 13],
    ['SQLite (sql.js)', ['vendor/sqljs/sql-wasm.js', 'vendor/sqljs/sql-wasm.wasm'], 0.7],
    ['Compilateur C/C++ (Clang 22)', ['vendor/clang/bundle.js', 'vendor/clang/llvm.core.wasm', 'vendor/clang/llvm.core2.wasm', 'vendor/clang/llvm.core3.wasm', 'vendor/clang/llvm.core4.wasm', 'vendor/clang/llvm-resources.tar', 'lab/cpp-worker.js', 'vendor/wasi/index.js', 'vendor/wasi/wasi.js', 'vendor/wasi/fd.js', 'vendor/wasi/fs_mem.js', 'vendor/wasi/wasi_defs.js', 'vendor/wasi/debug.js', 'vendor/wasi/strace.js', 'vendor/wasi/fs_opfs.js'], 96],
  ];
  function hub() {
    need(NET.concat(['lab/codeex.js', 'lab/linux/labs.js'])).then(() => {
      const labs = window.NetLabs.LABS, ex = (window.CodeEx && window.CodeEx.LIST) || [];
      const lx = (window.LinuxLabs && window.LinuxLabs.LABS) || []; const lxDone = lx.filter((l) => done('linux:' + l.id)).length;
      const nDone = labs.filter((l) => done('net:' + l.id)).length;
      const cDone = ex.filter((e) => done('code:' + e.id)).length;
      const it = (href, i, t, s, k) => '<a class="lb-item" href="' + href + '">' + ico(i, 'sm') + '<span><b>' + esc(t) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</span>' + (k ? '<span class="k">' + k + '</span>' : '') + '</a>';
      let h = '<div class="eyebrow" style="--tc:#34d399">' + ico('flask', 'sm') + 'Labo d’entraînement</div><h1>Labo</h1><p class="lead">Pratiquer comme en TP : configurer un réseau, programmer, filtrer, diagnostiquer. Tout fonctionne hors connexion et chaque réussite est vérifiée automatiquement.</p>';
      h += '<div class="lb-hub">';
      h += '<section class="lb-sec"><h3>' + ico('grid', 'sm') + 'Réseau</h3><p>Simulateur façon Packet Tracer : CLI Cisco, VLAN, routage, NAT, ACL, DHCP, capture des trames.</p>' +
        it('#labo/net', 'expand', 'Simulateur libre', 'Construis ta propre topologie', '') +
        it('#labo/net/labs', 'target', 'Labs guidés auto-corrigés', labs.length + ' labs du switch au sujet blanc', nDone + '/' + labs.length) +
        it('#labo/capture', 'search', 'Analyse de trames (Wireshark)', 'Captures à décortiquer, filtres d’affichage', capDone() + '/' + CAP_N) + '</section>';
      h += '<section class="lb-sec"><h3>' + ico('pen', 'sm') + 'Programmer</h3><p>Code exécuté dans l’appli : Python, SQL, C et C++ (vrai compilateur).</p>' +
        it('#labo/code/ex', 'check', 'Exercices de code auto-corrigés', ex.length + ' exercices avec tests cachés', cDone + '/' + ex.length) +
        it('#labo/code/python', 'play', 'Python', 'Console avec input() / print()', '') +
        it('#labo/code/sql', 'grid', 'SQL', 'Bases d’exemple tirées des sujets', '') +
        it('#labo/code/cpp', 'play', 'C / C++', 'Clang 22, C++17', '') +
        '</section>';
      h += '<section class="lb-sec"><h3>' + ico('keyboard', 'sm') + 'Administration Linux</h3><p>Serveur Debian simulé : comptes, droits, services, journaux, scripts, cron, DHCP, DNS, web, SSH, pare-feu.</p>' +
        it('#labo/linux', 'target', 'Labs d’administration auto-corrigés', lx.length + ' labs, du compte utilisateur au HTTPS', lxDone + '/' + lx.length) +
        it('#labo/terminal', 'keyboard', 'Terminal Linux libre', 'Avec éditeur nano, sudo, systemctl, apt…', '') +
        it('#labo/terminal/ex', 'check', 'Exercices rapides du terminal', 'Fichiers, droits, iptables', '') + '</section>';
      h += '<section class="lb-sec"><h3>' + ico('bolt', 'sm') + 'IoT et bus de terrain</h3><p>Carte ESP32 virtuelle programmée en C++, broker MQTT et bus Modbus.</p>' +
        it('#labo/iot', 'play', 'Carte ESP32 virtuelle', 'LED, bouton, capteurs, LCD, interruptions', '') +
        it('#labo/iot/ex', 'check', 'Exercices IoT auto-corrigés', 'Programmes, MQTT, trames Modbus', iotDone() + '/' + IOT_N) +
        it('#labo/iot/mqtt', 'sync', 'Broker MQTT', 'Topics, jokers, QoS, retain', '') +
        it('#labo/iot/modbus', 'grid', 'Bus Modbus', 'Esclaves virtuels RTU et TCP', '') + '</section>';
      h += '<section class="lb-sec"><h3>' + ico('chart', 'sm') + 'Physique interactive</h3><p>Instruments de mesure et calculs de la partie physique de l’E4.</p>' +
        it('#labo/phys/oscillo', 'chart', 'Oscilloscope et générateur', '2 voies, calibres, mesures automatiques', '') +
        it('#labo/phys/rc', 'sync', 'Filtre RC et diagramme de Bode', 'fc, gain, déphasage en direct', '') +
        it('#labo/phys/liaison', 'grid', 'Bilans de liaison', 'Radio (Friis) et fibre optique', '') +
        it('#labo/phys', 'check', 'Exercices guidés de physique', '3 par outil', physDone() + '/' + PHYS_N) + '</section>';
      h += '<section class="lb-sec"><h3>' + ico('dice', 'sm') + 'Outils</h3><p>Calculer, décoder, vérifier — avec l’explication pas à pas.</p>' +
        it('#labo/outil/ip', 'grid', 'Calculateur IP / sous-réseaux / VLSM', 'Explication en binaire', '') +
        it('#labo/outil/trame', 'search', 'Décodeur de trames', 'Ethernet, IP, TCP, UDP, Modbus', '') +
        it('#labo/outil/modbus', 'sync', 'Constructeur Modbus + CRC', 'RTU et TCP', '') +
        it('#labo/outil/conv', 'chart', 'Conversions et interrupteurs DIP', 'Binaire, hexa, décimal', '') +
        it('#labo/uml', 'pen', 'Éditeur UML vérifié', 'Cas d’utilisation, séquence', '') + '</section>';
      h += '<section class="lb-sec"><h3>' + ico('bolt', 'sm') + 'Générateur d’exercices</h3><p>Exercices aléatoires corrigés, à l’infini.</p>' +
        it('#labo/gen/masque', 'dice', 'Masques et CIDR', '', '') + it('#labo/gen/sousreseau', 'dice', 'Sous-réseaux', '', '') +
        it('#labo/gen/conversion', 'dice', 'Conversions bin / hexa / déc', '', '') + it('#labo/gen/db', 'dice', 'Décibels (dB, dBm)', '', '') +
        it('#labo/gen/can', 'dice', 'Conversion analogique-numérique', '', '') + it('#labo/gen/serie', 'dice', 'Temps de transmission série', '', '') +
        '<div class="lb-note" style="margin:6px 0 0">Réussis : <b>' + (API.S.lab.gen || 0) + '</b></div></section>';
      h += '</div>';
      h += offlineBlock();
      API.setView(h, 'Labo');
      const b = document.getElementById('lbOffline'); if (b) b.onclick = prefetch;
    }).catch(fail);
  }
  function offlineBlock() {
    const desk = API.desk();
    let h = '<div class="lb-note"><b>Hors connexion.</b> ';
    if (desk) h += 'Dans l’application Windows, tous les moteurs sont installés avec l’appli : rien à télécharger.';
    else h += 'Les moteurs lourds ne sont téléchargés <b>qu’à la première utilisation</b>, puis gardés en cache. Pour tout préparer d’un coup (avant un trajet sans réseau) : <button type="button" class="lb-btn" id="lbOffline">' + ico('install', 'sm') + 'Télécharger les moteurs (≈ 110 Mo)</button> <span id="lbOffSt" class="lb-status"></span>';
    h += '<br>Poids : éditeur 0,6 Mo · Python 13 Mo · SQLite 0,7 Mo · compilateur C/C++ 96 Mo (≈ 27 Mo compressés).</div>';
    return h;
  }
  async function prefetch() {
    const st = document.getElementById('lbOffSt'); const all = [];
    for (const e of ENGINES) for (const f of e[1]) all.push(f);
    for (const m in MODS) for (const f of MODS[m]) if (all.indexOf(f) < 0) all.push(f);
    let n = 0;
    for (const f of all) {
      st.textContent = 'Téléchargement ' + (++n) + '/' + all.length + ' : ' + f.split('/').pop() + '…';
      try { const r = await fetch(f.indexOf('vendor/') === 0 ? f : q(f)); await r.arrayBuffer(); } catch (e) { st.textContent = 'Échec : ' + f + ' (connexion ?)'; st.className = 'lb-status ko'; return; }
    }
    st.textContent = 'Prêt : le Labo fonctionne maintenant hors connexion.'; st.className = 'lb-status ok';
  }
  function fail(e) { API.setView('<div class="empty"><b>Labo indisponible</b>' + esc(e.message) + '</div>', 'Labo'); }

  /* ---------------- routeur du Labo ---------------- */
  let current = null;
  function route(args) {
    args = (args || []).filter((x) => x !== '');
    const a0 = args[0] || '';
    if (current && current.leave) { try { current.leave(); } catch (e) { /* ignoré */ } }
    current = null;
    if (!a0) return hub();
    const key = a0 === 'ex' ? 'code' : a0;
    const files = MODS[key];
    if (!files) return hub();
    API.setView('<div class="empty"><b>Chargement…</b>' + esc(a0) + '</div>', 'Labo');
    need(files).then(() => {
      const m = LAB.mods[key]; if (!m) throw new Error('Module absent : ' + key);
      current = m; m.render(args);
    }).catch(fail);
  }
  function leave() { if (current && current.leave) { try { current.leave(); } catch (e) { /* ignoré */ } } current = null; store.flush(); }

  window.LAB = { API, mods: {}, need, load, store, term, head, dl, result, done, route, leave, q, esc, ico };
})();
