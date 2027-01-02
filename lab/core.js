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
        catch (e) { API.toast('Stockage local plein : supprime d’anciennes topologies dans le simulateur, bouton Ouvrir'); }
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
  // le chemin (2e argument) n'est plus affiché : la flèche de retour mène au même endroit
  function head(title, crumbs, extra) {
    return '<header class="lb-head"><h1>' + API.typo(esc(title)) + '</h1>' + (extra ? '<div class="lb-extra">' + extra + '</div>' : '') + '</header>';
  }
  const NIVEAU = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
  // liste de missions : une station pleine quand c'est réussi, cerclée quand c'est à reprendre
  function missions(items, tc) {
    return '<div class="liste cols">' + items.map((x) => {
      const ok = done(x.key), f = API.S.lab.fails[x.key], cours = !ok && !f && x.cours;
      const etat = ok ? 'réussi' : f ? 'à reprendre' : cours ? 'commencé' : '';
      return API.lig(x.href, esc(x.title), [NIVEAU[x.lvl], x.sub].filter(Boolean).map(esc).join(', ') + (etat ? '<span class="sr">, ' + etat + '</span>' : ''), { tc: tc || API.F('aqua'), n: ok ? API.noeud('plein', 'check') : API.noeud(f || cours ? '' : 'vide'), v: f && !ok ? 'À reprendre' : cours ? 'Commencé' : '' });
    }).join('') + '</div>';
  }
  // boutons d'une mission et indices : même présentation partout
  const indices = (l) => '<div class="call tip">' + l.map((x) => '<p>' + esc(x) + '</p>').join('') + '</div>';
  /* Sur téléphone, un établi montre un volet à la fois (consignes, réseau, console…).
     volets = [[libellé, sélecteur], …] ; l'établi garde tout à l'écran sur PC. */
  function volets(grille, liste, depart) {
    if (!grille) return { va() {}, nomme() {} };
    const barre = document.createElement('div'); barre.className = 'volets'; barre.setAttribute('role', 'tablist');
    barre.innerHTML = liste.map((v, i) => '<button type="button" role="tab" data-v="' + i + '">' + esc(v[0]) + '</button>').join('');
    grille.classList.add('a-volets'); grille.after(barre); document.getElementById('view').classList.add('etabli');
    liste.forEach((v, i) => { const e = grille.querySelector(v[1]); if (e) e.dataset.volet = i; });
    const va = (i) => {
      grille.querySelectorAll('[data-volet]').forEach((e) => e.classList.toggle('vu', +e.dataset.volet === i));
      barre.querySelectorAll('button').forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', String(k === i)); });
      if (innerWidth < 900) window.dispatchEvent(new Event('resize'));
    };
    barre.onclick = (e) => { const b = e.target.closest('[data-v]'); if (b) va(+b.dataset.v); };
    va(depart || 0);
    return { va, nomme: (i, t) => { const b = barre.children[i]; if (b) b.textContent = t; } };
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
      const labs = window.NetLabs.LABS, ex = (window.CodeEx && window.CodeEx.LIST) || [], lx = (window.LinuxLabs && window.LinuxLabs.LABS) || [], tx = (window.TermCore && window.TermCore.TEX) || [];
      const F = API.F, n = (l, p) => l.filter((x) => done(p + x.id)).length;
      // une famille de missions : station vide, entamée ou pleine, et le compte à droite
      const fam = (href, t, s, c, k, tot) => API.lig(href, esc(t), esc(s), { tc: F(c), n: k >= tot ? API.noeud('plein', 'check') : API.noeud(k ? '' : 'vide'), v: k + ' sur ' + tot });
      const out = (href, i, t, s) => API.lig(href, esc(t), esc(s), { ic: i });
      let h = API.tete('Labo', 'Pratiquer comme en TP : configurer, programmer, filtrer, dépanner. Chaque réussite est vérifiée automatiquement, et tout marche hors connexion.');
      h += '<h2>Missions corrigées</h2><div class="liste cols">' +
        fam('#labo/net/labs', 'Réseau', 'VLAN, routage, NAT, ACL, DHCP', 'bleu', n(labs, 'net:'), labs.length) +
        fam('#labo/capture', 'Analyse de trames', 'Captures façon Wireshark', 'orange', capDone(), CAP_N) +
        fam('#labo/code/ex', 'Programmation', 'Python, C, C++ et SQL', 'citron', n(ex, 'code:'), ex.length) +
        fam('#labo/linux', 'Administration Linux', 'Comptes, services, web, SSH, pare-feu', 'ardoise', n(lx, 'linux:'), lx.length) +
        fam('#labo/terminal/ex', 'Terminal', 'Fichiers, droits, iptables', 'ardoise', n(tx, 'code:'), tx.length) +
        fam('#labo/iot/ex', 'Objets connectés', 'ESP32, MQTT, trames Modbus', 'aqua', iotDone(), IOT_N) +
        fam('#labo/phys', 'Physique', 'Oscilloscope, filtre RC, bilans de liaison', 'rose', physDone(), PHYS_N) + '</div>';
      h += '<h2>Essayer librement</h2><div class="liste cols">' +
        out('#labo/net', 'expand', 'Simulateur réseau', 'Construis ta topologie, configure en CLI Cisco') +
        out('#labo/terminal', 'keyboard', 'Serveur Linux', 'Debian simulé, avec nano, sudo, systemctl, apt') +
        out('#labo/code/python', 'pen', 'Python', 'Console avec input() et print()') +
        out('#labo/code/sql', 'grid', 'SQL', 'Bases d’exemple prêtes à interroger') +
        out('#labo/code/cpp', 'pen', 'C et C++', 'Vrai compilateur, Clang 22') +
        out('#labo/iot', 'bolt', 'Carte ESP32', 'LED, bouton, capteurs, écran, interruptions') +
        out('#labo/iot/mqtt', 'sync', 'Broker MQTT', 'Topics, jokers, QoS, retain') +
        out('#labo/iot/modbus', 'grid', 'Bus Modbus', 'Esclaves virtuels RTU et TCP') +
        out('#labo/phys/oscillo', 'chart', 'Oscilloscope', 'Deux voies, générateur, mesures') +
        out('#labo/phys/rc', 'chart', 'Filtre RC', 'Fréquence de coupure, gain, diagramme de Bode') +
        out('#labo/phys/liaison', 'chart', 'Bilans de liaison', 'Radio et fibre optique') + '</div>';
      h += '<h2>Schémas à manipuler</h2><div class="liste cols">' + window.Schemas.ORDRE.map((id) => out('#schema/' + id, 'expand', window.Schemas.S[id].titre, window.Schemas.S[id].intro)).join('') + '</div>';
      h += '<h2>Calculer et vérifier</h2><div class="liste cols">' +
        out('#labo/outil/ip', 'grid', 'Sous-réseaux et VLSM', 'Le calcul, expliqué en binaire') +
        out('#labo/outil/trame', 'search', 'Décodeur de trames', 'Ethernet, IP, TCP, UDP, Modbus') +
        out('#labo/outil/modbus', 'sync', 'Trames Modbus', 'RTU et TCP, avec le CRC') +
        out('#labo/outil/conv', 'chart', 'Conversions', 'Binaire, hexadécimal, interrupteurs DIP') +
        out('#labo/uml', 'pen', 'Schémas UML', 'Cas d’utilisation et séquence, vérifiés') + '</div>';
      const g = API.S.lab.gen || 0;
      h += '<h2>Exercices au hasard</h2><p class="muted">Des valeurs nouvelles à chaque fois.' + (g ? ' Déjà ' + g + ' réussi' + (g > 1 ? 's' : '') + '.' : '') + '</p><div class="row lb-puces">' +
        [['masque', 'Masques et CIDR'], ['sousreseau', 'Sous-réseaux'], ['conversion', 'Conversions'], ['db', 'Décibels'], ['can', 'Conversion analogique'], ['serie', 'Transmission série']].map((x) => '<a class="btn" href="#labo/gen/' + x[0] + '">' + x[1] + '</a>').join('') + '</div>';
      h += offlineBlock();
      API.setView(h, 'Labo');
      const b = document.getElementById('lbOffline'); if (b) b.onclick = prefetch;
    }).catch(fail);
  }
  function offlineBlock() {
    if (API.desk()) return '<h2>Hors connexion</h2><p class="muted">Dans l’application Windows, tous les moteurs sont déjà installés : rien à télécharger.</p>';
    return '<h2>Hors connexion</h2><p class="muted">Les moteurs lourds se téléchargent à la première utilisation, puis restent sur l’appareil : Python 13 Mo, compilateur C et C++ 96 Mo. Pour tout préparer avant un trajet sans réseau :</p>' +
      '<div class="row"><button type="button" class="btn" style="white-space:normal" id="lbOffline">' + ico('install', 'sm') + 'Tout télécharger, environ 110 Mo</button><span id="lbOffSt" class="lb-status" role="status"></span></div>';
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
  function fail(e) { API.setView('<div class="empty"><b>Labo indisponible</b>' + esc(e.message) + '<a class="btn" href="#labo">Revenir au Labo</a></div>', 'Labo'); }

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
    // l'attente ne s'affiche que si elle dure : pas de clignotement quand tout est déjà chargé
    const att = setTimeout(() => API.setView('<div class="lb-att"><p class="muted">Ouverture du labo</p><div class="charge"></div></div>', 'Labo'), 160), ici = API.route();
    need(files).then(() => {
      clearTimeout(att); if (API.route() !== ici) return;
      const m = LAB.mods[key]; if (!m) throw new Error('Module absent : ' + key);
      current = m; m.render(args);
    }).catch((e) => { clearTimeout(att); fail(e); });
  }
  function leave() { if (current && current.leave) { try { current.leave(); } catch (e) { /* ignoré */ } } current = null; store.flush(); }

  window.LAB = { API, mods: {}, need, load, store, term, head, missions, indices, volets, NIVEAU, dl, result, done, route, leave, q, esc, ico };
})();
