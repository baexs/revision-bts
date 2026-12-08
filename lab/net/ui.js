/* =====================================================================
   Simulateur réseau — interface (topologie, panneaux, mode simulation, labs guidés)
   Le moteur (engine.js), la CLI (cli.js) et les labs (labs.js) sont testés à part.
   ===================================================================== */
(function () {
  'use strict';
  const L = window.LAB, API = L.API, esc = API.esc, ico = API.ico;
  const E = window.NetEngine, A = window.NetAddr, CLI = window.NetCLI, PC = window.NetPC, LABS = window.NetLabs;
  const TYPES = E.TYPES;
  const PAL = ['pc', 'laptop', 'server', 'switch', 'router', 'firewall', 'ap', 'cloud'];
  const ICON = {
    pc: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4"/>',
    laptop: '<rect x="5" y="5" width="14" height="10" rx="1"/><path d="M2 19h20l-2-4H4z"/>',
    server: '<rect x="5" y="3" width="14" height="6" rx="1"/><rect x="5" y="10" width="14" height="6" rx="1"/><path d="M8 6h.01M8 13h.01M12 19v2M8 21h8"/>',
    switch: '<rect x="2" y="7" width="20" height="10" rx="2"/><path d="M6 12h4M8 10l2 2-2 2M18 12h-4M16 10l-2 2 2 2"/>',
    router: '<circle cx="12" cy="12" r="9"/><path d="M8 9l2.5 2.5M8 9h2.5M8 9v2.5M16 15l-2.5-2.5M16 15h-2.5M16 15v-2.5M16 9l-2.5 2.5M16 9h-2.5M16 9v2.5M8 15l2.5-2.5M8 15h2.5M8 15v-2.5"/>',
    firewall: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 14.5h18M9 5v5M15 10v4.5M9 14.5V19"/>',
    ap: '<rect x="6" y="13" width="12" height="6" rx="1.5"/><path d="M12 13V9M8.5 7.5a5 5 0 0 1 7 0M6 5a8.5 8.5 0 0 1 12 0"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.5 4.25 4.25 0 0 0 7 18z"/>',
  };
  const COLOR = { pc: 'var(--d-pc)', laptop: 'var(--d-laptop)', server: 'var(--d-server)', switch: 'var(--d-switch)', router: 'var(--d-router)', firewall: 'var(--d-firewall)', ap: 'var(--d-ap)', cloud: 'var(--d-cloud)' };
  const PKT = { arp: '#facc15', icmp: '#f472b6', tcp: '#60a5fa', udp: '#4ade80', dhcp: '#34d399', dns: '#2dd4bf' };

  let S = null;            // état de l'espace de travail courant
  const md = (s) => API.md(s);

  /* ============================== entrée du module ============================== */
  L.mods.net = {
    render(args) {
      if (args[1] === 'labs') return labList();
      const lab = args[1] ? LABS.LABS.find((l) => l.id === args[1]) : null;
      if (args[1] && !lab) return labList();
      openWorkspace(lab);
    },
    leave() { stopAnim(); if (S) { save(); if (S.ro) S.ro.disconnect(); } document.removeEventListener('keydown', onKey); S = null; },
  };

  /* ============================== liste des labs ============================== */
  function labList() {
    const lv = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
    let h = L.head('Labs réseau guidés', [['Réseau', '#labo/net']], '<a class="lb-btn" href="#labo/net">' + ico('expand', 'sm') + 'Simulateur libre</a>');
    h += '<p class="lead" style="margin-top:0">Chaque lab part d’une topologie prête. Tu configures avec la CLI ou le Bureau des PC, puis <b>Vérifier</b> lance des tests réels dans le simulateur (ping, connexions TCP, DHCP…).</p>';
    h += '<div class="tw"><table class="tbl" style="width:100%"><thead><tr><th>#</th><th>Lab</th><th>Niveau</th><th>Notions</th><th>État</th></tr></thead><tbody>';
    LABS.LABS.forEach((l, i) => {
      const ok = L.done('net:' + l.id), f = API.S.lab.fails['net:' + l.id], cur = L.store.get('net:lab:' + l.id);
      h += '<tr><td>' + (i + 1) + '</td><td><a href="#labo/net/' + l.id + '"><b>' + esc(l.title) + '</b></a><br><small class="muted">' + esc(l.goal) + '</small></td><td>' + API.lvlChip(l.lvl) + '<br><small class="muted">' + lv[l.lvl] + '</small></td><td><small>' + l.tags.map(esc).join(', ') + '</small></td><td>' +
        (ok ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : f ? '<span class="chip ko">à reprendre</span>' : cur ? '<span class="chip">en cours</span>' : '<span class="muted small">—</span>') + '</td></tr>';
    });
    h += '</tbody></table></div>';
    API.setView(h, 'Labs réseau');
  }

  /* ============================== espace de travail ============================== */
  function openWorkspace(lab) {
    const key = lab ? 'net:lab:' + lab.id : 'net:sandbox';
    const saved = L.store.get(key);
    let net;
    try { net = saved ? new E.Net(saved) : lab ? LABS.build(lab) : new E.Net({ devices: [], links: [] }); }
    catch (e) { net = lab ? LABS.build(lab) : new E.Net({ devices: [], links: [] }); }
    S = { net, lab, key, sel: null, mode: 'select', place: null, linkA: null, view: { x: 0, y: 0, k: 1 }, cons: {}, terms: {}, hosts: {},
      sim: { events: [], i: -1, timer: null, label: '' }, simOn: L.store.get('net:simOn', false), tab: {}, checked: null, hintN: 0, tried: false, showPorts: L.store.get('net:ports', true) };
    let h = L.head(lab ? lab.title : 'Simulateur réseau', lab ? [['Labs', '#labo/net/labs']] : [['Réseau']], lab ? '' : '<a class="lb-btn" href="#labo/net/labs">' + ico('target', 'sm') + 'Labs guidés</a>');
    h += '<div class="lb-net' + (lab ? ' guided' : '') + '">';
    h += '<div class="lb-bar" id="nbar"></div>';
    if (lab) h += '<section class="lb-panel lb-ex" id="nlab"><header>Consignes<span class="sp"></span>' + API.lvlChip(lab.lvl) + '<button type="button" class="lb-btn" id="nfold" title="Replier les consignes">«</button></header><div class="body" id="nlabb"></div></section>';
    h += '<div class="lb-canvas" id="ncv"><svg id="nsvg" aria-label="Topologie du réseau"></svg><div class="lb-palette" id="npal"></div><div class="lb-zoom"><button type="button" data-z="in" aria-label="Zoomer">+</button><button type="button" data-z="out" aria-label="Dézoomer">−</button><button type="button" data-z="fit" aria-label="Tout afficher">⤢</button></div><div class="lb-tip" id="ntip" hidden></div></div>';
    h += '<div class="lb-side"><section class="lb-panel" id="nside"></section></div>';
    h += '</div>';
    API.setView(h, lab ? lab.title : 'Simulateur réseau');
    const fold = document.getElementById('nfold');
    if (fold) fold.onclick = () => { const g = document.querySelector('.lb-net'); g.classList.toggle('folded'); fold.textContent = g.classList.contains('folded') ? '»' : '«'; };
    bar(); palette(); if (lab) labPanel(); fit(); draw(); side();
    bindCanvas();
    // recadrage quand la zone change de taille (chargement du CSS, rotation du téléphone…)
    const cvEl = document.getElementById('ncv');
    if (window.ResizeObserver) { S.ro = new ResizeObserver(() => { if (S && !S.userView) { fit(); draw(); } }); S.ro.observe(cvEl); }
    document.addEventListener('keydown', onKey);
  }
  function save() { if (S) L.store.set(S.key, S.net.toJSON()); }
  // la vérification n'est remise à zéro que si la configuration a réellement changé (pas après un simple ping)
  function sig() { return JSON.stringify([S.net.topo.devices.map((d) => [d.type, d.name, d.cfg]), S.net.topo.links]); }
  function changed() {
    save(); draw();
    if (S.lab && S.checked) { const s = sig(); if (s !== S.checkSig) { S.checked = null; labPanel(); } }
  }

  /* ---------------- barre d'outils ---------------- */
  function bar() {
    const b = document.getElementById('nbar'); if (!b) return;
    const lab = S.lab;
    b.innerHTML =
      btn('mode-select', 'Sélection', 'arrow', S.mode === 'select') + btn('mode-link', 'Câbler', 'sync', S.mode === 'link') +
      btn('mode-probe', 'Sonde', 'search', S.mode === 'probe') + btn('del', 'Supprimer', 'x') +
      btn('cap', 'Capture' + (S.net.cap.frames.length ? ' (' + S.net.cap.frames.length + ')' : ''), 'chart', !!S.capOpen) + '<span class="sp"></span>' +
      btn('sim', 'Mode simulation', 'play', S.simOn) + btn('ports', 'Ports', 'eye', S.showPorts) +
      (lab ? btn('check', 'Vérifier', 'check', false, 'pri') + btn('reset', 'Réinitialiser', 'reset')
        : btn('new', 'Nouveau', 'reset') + btn('open', 'Ouvrir', 'book') + btn('saveas', 'Enregistrer', 'install') + btn('export', 'Exporter', 'paper') + '<label class="lb-btn">' + ico('sync', 'sm') + 'Importer<input type="file" accept=".json,application/json" id="nimp" hidden></label>');
    b.onclick = (e) => { const t = e.target.closest('[data-n]'); if (t) action(t.getAttribute('data-n')); };
    const imp = document.getElementById('nimp'); if (imp) imp.onchange = importFile;
  }
  function btn(n, label, i, on, cls) { if (n === 'cap') setTimeout(probeCount, 0); return '<button type="button" class="lb-btn' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-n="' + n + '">' + ico(i, 'sm') + label + '</button>'; }
  function action(n) {
    if (n === 'mode-select') { S.mode = 'select'; S.linkA = null; S.place = null; tip(''); }
    else if (n === 'mode-link') { S.mode = 'link'; S.linkA = null; tip('Câbler : clique sur le premier équipement'); }
    else if (n === 'mode-probe') { S.mode = 'probe'; S.linkA = null; tip('Sonde : clique sur un câble pour poser (ou retirer) une sonde de capture, puis lance un ping, un curl, un DHCP…'); }
    else if (n === 'cap') { S.capOpen = !S.capOpen; capDock(); }
    else if (n === 'del') delSel();
    else if (n === 'sim') { S.simOn = !S.simOn; L.store.set('net:simOn', S.simOn); if (!S.simOn) { stopAnim(); S.sim.i = -1; draw(); } side(); }
    else if (n === 'ports') { S.showPorts = !S.showPorts; L.store.set('net:ports', S.showPorts); draw(); }
    else if (n === 'check') return verify();
    else if (n === 'reset') { if (confirm('Repartir de la topologie de départ du lab ? Ta configuration actuelle sera perdue.')) { L.store.set(S.key, undefined); const lab = S.lab; L.mods.net.leave(); openWorkspace(lab); } return; }
    else if (n === 'new') { if (confirm('Vider l’espace de travail ? (Enregistre d’abord si besoin.)')) { S.net = new E.Net({ devices: [], links: [] }); S.cons = {}; S.terms = {}; S.sel = null; changed(); side(); } }
    else if (n === 'open') return openDialog();
    else if (n === 'saveas') { const name = prompt('Nom de la topologie :', 'Ma topologie'); if (name) { const all = L.store.get('net:saved', {}); all[name] = { t: Date.now(), topo: S.net.toJSON() }; L.store.set('net:saved', all); API.toast('Topologie « ' + name + ' » enregistrée'); } }
    else if (n === 'export') L.dl('topologie-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(S.net.toJSON(), null, 1), 'application/json');
    bar();
  }
  function importFile(e) {
    const f = e.target.files[0]; if (!f) return;
    f.text().then((t) => {
      const j = JSON.parse(t);
      if (!j || !Array.isArray(j.devices) || !Array.isArray(j.links)) throw new Error('Fichier de topologie invalide');
      for (const d of j.devices) if (!TYPES[d.type]) throw new Error('Type inconnu : ' + d.type);
      S.net = new E.Net(j); S.cons = {}; S.terms = {}; S.sel = null; fit(); changed(); side(); API.toast('Topologie importée');
    }).catch((er) => API.toast('Import impossible : ' + er.message));
  }
  function openDialog() {
    const all = L.store.get('net:saved', {}); const names = Object.keys(all).sort((a, b) => all[b].t - all[a].t);
    const s = document.getElementById('nside');
    s.innerHTML = '<header>Topologies enregistrées<span class="sp"></span><button type="button" class="lb-btn" data-o="close">Fermer</button></header><div class="body">' +
      (names.length ? names.map((n) => '<div class="lb-check"><div style="flex:1"><b>' + esc(n) + '</b><div class="why">' + new Date(all[n].t).toLocaleString('fr-FR') + ' · ' + all[n].topo.devices.length + ' équipements</div></div><button type="button" class="lb-btn" data-o="load" data-k="' + esc(n) + '">Ouvrir</button><button type="button" class="lb-btn" data-o="rm" data-k="' + esc(n) + '">' + ico('x', 'sm') + '</button></div>').join('') : '<p class="muted">Aucune topologie enregistrée. Utilise « Enregistrer ».</p>') + '</div>';
    s.onclick = (e) => {
      const t = e.target.closest('[data-o]'); if (!t) return;
      const o = t.getAttribute('data-o'), k = t.getAttribute('data-k');
      if (o === 'close') side();
      else if (o === 'load') { S.net = new E.Net(JSON.parse(JSON.stringify(all[k].topo))); S.cons = {}; S.terms = {}; S.sel = null; fit(); changed(); side(); }
      else if (o === 'rm' && confirm('Supprimer « ' + k + ' » ?')) { delete all[k]; L.store.set('net:saved', all); openDialog(); }
    };
  }

  /* ---------------- palette (glisser-déposer ou toucher) ---------------- */
  function palette() {
    const p = document.getElementById('npal');
    p.innerHTML = PAL.map((t) => '<button type="button" data-t="' + t + '" title="' + esc(TYPES[t].label) + '"><svg viewBox="0 0 24 24" fill="none" style="stroke:' + COLOR[t] + '" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + ICON[t] + '</svg>' + esc(TYPES[t].label.split(' ')[0]) + '</button>').join('');
    p.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-t]'); if (!b) return;
      e.preventDefault();
      const type = b.getAttribute('data-t'); const start = { x: e.clientX, y: e.clientY };
      let ghost = null;
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 8) {
          ghost = document.createElement('div'); ghost.style.cssText = 'position:fixed;z-index:300;pointer-events:none;width:40px;height:40px;border-radius:8px;background:var(--btn2);opacity:.85;transform:translate(-50%,-50%)';
          ghost.innerHTML = '<svg viewBox="0 0 24 24" style="width:40px;height:40px;stroke:' + COLOR[type] + '" fill="none" stroke-width="1.6">' + ICON[type] + '</svg>';
          document.body.appendChild(ghost);
        }
        if (ghost) { ghost.style.left = ev.clientX + 'px'; ghost.style.top = ev.clientY + 'px'; }
      };
      const up = (ev) => {
        document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up);
        const cv = document.getElementById('ncv').getBoundingClientRect();
        if (ghost) {
          ghost.remove();
          if (ev.clientX > cv.left && ev.clientX < cv.right && ev.clientY > cv.top && ev.clientY < cv.bottom) addAt(type, toWorld(ev.clientX, ev.clientY));
        } else {
          // simple clic / toucher : placer au centre de la vue
          addAt(type, toWorld(cv.left + cv.width / 2 + (Math.random() * 80 - 40), cv.top + cv.height / 2 + (Math.random() * 60 - 30)));
        }
      };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
    });
  }
  function addAt(type, w) {
    try {
      const d = S.net.addDevice(type, { x: Math.round(w.x), y: Math.round(w.y) });
      if (type === 'cloud') d.cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false };
      S.sel = { type: 'dev', id: d.id }; changed(); side();
    } catch (e) { API.toast(e.message); }
  }

  /* ---------------- dessin SVG ---------------- */
  function cvRect() { const c = document.getElementById('ncv'); return c ? c.getBoundingClientRect() : { left: 0, top: 0, width: 800, height: 500 }; }
  function toWorld(cx, cy) { const r = cvRect(); return { x: (cx - r.left - S.view.x) / S.view.k, y: (cy - r.top - S.view.y) / S.view.k }; }
  function fit() {
    const r = cvRect(); const ds = S.net.devices;
    if (!ds.length) { S.view = { x: 0, y: 0, k: 1 }; return; }
    const xs = ds.map((d) => d.x), ys = ds.map((d) => d.y);
    const minX = Math.min(...xs) - 70, maxX = Math.max(...xs) + 70, minY = Math.min(...ys) - 60, maxY = Math.max(...ys) + 70;
    const pal = 74;                                  // largeur de la palette à gauche
    const k = Math.max(0.3, Math.min(1.4, Math.min((r.width - pal - 10) / (maxX - minX), (r.height - 20) / (maxY - minY))));
    S.view = { k, x: pal + (r.width - pal - (maxX + minX) * k) / 2, y: (r.height - (maxY + minY) * k) / 2 };
  }
  function devPos(id) { const d = S.net.dev(id); return d ? { x: d.x, y: d.y } : { x: 0, y: 0 }; }
  function draw() {
    const svg = document.getElementById('nsvg'); if (!svg || !S) return;
    const net = S.net, v = S.view;
    let h = '<defs><pattern id="ngrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" style="stroke:color-mix(in srgb,var(--tx) 7%,transparent)"/></pattern></defs>';
    h += '<rect width="100%" height="100%" fill="url(#ngrid)" data-bg="1"/>';
    h += '<g transform="translate(' + v.x + ',' + v.y + ') scale(' + v.k + ')">';
    // liaisons
    for (const l of net.links) {
      const a = devPos(l.a.dev), b = devPos(l.b.dev);
      const sel = S.sel && S.sel.type === 'link' && S.sel.id === l.id;
      h += '<line class="lb-link' + (l.kind === 'wifi' ? ' wifi' : '') + (sel ? ' sel' : '') + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
      h += '<line class="lb-link hit" data-l="' + l.id + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
      if (net.hasProbe(l.id)) {
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        h += '<g class="lb-probe" data-l="' + l.id + '" transform="translate(' + mx + ',' + my + ')"><title>Sonde de capture</title><circle r="11"/><circle r="4.5" cx="-1.5" cy="-1.5" class="lens"/><path d="M2 2l4 4"/></g>';
      }
      for (const [end, p, q] of [[l.a, a, b], [l.b, b, a]]) {
        const d = net.dev(end.dev); const st = net.portState(d, end.port);
        const len = Math.hypot(q.x - p.x, q.y - p.y) || 1; const ux = (q.x - p.x) / len, uy = (q.y - p.y) / len;
        const px = p.x + ux * 42, py = p.y + uy * 36;
        h += '<circle class="lb-pdot ' + (st.up ? 'up' : (st.admin ? 'down' : 'down')) + '" cx="' + px + '" cy="' + py + '" r="4.5"><title>' + esc(d.name + ' ' + end.port + ' : ' + (st.up ? 'actif' : st.reason)) + '</title></circle>';
        if (S.showPorts && l.kind !== 'wifi') h += '<text class="lb-plabel" x="' + (p.x + ux * 62) + '" y="' + (p.y + uy * 56 + 4) + '" text-anchor="middle">' + esc(E.shortIf(end.port)) + '</text>';
      }
    }
    // équipements
    for (const d of net.devices) {
      const sel = S.sel && S.sel.type === 'dev' && S.sel.id === d.id, start = S.linkA && S.linkA.dev === d.id;
      const sub = deviceSub(d);
      h += '<g class="lb-dev' + (sel || start ? ' sel' : '') + '" data-d="' + d.id + '" transform="translate(' + d.x + ',' + d.y + ')">' +
        '<rect class="bg" x="-30" y="-26" width="60" height="52" rx="12"/>' +
        '<g transform="translate(-15,-17) scale(1.25)" fill="none" style="stroke:' + COLOR[d.type] + '" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + ICON[d.type] + '</g>' +
        '<text y="42" text-anchor="middle">' + esc(d.name) + '</text>' + (sub ? '<text y="57" text-anchor="middle" style="font:500 10.5px var(--mono);fill:var(--mut)">' + esc(sub) + '</text>' : '') + '</g>';
    }
    // paquets du mode simulation
    h += simLayer();
    h += '</g>';
    if (!net.devices.length) h += '<text x="50%" y="55%" text-anchor="middle" style="fill:var(--mut);font:14px var(--sans)">Glisse un équipement depuis la palette, ou touche-le pour l’ajouter.</text>';
    svg.innerHTML = h;
  }
  function deviceSub(d) {
    const k = TYPES[d.type].kind;
    if (k === 'host') { const a = S.net.hostAddr(d); if (a) return A.n2ip(a.ip) + '/' + a.len; const g = A.ip6cidr(d.cfg.ip6 || ''); return g ? A.ip6fmt(g.ip) + '/' + g.len : (d.cfg.dhcp ? 'DHCP' : ''); }
    return '';
  }

  /* ---------------- interactions sur le canevas ---------------- */
  function bindCanvas() {
    const cv = document.getElementById('ncv'), svg = document.getElementById('nsvg');
    const ptrs = new Map(); let drag = null, pinch = null;
    cv.querySelector('.lb-zoom').onclick = (e) => {
      const z = e.target.getAttribute('data-z'); if (!z) return;
      if (z === 'fit') { S.userView = false; fit(); } else zoomAt(z === 'in' ? 1.25 : 0.8, cvRect().width / 2, cvRect().height / 2);
      draw();
    };
    svg.addEventListener('wheel', (e) => { e.preventDefault(); S.userView = true; const r = cvRect(); zoomAt(e.deltaY < 0 ? 1.12 : 0.89, e.clientX - r.left, e.clientY - r.top); draw(); }, { passive: false });
    svg.addEventListener('pointerdown', (e) => {
      svg.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), k: S.view.k }; drag = null; return; }
      const g = e.target.closest('[data-d]'), ln = e.target.closest('[data-l]');
      if (g) {
        const id = g.getAttribute('data-d');
        if (S.mode === 'link') { linkClick(id, e); return; }
        const d = S.net.dev(id); const w = toWorld(e.clientX, e.clientY);
        drag = { kind: 'dev', id, dx: w.x - d.x, dy: w.y - d.y, moved: false, sx: e.clientX, sy: e.clientY };
      } else if (ln && S.mode === 'probe') {
        const id = ln.getAttribute('data-l'), on = !S.net.hasProbe(id);
        S.net.setProbe(id, on); save(); draw(); bar();
        API.toast(on ? 'Sonde posée : les trames de ce câble seront capturées' : 'Sonde retirée');
        if (on && !S.capOpen) { S.capOpen = true; capDock(); }
      } else if (ln) {
        S.sel = { type: 'link', id: ln.getAttribute('data-l') }; draw(); side();
      } else {
        drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y, moved: false };
      }
    });
    svg.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); const r = cvRect();
        const k = Math.max(0.3, Math.min(2.5, pinch.k * d / pinch.d)); S.userView = true;
        zoomAt(k / S.view.k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); draw(); return;
      }
      if (!drag) return;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 4) drag.moved = true;
      if (drag.kind === 'dev' && drag.moved) {
        const w = toWorld(e.clientX, e.clientY); const d = S.net.dev(drag.id);
        d.x = Math.round(w.x - drag.dx); d.y = Math.round(w.y - drag.dy); draw();
      } else if (drag.kind === 'pan' && drag.moved) {
        S.userView = true;
        S.view.x = drag.vx + e.clientX - drag.sx; S.view.y = drag.vy + e.clientY - drag.sy; draw();
      }
    });
    const end = (e) => {
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null;
      if (!drag) return;
      if (drag.kind === 'dev') {
        if (drag.moved) save();
        else { const same = S.sel && S.sel.id === drag.id; S.sel = { type: 'dev', id: drag.id }; draw(); if (!same) side(); }
      } else if (drag.kind === 'pan' && !drag.moved) { S.sel = null; draw(); side(); }
      drag = null;
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('dblclick', (e) => { const g = e.target.closest('[data-d]'); if (g) { S.sel = { type: 'dev', id: g.getAttribute('data-d') }; side(); const d = S.net.dev(S.sel.id); S.tab[d.id] = TYPES[d.type].cli ? 'cli' : TYPES[d.type].kind === 'host' ? 'desk' : S.tab[d.id]; side(); } });
  }
  function zoomAt(f, cx, cy) {
    const k = Math.max(0.3, Math.min(2.5, S.view.k * f)); f = k / S.view.k;
    S.view.x = cx - (cx - S.view.x) * f; S.view.y = cy - (cy - S.view.y) * f; S.view.k = k;
  }
  function onKey(e) {
    if (!S) return;
    const tag = document.activeElement && document.activeElement.tagName;
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable)) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); delSel(); }
    else if (e.key === 'Escape') { S.mode = 'select'; S.linkA = null; tip(''); closePop(); bar(); draw(); }
    else if (e.key === 'c' || e.key === 'C') action('mode-link');
  }
  function tip(t) { const el = document.getElementById('ntip'); if (!el) return; el.hidden = !t; el.textContent = t || ''; }
  function delSel() {
    if (!S.sel) return API.toast('Sélectionne un équipement ou un câble');
    if (S.sel.type === 'dev') { const d = S.net.dev(S.sel.id); if (!confirm('Supprimer ' + d.name + ' et ses câbles ?')) return; S.net.removeDevice(d.id); delete S.cons[d.id]; delete S.terms[d.id]; }
    else S.net.disconnect(S.sel.id);
    S.sel = null; changed(); side();
  }

  /* ---------------- câblage ---------------- */
  function closePop() { const p = document.getElementById('nportpop'); if (p) p.remove(); }
  function linkClick(id, e) {
    const d = S.net.dev(id);
    const wireless = d.type === 'laptop' || (S.linkA && S.net.dev(S.linkA.dev).type === 'laptop' && d.type === 'ap');
    if (S.linkA && S.linkA.dev === id) return;
    // portable ↔ point d'accès : liaison Wi-Fi automatique
    if (d.type === 'laptop' || (S.linkA && S.net.dev(S.linkA.dev).type === 'laptop')) {
      if (!S.linkA) { if (S.net.linkAt(id, 'Wireless0')) return API.toast(d.name + ' est déjà associé à un point d’accès'); S.linkA = { dev: id, port: 'Wireless0' }; tip('Clique maintenant sur le point d’accès Wi-Fi'); draw(); return; }
      if (d.type !== 'ap') return API.toast('Un portable Wi-Fi se relie à un point d’accès');
      try { S.net.connect(S.linkA.dev, 'Wireless0', id, 'Radio'); } catch (er) { API.toast(er.message); }
      S.linkA = null; tip('Câbler : clique sur le premier équipement'); changed(); return;
    }
    const free = S.net.freePorts(d, false);
    if (!free.length) return API.toast(d.name + ' n’a plus de port libre');
    const pop = (ports, cb) => {
      closePop();
      const r = cvRect(); const div = document.createElement('div'); div.id = 'nportpop';
      div.style.cssText = 'position:absolute;z-index:5;background:var(--s1);border:1px solid var(--l2);border-radius:var(--r);padding:8px;max-width:330px;max-height:240px;overflow:auto;box-shadow:0 8px 24px var(--shade)';
      div.style.left = Math.min(r.width - 340, Math.max(6, e.clientX - r.left + 10)) + 'px';
      div.style.top = Math.min(r.height - 200, Math.max(6, e.clientY - r.top - 10)) + 'px';
      div.innerHTML = '<div style="font:700 12px var(--sans);color:var(--mut);margin-bottom:4px">Port de ' + esc(d.name) + '</div><div class="lb-ports">' +
        S.net.ports(d).filter((p) => !/^(Radio|Wireless)/.test(p)).map((p) => '<button type="button" data-p="' + p + '"' + (free.indexOf(p) < 0 ? ' class="used"' : '') + '>' + esc(E.shortIf(p)) + '</button>').join('') + '</div>';
      div.onclick = (ev) => { const b = ev.target.closest('[data-p]'); if (b) { closePop(); cb(b.getAttribute('data-p')); } };
      document.getElementById('ncv').appendChild(div);
    };
    // un seul port libre (PC, serveur) : pas besoin de demander
    const choose = (cb) => { const all = S.net.ports(d).filter((p) => !/^(Radio|Wireless)/.test(p)); if (all.length === 1) cb(all[0]); else pop(free, cb); };
    if (!S.linkA) { choose((p) => { S.linkA = { dev: id, port: p }; tip('Câble depuis ' + d.name + ' ' + E.shortIf(p) + ' : clique sur le second équipement'); draw(); }); return; }
    choose((p) => {
      try { S.net.connect(S.linkA.dev, S.linkA.port, id, p); API.toast('Câble ' + S.net.dev(S.linkA.dev).name + ' ' + E.shortIf(S.linkA.port) + ' ↔ ' + d.name + ' ' + E.shortIf(p)); }
      catch (er) { API.toast(er.message); }
      S.linkA = null; tip('Câbler : clique sur le premier équipement (Échap pour terminer)'); changed();
    });
    void wireless;
  }

  /* ============================== panneau latéral ============================== */
  function side() {
    const s = document.getElementById('nside'); if (!s || !S) return;
    s.onclick = null;
    if (S.simOn && (!S.sel || S.sel.type !== 'dev')) return simPanel(s);
    if (!S.sel) return helpPanel(s);
    if (S.sel.type === 'link') return linkPanel(s);
    const d = S.net.dev(S.sel.id); if (!d) { S.sel = null; return helpPanel(s); }
    const k = TYPES[d.type].kind;
    const tabs = [];
    if (TYPES[d.type].cli) tabs.push(['cli', 'CLI']);
    if (k === 'host') tabs.push(['desk', 'Invite de commandes'], ['ip', 'Configuration IP']);
    if (d.type === 'server' && d.cfg.linux && window.LinuxBridge && window.TermCore && window.TermCore.mount) tabs.unshift(['lnx', 'Terminal Linux']);
    if (d.type === 'server') tabs.push(['srv', 'Services']);
    if (d.type === 'laptop') tabs.push(['wifi', 'Wi-Fi']);
    if (d.type === 'firewall') tabs.push(['fw', 'Pare-feu']);
    if (d.type === 'ap') tabs.push(['ap', 'Wi-Fi']);
    if (d.type === 'cloud') tabs.push(['cloud', 'Configuration']);
    tabs.push(['ports', 'Ports']);
    if (S.simOn) tabs.push(['sim', 'Simulation']);
    let tab = S.tab[d.id] || tabs[0][0]; if (!tabs.some((t) => t[0] === tab)) tab = tabs[0][0];
    s.innerHTML = '<header>' + esc(TYPES[d.type].label) + ' · ' + esc(d.name) + '<span class="sp"></span></header><div class="lb-tabs">' + tabs.map((t) => '<button type="button" data-tab="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div><div class="body" id="nsb" style="padding:0;display:flex;flex-direction:column"></div>';
    s.querySelector('.lb-tabs').onclick = (e) => { const t = e.target.closest('[data-tab]'); if (t) { S.tab[d.id] = t.getAttribute('data-tab'); side(); } };
    const body = document.getElementById('nsb');
    ({ lnx: lnxTab, cli: cliTab, desk: deskTab, ip: ipTab, srv: srvTab, wifi: wifiTab, fw: fwTab, ap: apTab, cloud: cloudTab, ports: portsTab, sim: (b) => simPanel(b, true) })[tab](body, d);
  }
  function helpPanel(s) {
    s.innerHTML = '<header>Mode d’emploi</header><div class="body" style="font-size:13.5px;line-height:1.6">' +
      '<p><b>Ajouter</b> : glisse un équipement de la palette (ou touche-le).<br><b>Câbler</b> : bouton « Câbler » (touche C), clique deux équipements et choisis les ports.<br><b>Configurer</b> : clique un équipement → CLI (switch, routeur, pare-feu) ou Invite de commandes / Configuration IP (PC, serveur).<br><b>Déplacer</b> : glisse un équipement ; glisse le fond pour te déplacer ; molette ou pincement pour zoomer.<br><b>Supprimer</b> : sélection puis Suppr.</p>' +
      '<p><b>Mode simulation</b> : après un ping, un tracert ou un DHCP, regarde les trames voyager étape par étape (MAC, IP, VLAN, TTL) et la raison exacte d’une perte.</p>' +
      '<p class="muted">Simulation pédagogique : un sous-ensemble des commandes Cisco IOS, pas un vrai IOS. Les points sur les câbles : vert = port actif, rouge = inactif (survole pour la raison).</p></div>';
  }
  function linkPanel(s) {
    const l = S.net.links.find((x) => x.id === S.sel.id); if (!l) { S.sel = null; return side(); }
    const a = S.net.dev(l.a.dev), b = S.net.dev(l.b.dev); const sa = S.net.portState(a, l.a.port), sb = S.net.portState(b, l.b.port);
    const pr = S.net.hasProbe(l.id);
    s.innerHTML = '<header>Câble ' + (l.kind === 'wifi' ? 'Wi-Fi' : 'Ethernet') + '</header><div class="body"><div class="lb-kv"><span>Extrémité A</span><b>' + esc(a.name + ' ' + l.a.port) + '</b><span>État</span><b class="' + (sa.up ? 'lb-status ok' : 'lb-status ko') + '">' + esc(sa.up ? 'actif' : sa.reason) + '</b><span>Extrémité B</span><b>' + esc(b.name + ' ' + l.b.port) + '</b><span>État</span><b class="' + (sb.up ? 'lb-status ok' : 'lb-status ko') + '">' + esc(sb.up ? 'actif' : sb.reason) + '</b></div><p style="margin-top:14px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lb-btn' + (pr ? ' on' : '') + '" id="nprobe">' + ico('search', 'sm') + (pr ? 'Retirer la sonde' : 'Poser une sonde (capture)') + '</button><button type="button" class="lb-btn warn" id="ndl">' + ico('x', 'sm') + 'Supprimer ce câble</button></p></div>';
    document.getElementById('ndl').onclick = delSel;
    document.getElementById('nprobe').onclick = () => { S.net.setProbe(l.id, !pr); save(); draw(); bar(); if (!pr && !S.capOpen) { S.capOpen = true; capDock(); } side(); };
  }

  /* ---------------- CLI Cisco ---------------- */
  function consoleFor(d) {
    if (!S.cons[d.id]) {
      const onChange = () => { changed(); afterCmd(S.cons[d.id]); };
      S.cons[d.id] = TYPES[d.type].cli ? new CLI.Console(S.net, d.id, onChange) : new PC.PcConsole(S.net, d.id, onChange);
    }
    return S.cons[d.id];
  }
  function termHost(d, kind, adapterFactory, welcome) {
    const k = d.id + ':' + kind;
    if (!S.hosts[k]) {
      const host = document.createElement('div'); host.style.cssText = 'flex:1;min-height:0;display:flex;flex-direction:column';
      S.hosts[k] = host;
      S.terms[k] = L.term(host, adapterFactory(), { welcome });
    }
    return S.hosts[k];
  }
  function cliTab(body, d) {
    const c = consoleFor(d);
    body.appendChild(termHost(d, 'cli', () => ({
      prompt: () => c.awaiting ? '' : c.prompt(),
      exec: (l) => c.exec(l), help: (l) => c.help(l), complete: (l) => c.complete(l),
      password: () => !!c.awaiting, qmark: true, ctrlZ: 'end',
    }), d.cfg.hostname + ' con0 is now available — Simulation IOS du labo (« ? » pour l’aide, Tab pour compléter, ↑↓ historique)\n' + c.banner()));
    const t = S.terms[d.id + ':cli']; t.refresh(); setTimeout(() => t.focus(), 30);
  }
  function deskTab(body, d) {
    const c = consoleFor(d);
    body.appendChild(termHost(d, 'desk', () => ({
      prompt: () => c.prompt(), exec: (l) => c.exec(l),
      help: (l) => c.remote ? c.remote.help(l) : c.help(), complete: (l) => c.complete(l),
      password: () => !!c.awaiting || !!(c.remote && c.remote.awaiting), get qmark() { return !!c.remote; }, ctrlZ: null,
    }), 'Microsoft Windows [simulation du labo]\nTapez « help » pour la liste des commandes.\n'));
    const t = S.terms[d.id + ':desk']; t.refresh(); setTimeout(() => t.focus(), 30);
  }
  // après une commande : si elle a produit une simulation, la proposer
  function afterCmd(c) {
    if (!c) return;
    const sim = c.lastSim || (c.remote && c.remote.lastSim);
    if (sim && sim !== S.lastShown) {
      S.lastShown = sim; S.sim = { events: sim.ev, i: -1, timer: null, label: sim.label, drops: sim.drops };
      if (S.simOn) { startAnim(); const sp = document.getElementById('nsimp'); if (sp) renderSimList(sp); }
    }
    if (S.lab && S.checked && sig() !== S.checkSig) { S.checked = null; labPanel(); }
    if (S.net.topo.probes.length) { bar(); if (S.wire) S.wire.refresh(); }
  }

  /* ---------------- capture (sondes posées sur les câbles) ---------------- */
  function capDock() {
    const g = document.querySelector('.lb-net'); if (!g) return;
    let dock = document.getElementById('ndock');
    if (!S.capOpen) { if (dock) dock.remove(); g.classList.remove('capopen'); S.wire = null; bar(); return; }
    if (!dock) {
      dock = document.createElement('section'); dock.className = 'lb-panel wr-dock'; dock.id = 'ndock';
      dock.innerHTML = '<header>Capture' + '<span class="sp"></span><span id="ndockn" style="text-transform:none;letter-spacing:0;font-weight:500"></span><button type="button" class="lb-btn" id="ndockx">Fermer</button></header><div class="body" style="padding:0" id="nwire"></div>';
      g.appendChild(dock); g.classList.add('capopen');
      document.getElementById('ndockx').onclick = () => { S.capOpen = false; capDock(); };
      const names = (r) => { const a = S.net.dev(r.from), b = S.net.dev(r.to); return (a ? a.name : '?') + ' → ' + (b ? b.name : '?'); };
      S.wire = window.NetWire.mount(document.getElementById('nwire'), () => window.NetPcap.analyze(S.net.captured()), { names, onClear: () => { S.net.clearCapture(); bar(); }, file: 'capture-' + (S.lab ? S.lab.id : 'simulateur'), empty: 'Aucune trame : pose une sonde sur un câble, puis lance un ping, un curl, un mbpoll ou un DHCP depuis un PC.' });
    } else if (S.wire) S.wire.refresh();
    bar();
  }
  function probeCount() { const n = document.getElementById('ndockn'); if (n && S) n.textContent = S.net.topo.probes.length ? S.net.topo.probes.length + ' sonde(s) posée(s)' : 'Aucune sonde : outil « Sonde », puis clique sur un câble'; }

  /* ---------------- formulaires des hôtes ---------------- */
  function ipTab(body, d) {
    const c = d.cfg;
    body.innerHTML = '<div style="padding:12px"><div class="lb-form">' +
      '<label>Nom</label><input class="lb-in" id="fname" value="' + esc(d.name) + '">' +
      '<label>Mode</label><div><label><input type="radio" name="fm" value="static"' + (c.dhcp ? '' : ' checked') + '> Statique</label> &nbsp; <label><input type="radio" name="fm" value="dhcp"' + (c.dhcp ? ' checked' : '') + '> DHCP</label></div>' +
      '<label>Adresse IPv4</label><input class="lb-in mono" id="fip" value="' + esc(c.ip) + '" placeholder="192.168.1.10 ou 192.168.1.10/24"' + (c.dhcp ? ' disabled' : '') + '>' +
      '<label>Masque</label><input class="lb-in mono" id="fmask" value="' + esc(c.mask) + '" placeholder="255.255.255.0"' + (c.dhcp ? ' disabled' : '') + '>' +
      '<label>Passerelle</label><input class="lb-in mono" id="fgw" value="' + esc(c.gw) + '"' + (c.dhcp ? ' disabled' : '') + '>' +
      '<label>DNS</label><input class="lb-in mono" id="fdns" value="' + esc(c.dns) + '"' + (c.dhcp ? ' disabled' : '') + '>' +
      '<label>Adresse IPv6</label><input class="lb-in mono" id="fip6" value="' + esc(c.ip6 || '') + '" placeholder="2001:db8:1::10/64 (facultatif)">' +
      '<label>Passerelle IPv6</label><input class="lb-in mono" id="fgw6" value="' + esc(c.gw6 || '') + '" placeholder="fe80::1">' +
      '</div><p class="lb-note" id="fmsg">' + (c.dhcp ? (c.lease ? 'Bail DHCP : ' + esc(c.lease.ip + ' / ' + c.lease.mask + ' — passerelle ' + (c.lease.gw || '—')) : 'Pas encore de bail : clique « Demander une adresse ».') : 'MAC : ' + E.macDash(S.net.macOfPort(d, TYPES[d.type].ports[0]))) + '</p>' +
      '<p><button type="button" class="lb-btn pri" id="fapply">' + ico('check', 'sm') + 'Appliquer</button> ' + (c.dhcp ? '<button type="button" class="lb-btn" id="frenew">' + ico('sync', 'sm') + 'Demander une adresse (DHCP)</button>' : '') + '</p></div>';
    body.querySelectorAll('input[name=fm]').forEach((r) => r.onchange = () => { d.cfg.dhcp = r.value === 'dhcp' && r.checked; if (!d.cfg.dhcp) d.cfg.lease = null; S.net.invalidate(); changed(); side(); });
    body.querySelector('#fapply').onclick = () => {
      const nm = body.querySelector('#fname').value.trim();
      if (nm && nm !== d.name) { if (S.net.devices.some((x) => x !== d && x.name.toLowerCase() === nm.toLowerCase())) return API.toast('Nom déjà utilisé'); d.name = nm; d.cfg.hostname = nm; }
      const ip6 = body.querySelector('#fip6').value.trim(), gw6 = body.querySelector('#fgw6').value.trim();
      if (ip6 && !A.ip6cidr(ip6)) { document.getElementById('fmsg').innerHTML = '<span class="lb-status ko">Adresse IPv6 invalide : écris-la avec son préfixe, ex. 2001:db8:1::10/64</span>'; return; }
      if (gw6 && !A.ip6parse(gw6)) { document.getElementById('fmsg').innerHTML = '<span class="lb-status ko">Passerelle IPv6 invalide</span>'; return; }
      d.cfg.ip6 = ip6; d.cfg.gw6 = gw6;
      if (!d.cfg.dhcp) {
        let ip = body.querySelector('#fip').value.trim(), mask = body.querySelector('#fmask').value.trim();
        const m = ip.match(/^(.+)\/(\d+)$/); if (m) { ip = m[1]; mask = A.n2ip(A.len2mask(+m[2])); }
        const gw = body.querySelector('#fgw').value.trim(), dns = body.querySelector('#fdns').value.trim();
        const errs = [];
        if (ip && A.ip2n(ip) === null) errs.push('adresse IP invalide');
        if (mask && A.maskStr2len(mask) < 0) errs.push('masque invalide (non contigu ?)');
        if (gw && A.ip2n(gw) === null) errs.push('passerelle invalide');
        if (dns && A.ip2n(dns) === null) errs.push('DNS invalide');
        if (ip && mask && !errs.length) { const n = A.ip2n(ip), len = A.maskStr2len(mask); if (len < 31 && (n === A.net(n, len) || n === A.bcast(n, len))) errs.push(ip + ' est l’adresse de réseau ou de diffusion'); if (gw && !A.same(n, A.ip2n(gw), len)) errs.push('attention : la passerelle n’est pas dans le réseau de la machine'); }
        if (errs.length && !/^attention/.test(errs[0])) { document.getElementById('fmsg').innerHTML = '<span class="lb-status ko">' + esc(errs.join(' · ')) + '</span>'; return; }
        Object.assign(d.cfg, { ip, mask, gw, dns });
        if (errs.length) API.toast(errs[0]);
      }
      S.net.invalidate(); changed(); side(); API.toast('Configuration appliquée');
    };
    const rn = body.querySelector('#frenew');
    if (rn) rn.onclick = () => { const r = S.net.dhcp(d.name); afterCmd({ lastSim: r.sim }); changed(); side(); API.toast(r.ok ? 'Adresse obtenue : ' + r.lease.ip : 'Échec DHCP : ' + r.reason); };
  }
  // serveur Debian complet (lab/linux) : terminal avec nano, sudo, systemctl, isc-dhcp-server, bind9, apache2…
  function lnxTab(body, d) {
    const LB = window.LinuxBridge;
    body.style.padding = '0'; body.style.display = 'flex'; body.style.flexDirection = 'column'; body.style.minHeight = '320px';
    const t = () => LB.sys(S.net, d);
    S.lnxHist = S.lnxHist || {};
    window.TermCore.mount(body, t, {
      welcome: 'Serveur Debian SIMULÉ « ' + d.name + ' » (' + (d.cfg.ip || 'sans adresse IP') + '). L’adresse IP se règle dans l’onglet Configuration IP.\nhelp : commandes · nano FICHIER : éditer · sudo apt install isc-dhcp-server bind9 … · les PC du schéma utilisent ses services.\n',
      history: S.lnxHist[d.id] || [], onHistory: (h) => { S.lnxHist[d.id] = h; },
      onExec: () => { LB.persist(d, t()); S.net.invalidate(); changed(); },
    });
  }
  function srvTab(body, d) {
    if (d.cfg.linux && window.LinuxBridge) {
      const sv = window.LinuxBridge.adapter.services(S.net, d);
      body.innerHTML = '<div style="padding:12px;overflow:auto"><h4 style="margin:0 0 6px">Serveur Debian (Linux)</h4><p class="lb-note" style="margin-top:0">Les services sont pilotés depuis l’onglet <b>Terminal Linux</b> (systemctl, fichiers de configuration, pare-feu). État actuel :</p><ul style="font-size:13.5px;margin:6px 0">' +
        [['dhcp', 'DHCP (isc-dhcp-server)'], ['dns', 'DNS (bind9)'], ['http', 'Web HTTP (apache2 / nginx)'], ['https', 'Web HTTPS'], ['ssh', 'SSH']].map(([k, l]) => '<li>' + (sv[k] ? '✅ ' : '⬜ ') + l + '</li>').join('') + '</ul>' +
        '<p><button type="button" class="lb-btn warn" id="lnxoff">Revenir au serveur simplifié</button></p></div>';
      body.querySelector('#lnxoff').onclick = () => { if (!confirm('Supprimer le système Debian de ce serveur ? Sa configuration Linux sera perdue.')) return; delete d.cfg.linux; delete d.cfg.os; S.tab[d.id] = 'srv'; S.net.invalidate(); changed(); side(); };
      return;
    }
    const c = d.cfg; const SV = [['http', 'Web HTTP (80)'], ['https', 'Web HTTPS (443)'], ['dns', 'DNS (53)'], ['dhcp', 'DHCP (67)'], ['ssh', 'SSH (22)'], ['ftp', 'FTP (21)'], ['smtp', 'SMTP (25)'], ['mqtt', 'MQTT (1883)'], ['mqtts', 'MQTT TLS (8883)'], ['mysql', 'MariaDB (3306)'], ['modbus', 'Modbus TCP (502)']];
    let h = '<div style="padding:12px;overflow:auto"><h4 style="margin:0 0 6px">Services actifs</h4><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:13.5px">' +
      SV.map(([k, l]) => '<label><input type="checkbox" data-sv="' + k + '"' + (c.services[k] ? ' checked' : '') + '> ' + l + '</label>').join('') + '</div>';
    h += '<h4 style="margin:14px 0 6px">Enregistrements DNS</h4><table class="lb-fw" style="width:100%"><tr><th>Nom</th><th>Adresse</th><th></th></tr>' + (c.dnsRecords || []).map((r, i) => '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.ip) + '</td><td><button type="button" class="lb-btn" data-dnsrm="' + i + '">×</button></td></tr>').join('') +
      '<tr><td><input id="dnn" placeholder="www.lab.local"></td><td><input id="dni" placeholder="192.168.1.10"></td><td><button type="button" class="lb-btn" id="dnadd">+</button></td></tr></table>';
    h += '<h4 style="margin:14px 0 6px">Pools DHCP <small class="muted">(service DHCP)</small></h4><table class="lb-fw" style="width:100%"><tr><th>Nom</th><th>Passerelle</th><th>DNS</th><th>Début</th><th>Masque</th><th>Max</th><th></th></tr>' +
      (c.dhcpPools || []).map((p, i) => '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.gw) + '</td><td>' + esc(p.dns) + '</td><td>' + esc(p.start) + '</td><td>' + esc(p.mask) + '</td><td>' + esc(p.max) + '</td><td><button type="button" class="lb-btn" data-plrm="' + i + '">×</button></td></tr>').join('') +
      '<tr>' + ['pn', 'pg', 'pd', 'ps', 'pm', 'px'].map((k, i) => '<td><input id="' + k + '" placeholder="' + ['LAN', '192.168.1.1', '192.168.1.5', '192.168.1.100', '255.255.255.0', '50'][i] + '"></td>').join('') + '<td><button type="button" class="lb-btn" id="pladd">+</button></td></tr></table></div>';
    if (window.LinuxBridge && window.TermCore && window.TermCore.mount) h = '<div style="padding:12px 12px 0"><p class="lb-note" style="margin:0">Serveur simplifié (cases à cocher). Pour un vrai serveur Debian (dhcpd.conf, zones bind9, Apache, pare-feu…) : <button type="button" class="lb-btn pri" id="lnxon">Installer Debian sur ce serveur</button></p></div>' + h;
    body.innerHTML = h;
    const on = body.querySelector('#lnxon'); if (on) on.onclick = () => { window.LinuxBridge.create(d); S.tab[d.id] = 'lnx'; S.net.invalidate(); changed(); side(); API.toast('Debian installé : onglet Terminal Linux'); };
    body.onchange = (e) => { const k = e.target.getAttribute('data-sv'); if (k) { c.services[k] = e.target.checked; S.net.invalidate(); changed(); } };
    body.onclick = (e) => {
      const t = e.target;
      if (t.id === 'dnadd') { const n = body.querySelector('#dnn').value.trim(), ip = body.querySelector('#dni').value.trim(); if (!n || A.ip2n(ip) === null) return API.toast('Nom et adresse IP valides requis'); c.dnsRecords.push({ name: n, ip }); changed(); side(); }
      else if (t.getAttribute('data-dnsrm') != null) { c.dnsRecords.splice(+t.getAttribute('data-dnsrm'), 1); changed(); side(); }
      else if (t.id === 'pladd') {
        const v = (k) => body.querySelector('#' + k).value.trim();
        const p = { name: v('pn') || 'POOL', gw: v('pg'), dns: v('pd'), start: v('ps'), mask: v('pm') || '255.255.255.0', max: +v('px') || 50 };
        if (A.ip2n(p.start) === null || A.maskStr2len(p.mask) < 0) return API.toast('Adresse de début et masque valides requis');
        c.dhcpPools.push(p); changed(); side();
      } else if (t.getAttribute('data-plrm') != null) { c.dhcpPools.splice(+t.getAttribute('data-plrm'), 1); changed(); side(); }
    };
  }
  function wifiTab(body, d) {
    const w = d.cfg.wifi || (d.cfg.wifi = { ssid: '', key: '' });
    body.innerHTML = '<div style="padding:12px"><div class="lb-form"><label>SSID</label><input class="lb-in" id="wss" value="' + esc(w.ssid) + '"><label>Clé WPA2</label><input class="lb-in" id="wkey" type="password" value="' + esc(w.key) + '"></div><p><button type="button" class="lb-btn pri" id="wok">Se connecter</button></p><p class="lb-note">Câble le portable au point d’accès avec l’outil « Câbler » : la liaison n’est active que si le SSID et la clé correspondent.</p></div>';
    body.querySelector('#wok').onclick = () => { w.ssid = body.querySelector('#wss').value; w.key = body.querySelector('#wkey').value; S.net.invalidate(); changed(); side(); API.toast('Paramètres Wi-Fi enregistrés'); };
  }
  function apTab(body, d) {
    // plusieurs SSID, chacun éventuellement associé à un VLAN (le port filaire devient alors un trunk 802.1Q)
    const list = S.net.apSsids(d).map((x) => Object.assign({}, x));
    const row = (x, i) => '<tr><td><input data-s="' + i + '" data-k="ssid" value="' + esc(x.ssid) + '" aria-label="SSID"></td><td><input data-s="' + i + '" data-k="key" value="' + esc(x.key || '') + '" placeholder="ouvert" aria-label="Clé WPA2"></td><td><input data-s="' + i + '" data-k="vlan" value="' + esc(x.vlan || '') + '" placeholder="—" style="width:60px" aria-label="VLAN"></td><td><button type="button" class="lb-btn" data-rm="' + i + '" aria-label="Supprimer ce SSID">×</button></td></tr>';
    body.innerHTML = '<div style="padding:12px;overflow:auto"><div class="lb-form"><label>Nom</label><input class="lb-in" id="anm" value="' + esc(d.name) + '"><label>VLAN natif</label><input class="lb-in" id="anat" value="' + esc(d.cfg.native || 1) + '" style="max-width:90px"></div>' +
      '<h4 style="margin:14px 0 6px">SSID diffusés</h4><table class="lb-fw" style="width:100%"><tr><th>SSID</th><th>Clé WPA2</th><th>VLAN</th><th></th></tr>' + list.map(row).join('') + '</table>' +
      '<p style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lb-btn" id="aadd">Ajouter un SSID</button><button type="button" class="lb-btn pri" id="aok">Appliquer</button></p>' +
      '<p class="lb-note">Sans VLAN, l’AP fait simplement le pont entre le Wi-Fi et son port filaire. Dès qu’un SSID a un <b>VLAN</b>, l’AP étiquette les trames en 802.1Q : le port du switch en face doit être en <b>trunk</b>. Un SSID sans VLAN utilise alors le VLAN natif.</p></div>';
    const read = () => { body.querySelectorAll('[data-s]').forEach((el) => { const x = list[+el.getAttribute('data-s')]; const k = el.getAttribute('data-k'); x[k] = k === 'vlan' ? (el.value.trim() ? +el.value.trim() : null) : el.value; }); };
    body.onclick = (e) => {
      const t = e.target;
      if (t.id === 'aadd') { read(); list.push({ ssid: 'SSID' + (list.length + 1), key: '', vlan: null }); d.cfg.ssids = list; changed(); side(); }
      else if (t.getAttribute('data-rm') != null) { read(); if (list.length < 2) return API.toast('Il faut au moins un SSID'); list.splice(+t.getAttribute('data-rm'), 1); d.cfg.ssids = list; S.net.invalidate(); changed(); side(); }
      else if (t.id === 'aok') {
        read();
        const bad = list.find((x) => !x.ssid.trim() || (x.vlan != null && !(x.vlan >= 1 && x.vlan <= 4094)) || (x.key && x.key.length < 8));
        if (bad) return API.toast(!bad.ssid.trim() ? 'SSID vide' : bad.key && bad.key.length < 8 ? 'Une clé WPA2 fait au moins 8 caractères' : 'VLAN invalide (1 à 4094)');
        if (new Set(list.map((x) => x.ssid)).size !== list.length) return API.toast('Deux SSID portent le même nom');
        d.cfg.ssids = list; d.cfg.ssid = list[0].ssid; d.cfg.key = list[0].key;
        const nat = +body.querySelector('#anat').value; d.cfg.native = nat >= 1 && nat <= 4094 ? nat : 1;
        const n = body.querySelector('#anm').value.trim(); if (n) d.name = d.cfg.hostname = n;
        S.net.invalidate(); changed(); side(); API.toast('Point d’accès configuré');
      }
    };
  }
  function cloudTab(body, d) {
    const ifs = TYPES.cloud.ports;
    body.innerHTML = '<div style="padding:12px;overflow:auto"><p class="lb-note" style="margin-top:0">« Internet » simule le fournisseur d’accès : il répond pour <b>8.8.8.8</b> (DNS) et <b>www.exemple.com</b> (93.184.216.34, web) et <b>ignore les adresses privées</b> (il faut le NAT).</p><table class="lb-fw" style="width:100%"><tr><th>Interface</th><th>Adresse</th><th>Masque</th></tr>' +
      ifs.map((p) => { const c = d.cfg.ifaces[p] || {}; return '<tr><td>' + p + '</td><td><input data-ci="' + p + '" data-k="ip" value="' + esc(c.ip || '') + '"></td><td><input data-ci="' + p + '" data-k="mask" value="' + esc(c.mask || '') + '"></td></tr>'; }).join('') +
      '</table><h4 style="margin:14px 0 6px">Routes du FAI vers vos blocs publics</h4><table class="lb-fw" style="width:100%"><tr><th>Réseau</th><th>Masque</th><th>Via</th><th></th></tr>' +
      d.cfg.routes.map((r, i) => '<tr><td>' + esc(r.net) + '</td><td>' + esc(r.mask) + '</td><td>' + esc(r.via) + '</td><td><button type="button" class="lb-btn" data-rrm="' + i + '">×</button></td></tr>').join('') +
      '<tr><td><input id="rn" placeholder="198.51.100.0"></td><td><input id="rm" placeholder="255.255.255.0"></td><td><input id="rv" placeholder="203.0.113.2"></td><td><button type="button" class="lb-btn" id="radd">+</button></td></tr></table><p><button type="button" class="lb-btn pri" id="cok">Appliquer</button></p></div>';
    body.onclick = (e) => {
      if (e.target.id === 'cok') { body.querySelectorAll('[data-ci]').forEach((i) => { const p = i.getAttribute('data-ci'); const c = d.cfg.ifaces[p] || (d.cfg.ifaces[p] = { shutdown: false }); c[i.getAttribute('data-k')] = i.value.trim() || null; c.shutdown = false; }); S.net.invalidate(); changed(); side(); API.toast('Internet configuré'); }
      else if (e.target.id === 'radd') { const r = { net: body.querySelector('#rn').value.trim(), mask: body.querySelector('#rm').value.trim(), via: body.querySelector('#rv').value.trim() }; if (A.ip2n(r.net) === null || A.maskStr2len(r.mask) < 0 || A.ip2n(r.via) === null) return API.toast('Route invalide'); d.cfg.routes.push(r); changed(); side(); }
      else if (e.target.getAttribute('data-rrm') != null) { d.cfg.routes.splice(+e.target.getAttribute('data-rrm'), 1); changed(); side(); }
    };
  }
  function fwTab(body, d) {
    const rules = d.cfg.fw.rules; const ifs = ['any'].concat(TYPES.firewall.ports);
    const sel = (k, i, opts, v) => '<select data-r="' + i + '" data-k="' + k + '">' + opts.map((o) => '<option' + (o === v ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>';
    body.innerHTML = '<div style="padding:10px;overflow:auto"><p class="lb-note" style="margin-top:0">Pare-feu <b>à états</b> : les règles sont lues dans l’ordre, la première qui correspond s’applique ; <b>tout le reste est refusé</b>. Les réponses d’une connexion autorisée repassent automatiquement. Adresses : <span class="lb-k">any</span>, <span class="lb-k">192.168.1.0/24</span> ou <span class="lb-k">10.0.0.5</span>. Les interfaces se configurent dans la CLI.</p>' +
      '<table class="lb-fw" style="width:100%"><tr><th>#</th><th>Entrée</th><th>Proto</th><th>Source</th><th>Destination</th><th>Port</th><th>Action</th><th></th></tr>' +
      rules.map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + sel('in', i, ifs, r.in || 'any') + '</td><td>' + sel('proto', i, ['any', 'tcp', 'udp', 'icmp'], r.proto || 'any') + '</td><td><input data-r="' + i + '" data-k="src" value="' + esc(r.src || 'any') + '"></td><td><input data-r="' + i + '" data-k="dst" value="' + esc(r.dst || 'any') + '"></td><td><input data-r="' + i + '" data-k="port" value="' + esc(r.port || 'any') + '" style="width:54px"></td><td>' + sel('action', i, ['allow', 'deny'], r.action) + '</td><td style="white-space:nowrap"><button type="button" class="lb-btn" data-up="' + i + '">↑</button><button type="button" class="lb-btn" data-rm="' + i + '">×</button></td></tr>').join('') +
      '</table><p><button type="button" class="lb-btn" id="fwadd">' + ico('check', 'sm') + 'Ajouter une règle</button></p></div>';
    body.onchange = (e) => { const i = e.target.getAttribute('data-r'); if (i == null) return; let v = e.target.value.trim(); const k = e.target.getAttribute('data-k'); if ((k === 'src' || k === 'dst') && v !== 'any' && !A.cidr(v.includes('/') ? v : v + '/32')) { API.toast('Adresse invalide : ' + v); return side(); } rules[+i][k] = v; S.net.invalidate(); changed(); };
    body.onclick = (e) => {
      const t = e.target;
      if (t.id === 'fwadd') { rules.push({ in: 'any', proto: 'any', src: 'any', dst: 'any', port: 'any', action: 'allow' }); changed(); side(); }
      else if (t.getAttribute('data-rm') != null) { rules.splice(+t.getAttribute('data-rm'), 1); S.net.invalidate(); changed(); side(); }
      else if (t.getAttribute('data-up') != null) { const i = +t.getAttribute('data-up'); if (i > 0) { [rules[i - 1], rules[i]] = [rules[i], rules[i - 1]]; S.net.invalidate(); changed(); side(); } }
    };
  }
  function portsTab(body, d) {
    const rows = S.net.ports(d).filter((p) => !/^Radio/.test(p) || S.net.linkAt(d.id, p)).map((p) => {
      const ln = S.net.linkAt(d.id, p); const st = S.net.portState(d, p); const c = (d.cfg.ifaces || {})[p] || {};
      const extra = d.type === 'switch' ? (c.mode === 'trunk' ? 'trunk' + (c.allowed ? ' ' + CLI.vstr(c.allowed) : '') : 'VLAN ' + (c.access || 1)) : (c.ip ? c.ip + '/' + A.maskStr2len(c.mask) : '');
      return '<tr><td>' + esc(E.shortIf(p)) + '</td><td class="' + (st.up ? 'lb-status ok' : 'lb-status ko') + '">' + (st.up ? 'actif' : esc(st.reason)) + '</td><td>' + (ln ? esc(S.net.dev(ln.peer.dev).name + ' ' + E.shortIf(ln.peer.port)) : '—') + '</td><td>' + esc(extra) + '</td><td class="mono">' + E.macDot(S.net.macOfPort(d, p)) + '</td></tr>';
    });
    body.innerHTML = '<div style="padding:10px;overflow:auto"><table class="lb-fw" style="width:100%"><tr><th>Port</th><th>État</th><th>Relié à</th><th>Config</th><th>MAC</th></tr>' + rows.join('') + '</table></div>';
  }

  /* ============================== mode simulation ============================== */
  function frameKind(f) {
    if (!f) return 'drop';
    if (f.type === 'arp') return 'arp';
    if (f.type === 'ipv6') return 'icmp';
    const ip = f.ip || {};
    if (ip.udp && ip.udp.dhcp) return 'dhcp';
    if (ip.udp && ip.udp.dns) return 'dns';
    return ip.proto || 'ip';
  }
  function frameSummary(f) {
    if (!f) return '';
    if (f.type === 'arp') return f.arp.op === 'request' ? 'ARP : qui a ' + A.n2ip(f.arp.tpa) + ' ?' : 'ARP : ' + A.n2ip(f.arp.spa) + ' est à ' + E.macDot(f.arp.sha);
    if (f.type === 'ipv6') { const c = f.ip6.icmp6 || {}; return c.type === 'ns' ? 'NDP : qui a ' + A.ip6fmt(c.target) + ' ?' : c.type === 'na' ? 'NDP : ' + A.ip6fmt(c.target) + ' est à ' + E.macDot(c.lladdr || f.src) : 'ICMPv6 ' + c.type + ' ' + A.ip6fmt(f.ip6.src) + ' → ' + A.ip6fmt(f.ip6.dst); }
    const ip = f.ip;
    if (ip.udp && ip.udp.dhcp) return 'DHCP ' + ip.udp.dhcp.op + (ip.udp.dhcp.yiaddr != null ? ' (' + A.n2ip(ip.udp.dhcp.yiaddr) + ')' : '');
    if (ip.udp && ip.udp.dns) return 'DNS ' + (ip.udp.dns.a ? 'réponse ' + ip.udp.dns.q + ' = ' + ip.udp.dns.a : 'requête ' + ip.udp.dns.q);
    if (ip.icmp) return 'ICMP ' + ip.icmp.type + ' ' + A.n2ip(ip.src) + ' → ' + A.n2ip(ip.dst);
    if (ip.tcp) return 'TCP ' + ip.tcp.flags + ' ' + A.n2ip(ip.src) + ':' + ip.tcp.sport + ' → ' + A.n2ip(ip.dst) + ':' + ip.tcp.dport;
    return 'IP ' + A.n2ip(ip.src) + ' → ' + A.n2ip(ip.dst);
  }
  function frameDetail(f) {
    if (!f) return '';
    const mac = (m) => m === 'ffffffffffff' ? 'FFFF.FFFF.FFFF (diffusion)' : E.macDot(m);
    let o = '<b>Ethernet II</b>\n  MAC destination : ' + mac(f.dst) + '\n  MAC source      : ' + mac(f.src) + '\n';
    if (f.vlan != null) o += '<b>802.1Q</b>\n  VLAN : ' + f.vlan + '  (étiquette de 4 octets ajoutée sur le trunk)\n';
    o += '  Type : ' + (f.type === 'arp' ? '0x0806 (ARP)' : f.type === 'ipv6' ? '0x86DD (IPv6)' : '0x0800 (IPv4)') + '\n';
    if (f.type === 'ipv6') {
      const p = f.ip6, c = p.icmp6 || {};
      return o + '<b>IPv6</b>\n  Source : ' + A.ip6fmt(p.src) + '\n  Destination : ' + A.ip6fmt(p.dst) + '\n  Limite de sauts : ' + p.hlim + '\n<b>ICMPv6</b>\n  Type : ' + c.type + (c.target ? '\n  Cible : ' + A.ip6fmt(c.target) : '') + (c.lladdr ? '\n  Adresse MAC annoncée : ' + E.macDot(c.lladdr) : '') + (c.id != null ? '\n  Identifiant : ' + c.id + '  Séquence : ' + c.seq : '');
    }
    if (f.type === 'arp') {
      const a = f.arp;
      o += '<b>ARP</b> ' + (a.op === 'request' ? 'requête (1)' : 'réponse (2)') + '\n  Émetteur : ' + A.n2ip(a.spa) + ' / ' + E.macDot(a.sha) + '\n  Cible    : ' + A.n2ip(a.tpa) + ' / ' + (a.op === 'request' ? '0000.0000.0000 (inconnue)' : E.macDot(a.tha));
      return o;
    }
    const ip = f.ip;
    o += '<b>IPv4</b>\n  Source : ' + A.n2ip(ip.src) + '\n  Destination : ' + A.n2ip(ip.dst) + '\n  TTL : ' + ip.ttl + '\n  Protocole : ' + ({ icmp: '1 (ICMP)', tcp: '6 (TCP)', udp: '17 (UDP)' }[ip.proto] || ip.proto) + '\n';
    if (ip.icmp) o += '<b>ICMP</b>\n  Type : ' + ip.icmp.type + (ip.icmp.id != null ? '\n  Identifiant : ' + ip.icmp.id + '  Séquence : ' + ip.icmp.seq : '');
    if (ip.tcp) o += '<b>TCP</b>\n  Port source : ' + ip.tcp.sport + '\n  Port destination : ' + ip.tcp.dport + '\n  Drapeaux : ' + ip.tcp.flags;
    if (ip.udp) {
      o += '<b>UDP</b>\n  Port source : ' + ip.udp.sport + '\n  Port destination : ' + ip.udp.dport;
      if (ip.udp.dhcp) { const x = ip.udp.dhcp; o += '\n<b>DHCP</b> ' + x.op + '\n  Client (MAC) : ' + E.macDot(x.chaddr) + (x.yiaddr != null ? '\n  Adresse proposée : ' + A.n2ip(x.yiaddr) + '\n  Masque : ' + x.mask + '\n  Passerelle : ' + (x.gw || '—') + '\n  DNS : ' + (x.dns || '—') : '') + (x.giaddr != null ? '\n  giaddr (relais) : ' + A.n2ip(x.giaddr) : ''); }
      if (ip.udp.dns) o += '\n<b>DNS</b>\n  Question : ' + ip.udp.dns.q + (ip.udp.dns.a !== undefined ? '\n  Réponse : ' + (ip.udp.dns.a || 'inconnu') : '');
    }
    return o;
  }
  function steps() {               // regroupe les événements par instant t
    const m = new Map();
    for (const e of S.sim.events) { if (!m.has(e.t)) m.set(e.t, []); m.get(e.t).push(e); }
    return [...m.keys()].sort((a, b) => a - b).map((t) => m.get(t));
  }
  function simLayer() {
    if (!S.simOn || S.sim.i < 0) return '';
    const st = steps()[S.sim.i]; if (!st) return '';
    let h = '';
    for (const e of st) {
      if (e.kind === 'tx') {
        const a = devPos(e.from.dev), b = devPos(e.to.dev); const k = frameKind(e.frame);
        h += '<g class="lb-pkt"><line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '" stroke="' + (PKT[k] || '#fff') + '" stroke-width="3.5" opacity=".55"/>' +
          '<rect x="' + ((a.x + b.x) / 2 - 11) + '" y="' + ((a.y + b.y) / 2 - 8) + '" width="22" height="16" rx="3" fill="' + (PKT[k] || '#fff') + '"><animate attributeName="x" from="' + (a.x - 11) + '" to="' + ((a.x + b.x) / 2 - 11) + '" dur="0.35s"/><animate attributeName="y" from="' + (a.y - 8) + '" to="' + ((a.y + b.y) / 2 - 8) + '" dur="0.35s"/></rect>' +
          '<text x="' + ((a.x + b.x) / 2) + '" y="' + ((a.y + b.y) / 2 + 4) + '" text-anchor="middle" style="font:700 9px var(--mono);fill:#05060b">' + k.toUpperCase().slice(0, 4) + '</text></g>';
      } else if (e.kind === 'drop') {
        const p = devPos(e.at);
        h += '<g><circle cx="' + (p.x + 26) + '" cy="' + (p.y - 24) + '" r="11" fill="#ef4444"/><path d="M' + (p.x + 21) + ' ' + (p.y - 29) + 'l10 10M' + (p.x + 31) + ' ' + (p.y - 29) + 'l-10 10" stroke="#fff" stroke-width="2.5"/></g>';
      }
    }
    return h;
  }
  function simPanel(host, inTab) {
    const wrap = inTab ? host : host;
    wrap.innerHTML = (inTab ? '' : '<header>Mode simulation<span class="sp"></span></header>') + '<div class="body" id="nsimp" style="' + (inTab ? 'flex:1;overflow:auto' : '') + '"></div>';
    renderSimList(document.getElementById('nsimp'));
  }
  function renderSimList(box) {
    const st = steps();
    if (!st.length) { box.innerHTML = '<p class="muted" style="font-size:13.5px">Lance un <b>ping</b>, un <b>tracert</b>, un <b>curl</b> ou une demande <b>DHCP</b> depuis un PC (ou un ping depuis la CLI) : chaque trame apparaîtra ici et sur la topologie.</p>'; return; }
    let h = '<div class="lb-bar" style="margin-bottom:8px"><button type="button" class="lb-btn" data-s="first">⏮</button><button type="button" class="lb-btn" data-s="prev">◀</button><button type="button" class="lb-btn ' + (S.sim.timer ? 'on' : '') + '" data-s="play">' + (S.sim.timer ? '⏸ Pause' : '▶ Lecture') + '</button><button type="button" class="lb-btn" data-s="next">▶|</button><span class="sp"></span><span class="lb-status">étape ' + Math.max(0, S.sim.i + 1) + '/' + st.length + '</span></div>';
    const drops = (S.sim.drops || []).filter((d) => d.reason);
    if (drops.length) h += '<div class="lb-diag">' + esc(drops[0].reason) + '</div>';
    h += '<table class="lb-ev" style="width:100%"><tr><th>Ét.</th><th>De → vers</th><th>Contenu</th></tr>';
    st.forEach((grp, i) => {
      for (const e of grp) {
        if (e.kind === 'note') continue;
        const who = e.kind === 'tx' ? esc(S.net.dev(e.from.dev) ? S.net.dev(e.from.dev).name : '?') + ' → ' + esc(S.net.dev(e.to.dev) ? S.net.dev(e.to.dev).name : '?') : esc((S.net.dev(e.at) || {}).name || '');
        h += '<tr data-i="' + i + '" class="' + (i === S.sim.i ? 'cur' : '') + '"><td>' + (i + 1) + '</td><td>' + who + '</td><td class="' + (e.kind === 'drop' ? 'drop' : '') + '">' + esc(e.kind === 'drop' ? '✖ ' + e.reason : frameSummary(e.frame) + (e.frame && e.frame.vlan != null ? ' [VLAN ' + e.frame.vlan + ']' : '')) + '</td></tr>';
      }
    });
    h += '</table>';
    const cur = st[S.sim.i];
    if (cur) { const tx = cur.find((e) => e.kind === 'tx'); if (tx) h += '<div class="lb-frame">' + frameDetail(tx.frame) + '</div>'; const notes = cur.filter((e) => e.kind === 'note'); if (notes.length) h += '<p class="lb-note">' + notes.map((n) => esc(n.note)).join('<br>') + '</p>'; }
    box.innerHTML = h;
    box.onclick = (e) => {
      const b = e.target.closest('[data-s]'); const tr = e.target.closest('tr[data-i]');
      if (tr) { stopAnim(); S.sim.i = +tr.getAttribute('data-i'); draw(); renderSimList(box); return; }
      if (!b) return; const s = b.getAttribute('data-s');
      if (s === 'play') { if (S.sim.timer) stopAnim(); else startAnim(true); }
      else { stopAnim(); if (s === 'first') S.sim.i = 0; else if (s === 'prev') S.sim.i = Math.max(0, S.sim.i - 1); else if (s === 'next') S.sim.i = Math.min(st.length - 1, S.sim.i + 1); draw(); }
      renderSimList(box);
    };
  }
  function startAnim(resume) {
    stopAnim(); const n = steps().length; if (!n) return;
    if (!resume || S.sim.i >= n - 1) S.sim.i = -1;
    const tick = () => {
      if (!S) return;
      S.sim.i++; draw(); const box = document.getElementById('nsimp'); if (box) renderSimList(box);
      if (S.sim.i >= n - 1) { S.sim.timer = null; if (box) renderSimList(box); return; }
      S.sim.timer = setTimeout(tick, API.RM ? 300 : 750);
    };
    tick();
  }
  function stopAnim() { if (S && S.sim.timer) { clearTimeout(S.sim.timer); S.sim.timer = null; } }

  /* ============================== lab guidé ============================== */
  function labPanel() {
    const box = document.getElementById('nlabb'); if (!box) return; const lab = S.lab;
    let h = '<h3>' + esc(lab.goal) + '</h3><div class="rt">' + md(lab.brief) + '</div>';
    h += '<h4 style="margin:14px 0 4px">Critères de réussite</h4>';
    h += lab.checks.map((c, i) => { const r = S.checked && S.checked.res[i]; return '<div class="lb-check' + (r ? (r.ok ? ' ok' : ' ko') : '') + '"><span class="st"></span><div>' + esc(c[0]) + (r && !r.ok && r.why ? '<div class="why">' + esc(r.why) + '</div>' : '') + '</div></div>'; }).join('');
    h += '<p style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="lb-btn pri" data-g="check">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" data-g="hint">' + ico('bulb', 'sm') + 'Indice ' + Math.min(S.hintN + 1, lab.hints.length) + '/' + lab.hints.length + '</button><button type="button" class="lb-btn" data-g="sol"' + (S.tried ? '' : ' disabled title="Disponible après une première vérification"') + '>' + ico('eye', 'sm') + 'Correction</button></p>';
    if (S.hintN > 0) h += '<div class="call tip"><p>' + lab.hints.slice(0, S.hintN).map((x) => '💡 ' + esc(x)).join('<br>') + '</p></div>';
    if (S.showSol) h += '<div class="call"><p><b>Correction</b></p><div class="rt">' + md(LABS.solText(lab)) + '</div><p>' + esc(lab.explain || '') + '</p></div>';
    if (S.checked && S.checked.ok) h += '<div class="call tip"><p><b>Lab réussi !</b> ' + esc(lab.explain || '') + '</p></div>';
    box.innerHTML = h;
    box.onclick = (e) => {
      const b = e.target.closest('[data-g]'); if (!b) return; const g = b.getAttribute('data-g');
      if (g === 'check') verify();
      else if (g === 'hint') { S.hintN = Math.min(lab.hints.length, S.hintN + 1); labPanel(); }
      else if (g === 'sol') { S.showSol = !S.showSol; labPanel(); }
    };
  }
  function verify() {
    const lab = S.lab; if (!lab) return;
    // la vérification travaille sur une copie : elle ne modifie pas tes équipements
    const copy = new E.Net(JSON.parse(JSON.stringify(S.net.toJSON())));
    S.checked = LABS.check(lab, copy); S.tried = true; S.checkSig = sig();
    const lvlXp = { 1: 25, 2: 40, 3: 60 }[lab.lvl] || 30;
    L.result('net:' + lab.id, lab.title, S.checked.ok, lvlXp, '#labo/net/' + lab.id);
    if (!S.checked.ok) API.toast(S.checked.res.filter((r) => r.ok).length + '/' + S.checked.res.length + ' critères validés');
    labPanel(); draw();
  }
})();
