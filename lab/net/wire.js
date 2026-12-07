/* =====================================================================
   Fenêtre de capture façon Wireshark (liste / détail par couches / hexa)
   + module « Analyse de trames » : exercices auto-corrigés sur capture.
   ===================================================================== */
(function () {
  'use strict';
  const L = window.LAB, API = L.API, esc = API.esc, ico = API.ico;
  const P = window.NetPcap, A = window.NetAddr;
  // NetCapEx est lu à l'appel : le Labo réseau charge wire.js sans capex.js, la capture l'ajoute ensuite.
  const X = { get LIST() { return window.NetCapEx.LIST; }, prepare: (...a) => window.NetCapEx.prepare(...a), model: (...a) => window.NetCapEx.model(...a), grade: (...a) => window.NetCapEx.grade(...a) };

  /* ------------------------- composant capture ------------------------- */
  // host : élément ; getRows() : lignes analysées ; opts : { onClear, title, compact, names(row) }
  function mount(host, getRows, opts) {
    opts = opts || {};
    const st = { rows: [], shown: [], sel: null, filter: opts.filter || '', field: null };
    host.innerHTML = '<div class="wr">' +
      '<div class="wr-bar"><label class="wr-f"><span class="sr">Filtre d’affichage</span><input type="text" spellcheck="false" autocomplete="off" placeholder="Filtre d’affichage… ex. ip.addr==192.168.1.10 && tcp.port==80" aria-label="Filtre d’affichage"></label>' +
      '<button type="button" class="lb-btn" data-w="apply">Appliquer</button>' + (opts.onClear ? '<button type="button" class="lb-btn" data-w="clear">' + ico('reset', 'sm') + 'Effacer</button>' : '') +
      '<button type="button" class="lb-btn" data-w="pcap">' + ico('install', 'sm') + '.pcap</button><span class="wr-count" aria-live="polite"></span></div>' +
      '<div class="wr-err" hidden></div>' +
      '<div class="wr-list" tabindex="0" role="grid" aria-label="Liste des trames"><table><thead><tr><th>N°</th><th>Temps</th><th>Source</th><th>Destination</th><th>Protocole</th><th>Long.</th><th>Info</th></tr></thead><tbody></tbody></table></div>' +
      '<div class="wr-low"><div class="wr-tree" aria-label="Détail de la trame"></div><div class="wr-hex" aria-label="Octets de la trame"></div></div></div>';
    const $ = (s) => host.querySelector(s);
    const inp = $('input'), tb = $('tbody'), err = $('.wr-err'), cnt = $('.wr-count'), list = $('.wr-list');
    inp.value = st.filter;
    function check() {
      const c = P.check(inp.value);
      inp.classList.toggle('ok', !!inp.value.trim() && c.ok); inp.classList.toggle('ko', !c.ok);
      err.hidden = c.ok; err.textContent = c.ok ? '' : c.error;
      return c.ok;
    }
    function refresh(keep) {
      st.rows = getRows();
      if (!check()) return;
      st.filter = inp.value;
      st.shown = P.filter(st.rows, st.filter);
      cnt.textContent = st.rows.length ? 'Affichées : ' + st.shown.length + ' / ' + st.rows.length : '';
      if (!st.rows.length) { tb.innerHTML = '<tr><td colspan="7" class="wr-empty">' + esc(opts.empty || 'Aucune trame capturée.') + '</td></tr>'; $('.wr-tree').innerHTML = ''; $('.wr-hex').innerHTML = ''; return; }
      tb.innerHTML = st.shown.map((r) => '<tr data-no="' + r.no + '" class="p-' + r.proto.toLowerCase().replace(/[^a-z0-9]/g, '') + (st.sel === r.no ? ' on' : '') + '" tabindex="-1"><td>' + r.no + '</td><td>' + r.time.toFixed(6) + '</td><td>' + esc(r.src) + '</td><td>' + esc(r.dst) + '</td><td>' + esc(r.proto) + '</td><td>' + r.len + '</td><td>' + esc(r.info) + '</td></tr>').join('');
      if (!keep || !st.shown.some((r) => r.no === st.sel)) select(st.shown.length ? st.shown[0].no : null);
      else select(st.sel);
    }
    function select(no) {
      st.sel = no; st.field = null;
      tb.querySelectorAll('tr').forEach((tr) => tr.classList.toggle('on', +tr.getAttribute('data-no') === no));
      const r = st.rows.find((x) => x.no === no);
      if (!r) { $('.wr-tree').innerHTML = ''; $('.wr-hex').innerHTML = ''; return; }
      const enc = P.encode(r.frame, r.ctx); st.enc = enc;
      let h = '<details open><summary>Trame ' + r.no + ' : ' + enc.bytes.length + ' octets sur le câble' + (opts.names ? ' (' + esc(opts.names(r)) + ')' : '') + '</summary></details>';
      enc.layers.forEach((Ly, li) => {
        h += '<details' + (li >= enc.layers.length - 2 ? ' open' : '') + '><summary data-r="' + Ly.start + ':' + Ly.end + '">' + esc(Ly.title) + '</summary><ul>' +
          Ly.fields.map((f) => '<li><button type="button" data-r="' + f.start + ':' + f.end + '">' + esc(f.label) + '</button>' + (f.sub ? '<ul>' + f.sub.map((x) => '<li class="bits">' + esc(x) + '</li>').join('') + '</ul>' : '') + '</li>').join('') + '</ul></details>';
      });
      $('.wr-tree').innerHTML = h;
      const rows = P.hexdump(enc.bytes);
      $('.wr-hex').innerHTML = rows.map((x, i) => '<div><span class="o">' + x.off + '</span><span class="h">' + x.hex.map((b, j) => '<i data-b="' + (i * 16 + j) + '">' + b + '</i>').join('') + '</span><span class="a">' + x.ascii.map((c, j) => '<i data-b="' + (i * 16 + j) + '">' + esc(c) + '</i>').join('') + '</span></div>').join('');
    }
    function mark(a, b) {
      host.querySelectorAll('.wr-hex i').forEach((el) => { const k = +el.getAttribute('data-b'); el.classList.toggle('m', k >= a && k < b); });
      host.querySelectorAll('.wr-tree [data-r]').forEach((el) => el.classList.toggle('m', el.getAttribute('data-r') === a + ':' + b));
    }
    host.addEventListener('click', (e) => {
      const w = e.target.closest('[data-w]');
      if (w) {
        const k = w.getAttribute('data-w');
        if (k === 'apply') refresh();
        else if (k === 'clear' && opts.onClear) { opts.onClear(); refresh(); }
        else if (k === 'pcap') { const rows = st.shown.length ? st.shown : st.rows; if (!rows.length) return API.toast('Rien à exporter'); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([P.pcapFile(rows)], { type: 'application/vnd.tcpdump.pcap' })); a.download = (opts.file || 'capture') + '.pcap'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); API.toast('Fichier .pcap enregistré : il s’ouvre dans le vrai Wireshark'); }
        return;
      }
      const tr = e.target.closest('tr[data-no]'); if (tr) { select(+tr.getAttribute('data-no')); return; }
      const fr = e.target.closest('.wr-tree [data-r]');
      if (fr && fr.tagName !== 'SUMMARY') { const [a, b] = fr.getAttribute('data-r').split(':').map(Number); mark(a, b); return; }
      if (fr) { const [a, b] = fr.getAttribute('data-r').split(':').map(Number); mark(a, b); }
      const by = e.target.closest('.wr-hex i');
      if (by && st.enc) {         // octet cliqué : retrouve le champ le plus précis qui le contient
        const k = +by.getAttribute('data-b'); let best = null;
        for (const Ly of st.enc.layers) for (const f of Ly.fields) if (k >= f.start && k < f.end && (!best || f.end - f.start < best.end - best.start)) best = f;
        if (best) { mark(best.start, best.end); const el = host.querySelector('.wr-tree button[data-r="' + best.start + ':' + best.end + '"]'); if (el) { const d = el.closest('details'); if (d) d.open = true; el.scrollIntoView({ block: 'nearest' }); } }
      }
    });
    inp.addEventListener('input', check);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); refresh(); } });
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault();
      const i = st.shown.findIndex((r) => r.no === st.sel); const j = Math.max(0, Math.min(st.shown.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      if (st.shown[j]) { select(st.shown[j].no); const tr = tb.querySelector('tr[data-no="' + st.sel + '"]'); if (tr) tr.scrollIntoView({ block: 'nearest' }); }
    });
    refresh();
    return { refresh: () => refresh(true), get filter() { return inp.value; }, set filter(v) { inp.value = v; refresh(); } };
  }

  /* ------------------------- exercices sur capture ------------------------- */
  const done = (id) => L.done('cap:' + id);
  function list() {
    const lv = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };
    let h = L.head('Analyse de trames', [['Réseau', '#labo/net']], '<a class="lb-btn" href="#labo/net">' + ico('expand', 'sm') + 'Simulateur (sonde libre)</a>');
    h += '<p class="lead" style="margin-top:0">Une capture façon Wireshark est prise sur un câble du réseau. À toi de lire les trames : liste, détail des couches, octets en hexadécimal, filtres d’affichage. La correction est calculée à partir de la capture elle-même.</p>';
    h += '<div class="tw"><table class="tbl" style="width:100%"><thead><tr><th>#</th><th>Exercice</th><th>Niveau</th><th>Notions</th><th>État</th></tr></thead><tbody>';
    X.LIST.forEach((x, i) => {
      h += '<tr><td>' + (i + 1) + '</td><td><a href="#labo/capture/' + x.id + '"><b>' + esc(x.title) + '</b></a><br><small class="muted">' + x.qs.length + ' questions</small></td><td>' + API.lvlChip(x.lvl) + '<br><small class="muted">' + lv[x.lvl] + '</small></td><td><small>' + x.tags.map(esc).join(', ') + '</small></td><td>' +
        (done(x.id) ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : API.S.lab.fails['cap:' + x.id] ? '<span class="chip ko">à reprendre</span>' : '<span class="muted small">—</span>') + '</td></tr>';
    });
    API.setView(h + '</tbody></table></div>' + memo(), 'Analyse de trames');
  }
  function memo() {
    return '<div class="lb-note"><b>Filtres d’affichage reconnus</b> : <span class="lb-k">arp</span> <span class="lb-k">icmp</span> <span class="lb-k">tcp</span> <span class="lb-k">udp</span> <span class="lb-k">dns</span> <span class="lb-k">dhcp</span> <span class="lb-k">http</span> <span class="lb-k">modbus</span> <span class="lb-k">vlan</span> <span class="lb-k">ipv6</span> <span class="lb-k">icmpv6</span> · champs <span class="lb-k">ip.addr</span> <span class="lb-k">ip.src</span> <span class="lb-k">ip.dst</span> <span class="lb-k">ip.ttl</span> <span class="lb-k">eth.addr</span> <span class="lb-k">tcp.port</span> <span class="lb-k">tcp.srcport</span> <span class="lb-k">tcp.dstport</span> <span class="lb-k">tcp.flags.syn</span> <span class="lb-k">tcp.flags.ack</span> <span class="lb-k">tcp.flags.reset</span> <span class="lb-k">tcp.len</span> <span class="lb-k">udp.port</span> <span class="lb-k">vlan.id</span> <span class="lb-k">dns.qry.name</span> <span class="lb-k">http.response.code</span> <span class="lb-k">modbus.func_code</span> · opérateurs <span class="lb-k">==</span> <span class="lb-k">!=</span> <span class="lb-k">&gt;</span> <span class="lb-k">&lt;</span> <span class="lb-k">&amp;&amp;</span> <span class="lb-k">||</span> <span class="lb-k">!</span> et parenthèses. Une adresse peut être un réseau : <span class="lb-k">ip.addr==192.168.1.0/24</span>.</div>';
  }
  function exercise(x) {
    const prep = X.prepare(x); const names = (r) => { const a = prep.net.dev(r.from), b = prep.net.dev(r.to); return (a ? a.name : '?') + ' → ' + (b ? b.name : '?'); };
    const saved = L.store.get('cap:' + x.id, {}); let checked = null, showSol = false;
    const topo = prep.net.devices.map((d) => { const a = prep.net.hostAddr(d); return '<li><b>' + esc(d.name) + '</b> <small class="muted">' + esc(window.NetEngine.TYPES[d.type].label) + (a ? ' · ' + A.n2ip(a.ip) + '/' + a.len : '') + '</small></li>'; }).join('');
    let h = L.head(x.title, [['Analyse de trames', '#labo/capture']], API.lvlChip(x.lvl));
    h += '<div class="wr-ex"><section class="lb-panel wr-q"><header>Consignes</header><div class="body"><div class="rt">' + API.md(x.brief) + '</div><details class="wr-topo"><summary>Équipements du réseau</summary><ul>' + topo + '</ul></details><div id="cqs"></div></div></section>';
    h += '<section class="lb-panel wr-cap"><header>Capture' + (prep.net.topo.probes.length > 1 ? ' (' + prep.net.topo.probes.length + ' sondes)' : '') + '</header><div class="body" style="padding:0" id="cwire"></div></section></div>';
    API.setView(h, x.title);
    mount(document.getElementById('cwire'), () => prep.rows, { names, file: 'capture-' + x.id });
    function paint() {
      const box = document.getElementById('cqs'); if (!box) return;
      let q = '';
      x.qs.forEach((qq, i) => {
        const r = checked && checked[i]; const v = saved[i] == null ? '' : saved[i];
        q += '<div class="wr-qq' + (r ? (r.ok ? ' ok' : ' ko') : '') + '"><div class="rt"><b>' + (i + 1) + '.</b> ' + API.md(qq.q).replace(/^<p>|<\/p>$/g, '') + '</div>';
        if (qq.kind === 'choice') q += qq.options.map((o, k) => '<label class="wr-opt"><input type="radio" name="q' + i + '" value="' + k + '"' + (String(v) === String(k) ? ' checked' : '') + '> ' + esc(o) + '</label>').join('');
        else q += '<input class="lb-in' + (qq.kind === 'filter' ? ' mono' : '') + '" data-q="' + i + '" value="' + esc(v) + '" placeholder="' + ({ frames: 'n° de trame(s), ex. 3, 4, 5', number: 'nombre', ip: 'adresse IPv4', mac: 'adresse MAC', filter: 'filtre, ex. tcp.port==80', text: 'réponse' }[qq.kind] || '') + '" spellcheck="false" autocomplete="off">';
        if (r && !r.ok && r.why) q += '<div class="why">' + esc(r.why) + '</div>';
        if (showSol) q += '<div class="wr-sol">Réponse : <b>' + esc(X.model(qq, prep.expected[i])) + '</b></div>';
        q += '</div>';
      });
      q += '<p style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px"><button type="button" class="lb-btn pri" id="cchk">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="chint">' + ico('bulb', 'sm') + 'Indices</button><button type="button" class="lb-btn" id="csol"' + (checked ? '' : ' disabled title="Disponible après une vérification"') + '>' + ico('eye', 'sm') + 'Correction</button></p>';
      if (box.dataset.hints) q += '<div class="call tip"><p>' + x.qs.map((qq, i) => qq.hint ? (i + 1) + '. ' + esc(qq.hint) : '').filter(Boolean).join('<br>') + '</p></div>';
      if (showSol || (checked && checked.every((r) => r.ok))) q += '<div class="call"><p>' + esc(x.explain) + '</p></div>';
      box.innerHTML = q;
      box.oninput = (e) => { const i = e.target.getAttribute('data-q'); if (i != null) { saved[i] = e.target.value; L.store.set('cap:' + x.id, saved); } };
      box.onchange = (e) => { if (e.target.type === 'radio') { saved[e.target.name.slice(1)] = e.target.value; L.store.set('cap:' + x.id, saved); } };
      document.getElementById('cchk').onclick = () => {
        checked = x.qs.map((qq, i) => X.grade(qq, saved[i], prep.expected[i], prep.rows));
        const ok = checked.every((r) => r.ok);
        L.result('cap:' + x.id, x.title, ok, { 1: 20, 2: 30, 3: 45 }[x.lvl], '#labo/capture/' + x.id);
        if (!ok) API.toast(checked.filter((r) => r.ok).length + '/' + checked.length + ' bonnes réponses');
        paint();
      };
      document.getElementById('chint').onclick = () => { box.dataset.hints = box.dataset.hints ? '' : '1'; paint(); };
      document.getElementById('csol').onclick = () => { showSol = !showSol; paint(); };
    }
    paint();
  }
  L.mods.capture = {
    render(args) { const x = args[1] && X.LIST.find((e) => e.id === args[1]); if (x) exercise(x); else list(); },
  };
  window.NetWire = { mount };
})();
