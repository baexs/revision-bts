/* =====================================================================
   Physique interactive — interface : oscilloscope 2 voies + générateur,
   filtre RC avec diagramme de Bode en direct, bilans de liaison radio et
   optique, exercices guidés.
   ===================================================================== */
(function () {
  'use strict';
  const L = window.LAB, API = L.API, esc = API.esc, ico = API.ico;
  const P = window.PhysEngine, X = window.PhysEx;
  const VDIV = P.seq125(0.01, 20), TDIV = P.seq125(1e-6, 1);
  const DEF = {
    gen: { wave: 'sine', f: 1000, vpp: 2, offset: 0, duty: 0.5 },
    osc: { ch1: { vdiv: 0.5, pos: 0, ac: false }, ch2: { src: 'off', vdiv: 0.5, pos: 0, ac: false }, tdiv: 0.0002, trig: 0, trigSrc: 1 },
    rc: { r: 1000, c: 100e-9, kind: 'lp' },
    radio: { ptx: 20, gtx: 2, grx: 2, ltx: 1, lrx: 1, f: 2400, d: 100, sens: -82, margin: 10 },
    fiber: { ptx: -3, lambda: 1310, att: 0.35, len: 10, nc: 2, lc: 0.5, ns: 2, ls: 0.1, sens: -28, margin: 3 },
  };
  const merge = (a, b) => { const o = JSON.parse(JSON.stringify(a)); for (const k in (b || {})) o[k] = (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k])) ? merge(o[k] || {}, b[k]) : b[k]; return o; };
  const fr = (v, d) => (+v.toFixed(d == null ? 2 : d)).toString().replace('.', ',');

  L.mods.phys = {
    render(args) {
      const a = args[1] || '';
      if (a === 'ex' && args[2]) { const ex = X.LIST.find((e) => e.id === args[2]); return ex ? exercise(ex) : hub(); }
      if (a === 'oscillo' || a === 'rc' || a === 'liaison') return tool(a);
      return hub();
    },
  };
  const tabs = (cur) => '<div class="seg" style="margin-bottom:12px">' + [['', 'Accueil'], ['oscillo', 'Oscilloscope'], ['rc', 'Filtre RC'], ['liaison', 'Bilans de liaison']].map(([k, l]) => '<a href="#labo/phys' + (k ? '/' + k : '') + '" class="' + (k === cur ? 'on' : '') + '">' + l + '</a>').join('') + '</div>';
  function hub() {
    const lv = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' }, tn = { oscillo: 'Oscilloscope', rc: 'Filtre RC', radio: 'Bilan radio', fiber: 'Bilan fibre' };
    let h = L.head('Physique interactive', [['Labo', '#labo']]) + tabs('');
    h += '<p class="lead" style="margin-top:0">Trois instruments pour la partie physique de l’E4 : un oscilloscope relié à un générateur, un filtre RC avec son diagramme de Bode, et les bilans de liaison radio et fibre optique. Chaque outil a trois exercices guidés.</p>';
    h += '<div class="tw"><table class="tbl" style="width:100%"><thead><tr><th>#</th><th>Exercice</th><th>Outil</th><th>Niveau</th><th>État</th></tr></thead><tbody>';
    X.LIST.forEach((x, i) => { h += '<tr><td>' + (i + 1) + '</td><td><a href="#labo/phys/ex/' + x.id + '"><b>' + esc(x.title) + '</b></a></td><td><small>' + tn[x.tool] + '</small></td><td>' + API.lvlChip(x.lvl) + '<br><small class="muted">' + lv[x.lvl] + '</small></td><td>' + (L.done('phys:' + x.id) ? '<span class="chip ok">' + ico('check', 'sm') + 'réussi</span>' : API.S.lab.fails['phys:' + x.id] ? '<span class="chip ko">à reprendre</span>' : '<span class="muted small">—</span>') + '</td></tr>'; });
    API.setView(h + '</tbody></table></div>', 'Physique');
  }
  function tool(which) {
    const st = merge(DEF, L.store.get('phys:state', {}));
    const save = () => L.store.set('phys:state', st);
    let h = L.head({ oscillo: 'Oscilloscope et générateur', rc: 'Filtre RC et diagramme de Bode', liaison: 'Bilans de liaison' }[which], [['Physique', '#labo/phys']]) + tabs(which) + '<div id="phhost"></div>';
    API.setView(h, 'Physique');
    const host = document.getElementById('phhost');
    if (which === 'oscillo') bench(host, st, { onChange: save, rcChoice: true });
    else if (which === 'rc') rcBench(host, st, { onChange: save });
    else linkBench(host, st, { onChange: save });
  }

  /* ---------------- tracés ---------------- */
  function canvas(el, w, h) {
    const dpr = window.devicePixelRatio || 1; const c = el.querySelector('canvas') || el.appendChild(document.createElement('canvas'));
    const W = el.clientWidth || w; const H = Math.round(W * h / w);
    c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); return { g, W, H, c };
  }
  const COL = { bg: '#0b1410', grid: 'rgba(170,255,200,.13)', axis: 'rgba(170,255,200,.32)', ch1: '#facc15', ch2: '#22d3ee', txt: '#cbd5e1', mark: '#f472b6' };

  /* ---------------- générateur ---------------- */
  function genPanel(st, opts) {
    const g = st.gen; const dis = opts.lock ? ' disabled' : '';
    if (opts.hide) return '<section class="lb-panel ph-gen"><header>Générateur</header><div class="body"><p class="muted">Signal inconnu : c’est à toi de le mesurer.</p></div></section>';
    return '<section class="lb-panel ph-gen"><header>Générateur de signaux' + (opts.lock ? '<span class="sp"></span><span class="chip">réglage imposé</span>' : '') + '</header><div class="body"><div class="lb-form">' +
      '<label for="gw">Forme</label><select class="lb-in" id="gw"' + dis + '>' + [['sine', 'Sinus'], ['square', 'Carré'], ['triangle', 'Triangle'], ['pwm', 'PWM (rapport cyclique)'], ['noise', 'Bruit']].map(([k, l]) => '<option value="' + k + '"' + (g.wave === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      '<label for="gf">Fréquence (Hz)</label><input class="lb-in mono" id="gf" type="number" min="0.1" max="1000000" step="any" value="' + g.f + '"' + dis + '>' +
      '<label for="ga">Amplitude crête à crête (V)</label><input class="lb-in mono" id="ga" type="number" min="0" max="40" step="0.1" value="' + g.vpp + '"' + dis + '>' +
      '<label for="go">Décalage / offset (V)</label><input class="lb-in mono" id="go" type="number" min="-20" max="20" step="0.1" value="' + g.offset + '"' + dis + '>' +
      '<label for="gd">Rapport cyclique</label><div class="ph-row"><input type="range" id="gd" min="1" max="99" value="' + Math.round((g.duty == null ? 0.5 : g.duty) * 100) + '"' + (g.wave === 'pwm' && !opts.lock ? '' : ' disabled') + '><output id="gdo">' + Math.round((g.duty == null ? 0.5 : g.duty) * 100) + ' %</output></div>' +
      '</div></div></section>';
  }
  function bindGen(root, st, cb) {
    const $ = (s) => root.querySelector(s); if (!$('#gw')) return;
    const upd = () => {
      const g = st.gen; g.wave = $('#gw').value; g.f = Math.max(0.1, Math.min(1e6, +$('#gf').value || 1)); g.vpp = Math.max(0, +$('#ga').value || 0); g.offset = +$('#go').value || 0; g.duty = (+$('#gd').value || 50) / 100;
      $('#gd').disabled = g.wave !== 'pwm'; $('#gdo').textContent = Math.round(g.duty * 100) + ' %'; delete g._r; cb();
    };
    ['#gw', '#gf', '#ga', '#go', '#gd'].forEach((s) => { $(s).addEventListener('input', upd); $(s).addEventListener('change', upd); });
  }

  /* ---------------- oscilloscope ---------------- */
  function scopeHTML(st, opts) {
    const o = st.osc; const sel = (id, list, v, fmt) => '<select class="lb-in" id="' + id + '">' + list.map((x) => '<option value="' + x + '"' + (Math.abs(x - v) < x * 1e-6 ? ' selected' : '') + '>' + fmt(x) + '</option>').join('') + '</select>';
    return '<section class="lb-panel ph-scope"><header>Oscilloscope<span class="sp"></span><span class="ph-leg"><i style="background:' + COL.ch1 + '"></i>Voie 1 : générateur ' + (o.ch2.src !== 'off' ? '<i style="background:' + COL.ch2 + '"></i>Voie 2 : sortie du filtre RC' : '') + '</span></header>' +
      '<div class="ph-screen" id="scr" role="img" aria-label="Écran de l’oscilloscope"></div>' +
      '<div class="ph-ctl"><fieldset><legend>Voie 1</legend><label>' + sel('v1', VDIV, o.ch1.vdiv, (x) => P.eng(x, 'V') + '/div') + '</label><label class="ph-row">Position <input type="range" id="p1" min="-4" max="4" step="0.2" value="' + o.ch1.pos + '"></label><label><input type="checkbox" id="ac1"' + (o.ch1.ac ? ' checked' : '') + '> couplage AC</label></fieldset>' +
      '<fieldset><legend>Voie 2</legend>' + (opts.rcChoice ? '<label><select class="lb-in" id="s2"><option value="off"' + (o.ch2.src === 'off' ? ' selected' : '') + '>éteinte</option><option value="rc"' + (o.ch2.src === 'rc' ? ' selected' : '') + '>sortie du filtre RC</option></select></label>' : '') + '<label>' + sel('v2', VDIV, o.ch2.vdiv, (x) => P.eng(x, 'V') + '/div') + '</label><label class="ph-row">Position <input type="range" id="p2" min="-4" max="4" step="0.2" value="' + o.ch2.pos + '"></label></fieldset>' +
      '<fieldset><legend>Base de temps et déclenchement</legend><label>' + sel('tb', TDIV, o.tdiv, (x) => P.eng(x, 's') + '/div') + '</label><label class="ph-row">Niveau <input type="range" id="tl" min="-10" max="10" step="0.1" value="' + o.trig + '"><output id="tlo">' + fr(o.trig, 1) + ' V</output></label></fieldset></div>' +
      '<div class="ph-meas" id="meas" aria-live="polite"></div></section>';
  }
  function drawScope(root, st) {
    const scr = root.querySelector('#scr'); if (!scr) return;
    const { g, W, H } = canvas(scr, 640, 512); const o = st.osc, gen = st.gen;
    const win = 10 * o.tdiv, n = 1200;
    // déclenchement : premier front montant de la voie 1 au niveau choisi
    let t0 = 0; const per = 1 / Math.max(0.1, gen.f);
    if (gen.wave !== 'noise') { const pts = 400; for (let i = 1; i <= pts; i++) { const ta = per * (i - 1) / pts, tb = per * i / pts; if (P.sample(gen, ta) < o.trig && P.sample(gen, tb) >= o.trig) { t0 = tb; break; } } }
    const v1 = P.samples(gen, t0, win, n);
    const v2 = o.ch2.src === 'rc' ? P.filterSig(st.rc, gen, t0, win, n) : null;
    g.fillStyle = COL.bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i <= 10; i++) { g.strokeStyle = i === 5 ? COL.axis : COL.grid; g.beginPath(); g.moveTo(i * W / 10, 0); g.lineTo(i * W / 10, H); g.stroke(); }
    for (let j = 0; j <= 8; j++) { g.strokeStyle = j === 4 ? COL.axis : COL.grid; g.beginPath(); g.moveTo(0, j * H / 8); g.lineTo(W, j * H / 8); g.stroke(); }
    const trace = (v, ch, col) => {
      const c = o[ch]; let mean = 0; if (c.ac) { for (const x of v) mean += x; mean /= v.length; }
      g.strokeStyle = col; g.lineWidth = 2; g.beginPath();
      for (let i = 0; i < n; i++) { const x = i * W / (n - 1); let y = H / 2 - ((v[i] - mean) / c.vdiv + c.pos) * H / 8; y = Math.max(-2, Math.min(H + 2, y)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke(); g.lineWidth = 1;
      // repère de masse
      const y0 = H / 2 - c.pos * H / 8; g.fillStyle = col; g.beginPath(); g.moveTo(0, y0 - 6); g.lineTo(9, y0); g.lineTo(0, y0 + 6); g.fill();
    };
    trace(v1, 'ch1', COL.ch1); if (v2) trace(v2, 'ch2', COL.ch2);
    g.fillStyle = COL.txt; g.font = '12px ui-monospace,monospace';
    g.fillText('CH1 ' + P.eng(o.ch1.vdiv, 'V') + '/div' + (v2 ? '   CH2 ' + P.eng(o.ch2.vdiv, 'V') + '/div' : '') + '   ' + P.eng(o.tdiv, 's') + '/div', 8, H - 8);
    // mesures automatiques
    const m1 = P.measure(v1, win), m2 = v2 ? P.measure(v2, win) : null;
    const row = (lab, f1, f2) => '<tr><th>' + lab + '</th><td>' + f1 + '</td>' + (m2 ? '<td>' + f2 + '</td>' : '') + '</tr>';
    const vv = (x) => x == null ? '—' : fr(x, 3) + ' V';
    let h = '<table class="lb-fw"><tr><th>Mesure</th><th style="color:' + COL.ch1 + '">Voie 1</th>' + (m2 ? '<th style="color:' + COL.ch2 + '">Voie 2</th>' : '') + '</tr>';
    h += row('Vpp (crête à crête)', vv(m1.vpp), m2 && vv(m2.vpp)) + row('Vmax', vv(m1.vmax), m2 && vv(m2.vmax)) + row('Vmin', vv(m1.vmin), m2 && vv(m2.vmin)) + row('Valeur moyenne', vv(m1.mean), m2 && vv(m2.mean)) + row('Valeur efficace', vv(m1.rms), m2 && vv(m2.rms));
    h += row('Période', m1.period ? P.eng(m1.period, 's') : '— (moins de 2 périodes)', m2 && (m2.period ? P.eng(m2.period, 's') : '—')) + row('Fréquence', m1.freq ? P.eng(m1.freq, 'Hz') : '—', m2 && (m2.freq ? P.eng(m2.freq, 'Hz') : '—'));
    if (gen.wave === 'pwm' || gen.wave === 'square') h += row('Rapport cyclique', m1.duty != null ? Math.round(m1.duty * 100) + ' %' : '—', m2 && (m2.duty != null ? Math.round(m2.duty * 100) + ' %' : '—'));
    if (m2 && gen.wave === 'sine') { const ps = P.phaseShift(v1, v2, win, gen.f); h += '<tr><th>Déphasage voie 2 / voie 1</th><td colspan="2">' + (ps ? fr(ps.deg, 1) + ' ° (Δt = ' + P.eng(ps.dt, 's') + ')' : '—') + '</td></tr>'; }
    root.querySelector('#meas').innerHTML = h + '</table>';
  }
  function bindScope(root, st, cb) {
    const $ = (s) => root.querySelector(s); const o = st.osc;
    const upd = () => {
      o.ch1.vdiv = +$('#v1').value; o.ch1.pos = +$('#p1').value; o.ch1.ac = $('#ac1').checked;
      o.ch2.vdiv = +$('#v2').value; o.ch2.pos = +$('#p2').value; if ($('#s2')) o.ch2.src = $('#s2').value;
      o.tdiv = +$('#tb').value; o.trig = +$('#tl').value; $('#tlo').textContent = fr(o.trig, 1) + ' V'; cb();
    };
    ['#v1', '#p1', '#ac1', '#v2', '#p2', '#s2', '#tb', '#tl'].forEach((s) => { const e = $(s); if (e) { e.addEventListener('input', upd); e.addEventListener('change', upd); } });
  }
  // banc : générateur + oscilloscope
  function bench(host, st, opts) {
    opts = opts || {};
    host.innerHTML = '<div class="ph-bench">' + genPanel(st, opts) + scopeHTML(st, opts) + '</div>';
    const redraw = () => { drawScope(host, st); if (opts.onChange) opts.onChange(st); };
    bindGen(host, st, () => { if (st.gen.wave === 'pwm' || st.gen.wave === 'square') { /* rien */ } redraw(); });
    bindScope(host, st, () => { if (st.osc.ch2.src !== 'off' && !host.querySelector('.ph-leg i + i')) { bench(host, st, opts); return; } redraw(); });
    drawScope(host, st);
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => drawScope(host, st)); ro.observe(host.querySelector('#scr')); }
  }

  /* ---------------- filtre RC ---------------- */
  const logV = (v, lo, hi) => Math.round(1000 * Math.log(v / lo) / Math.log(hi / lo));
  const linV = (x, lo, hi) => lo * Math.pow(hi / lo, x / 1000);
  function rcBench(host, st, opts) {
    opts = opts || {};
    const rc = st.rc; const dis = opts.lockRc ? ' disabled' : '';
    if (st.osc.ch2.src === 'off') st.osc.ch2.src = 'rc';
    host.innerHTML = '<div class="ph-rc"><section class="lb-panel"><header>Filtre RC' + (opts.lockRc ? '<span class="sp"></span><span class="chip">réglage imposé</span>' : '') + '</header><div class="body">' +
      '<div class="ph-schema" aria-hidden="true">' + schema(rc.kind) + '</div><div class="lb-form">' +
      '<label for="rk">Type</label><select class="lb-in" id="rk"' + dis + '><option value="lp"' + (rc.kind === 'lp' ? ' selected' : '') + '>Passe-bas (sortie aux bornes de C)</option><option value="hp"' + (rc.kind === 'hp' ? ' selected' : '') + '>Passe-haut (sortie aux bornes de R)</option></select>' +
      '<label for="rr">R</label><div class="ph-row"><input type="range" id="rr" min="0" max="1000" value="' + logV(rc.r, 100, 1e6) + '"' + dis + '><input class="lb-in mono" id="rrv" value="' + P.eng(rc.r, 'Ω', 4) + '" style="width:110px"' + dis + ' aria-label="Valeur de R"></div>' +
      '<label for="rc">C</label><div class="ph-row"><input type="range" id="rc" min="0" max="1000" value="' + logV(rc.c, 1e-9, 1e-5) + '"' + dis + '><input class="lb-in mono" id="rcv" value="' + P.eng(rc.c, 'F', 4) + '" style="width:110px"' + dis + ' aria-label="Valeur de C"></div>' +
      '</div><div class="ph-big" id="rcres"></div></div></section>' +
      '<section class="lb-panel"><header>Diagramme de Bode</header><div class="body"><div class="ph-bode" id="bode" role="img" aria-label="Diagramme de Bode : gain et phase en fonction de la fréquence"></div><div id="bres" class="ph-big"></div></div></section></div>' +
      '<div id="rcbench" style="margin-top:12px"></div>';
    const $ = (s) => host.querySelector(s);
    const paint = () => {
      const f = P.fc(rc);
      $('#rcres').innerHTML = '<div><span>fc = 1 / (2πRC)</span><b>' + P.eng(f, 'Hz', 4) + '</b></div><div><span>τ = RC</span><b>' + P.eng(P.tau(rc), 's', 3) + '</b></div>';
      const fg = st.gen.f, h = P.H(rc, fg);
      $('#bres').innerHTML = '<div><span>À f = ' + P.eng(fg, 'Hz', 4) + ' (générateur)</span><b>G = ' + fr(20 * Math.log10(h.mod), 2) + ' dB</b></div><div><span>Vs / Ve</span><b>' + fr(h.mod, 3) + '</b></div><div><span>Déphasage</span><b>' + fr(h.phase, 1) + ' °</b></div>';
      drawBode($('#bode'), rc, fg);
      if (opts.onChange) opts.onChange(st);
    };
    const fromInputs = (src) => {
      if (src === 'rr') rc.r = linV(+$('#rr').value, 100, 1e6), $('#rrv').value = P.eng(rc.r, 'Ω', 4);
      if (src === 'rc') rc.c = linV(+$('#rc').value, 1e-9, 1e-5), $('#rcv').value = P.eng(rc.c, 'F', 4);
      if (src === 'rrv') { const v = X.parseQty($('#rrv').value); if (v > 0) { rc.r = v; $('#rr').value = logV(v, 100, 1e6); } }
      if (src === 'rcv') { const v = X.parseQty($('#rcv').value); if (v > 0) { rc.c = v; $('#rc').value = logV(v, 1e-9, 1e-5); } }
      if (src === 'rk') { rc.kind = $('#rk').value; $('.ph-schema').innerHTML = schema(rc.kind); }
      paint(); drawScope($('#rcbench'), st);
    };
    for (const id of ['rr', 'rc', 'rk']) $('#' + id).addEventListener('input', () => fromInputs(id));
    for (const id of ['rrv', 'rcv']) $('#' + id).addEventListener('change', () => fromInputs(id));
    bench($('#rcbench'), st, { onChange: () => paint(), lock: opts.lockGen });
    paint();
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => drawBode($('#bode'), rc, st.gen.f)); ro.observe($('#bode')); }
  }
  function schema(kind) {
    const lp = kind !== 'hp';
    return '<svg viewBox="0 0 240 90" width="100%" height="90"><g stroke="currentColor" stroke-width="2" fill="none"><path d="M10 20h40"/>' +
      (lp ? '<rect x="50" y="12" width="50" height="16"/><path d="M100 20h80M150 20v18M136 38h28M136 46h28M150 46v24M10 70h220M180 20v0"/>' : '<path d="M50 6v28M58 6v28"/><path d="M58 20h122M150 20v12"/><rect x="142" y="32" width="16" height="30"/><path d="M150 62v8M10 70h220"/>') +
      '</g><g font-size="12" fill="currentColor"><text x="4" y="14">Ve</text><text x="186" y="14">Vs</text><text x="' + (lp ? 66 : 44) + '" y="' + (lp ? 46 : 48) + '">' + (lp ? 'R' : 'C') + '</text><text x="' + (lp ? 168 : 164) + '" y="' + (lp ? 46 : 52) + '">' + (lp ? 'C' : 'R') + '</text></g><path d="M200 20v50" stroke="currentColor" stroke-dasharray="3 3"/></svg>';
  }
  function drawBode(el, rc, fg) {
    if (!el) return; const { g, W, H } = canvas(el, 640, 420);
    const f0 = 1, f1 = 1e6, lx = (f) => 46 + (W - 56) * Math.log10(f / f0) / Math.log10(f1 / f0);
    const hG = H * 0.55, hP = H - hG;
    const yG = (db) => 10 + (hG - 26) * (-db) / 60, yP = (ph) => hG + 10 + (hP - 30) * (90 - ph) / 180;
    g.fillStyle = '#121417'; g.fillRect(0, 0, W, H); g.font = '11px ui-monospace,monospace';
    for (let e = 0; e <= 6; e++) { const x = lx(Math.pow(10, e)); g.strokeStyle = 'rgba(148,163,184,.25)'; g.beginPath(); g.moveTo(x, 6); g.lineTo(x, H - 18); g.stroke(); g.fillStyle = '#94a3b8'; g.fillText(['1', '10', '100', '1k', '10k', '100k', '1M'][e] + 'Hz', x - 12, H - 5); for (let k = 2; k < 10 && e < 6; k++) { const xx = lx(k * Math.pow(10, e)); g.strokeStyle = 'rgba(148,163,184,.08)'; g.beginPath(); g.moveTo(xx, 6); g.lineTo(xx, H - 18); g.stroke(); } }
    for (const db of [0, -20, -40, -60]) { const y = yG(db); g.strokeStyle = 'rgba(148,163,184,.22)'; g.beginPath(); g.moveTo(46, y); g.lineTo(W - 10, y); g.stroke(); g.fillStyle = '#94a3b8'; g.fillText(db + ' dB', 2, y + 4); }
    for (const ph of [90, 45, 0, -45, -90]) { const y = yP(ph); g.strokeStyle = 'rgba(148,163,184,.18)'; g.beginPath(); g.moveTo(46, y); g.lineTo(W - 10, y); g.stroke(); g.fillStyle = '#94a3b8'; g.fillText(ph + '°', 8, y + 4); }
    const N = 300;
    g.strokeStyle = '#facc15'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= N; i++) { const f = f0 * Math.pow(f1 / f0, i / N); const y = Math.max(4, Math.min(hG - 8, yG(P.gainDb(rc, f)))); if (i) g.lineTo(lx(f), y); else g.moveTo(lx(f), y); } g.stroke();
    g.strokeStyle = '#22d3ee'; g.beginPath(); for (let i = 0; i <= N; i++) { const f = f0 * Math.pow(f1 / f0, i / N); const y = yP(P.H(rc, f).phase); if (i) g.lineTo(lx(f), y); else g.moveTo(lx(f), y); } g.stroke(); g.lineWidth = 1;
    const fc = P.fc(rc);
    if (fc > f0 && fc < f1) { g.strokeStyle = '#f472b6'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(lx(fc), 6); g.lineTo(lx(fc), H - 18); g.stroke(); g.setLineDash([]); g.fillStyle = '#f472b6'; g.fillText('fc', lx(fc) + 4, 18); g.beginPath(); g.arc(lx(fc), yG(-3), 4, 0, 7); g.fill(); }
    if (fg > f0 && fg < f1) { g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(lx(fg), Math.max(4, Math.min(hG - 8, yG(P.gainDb(rc, fg)))), 5, 0, 7); g.fill(); g.beginPath(); g.arc(lx(fg), yP(P.H(rc, fg).phase), 5, 0, 7); g.fill(); g.fillText('f générateur', lx(fg) + 6, hG - 12); }
    g.fillStyle = '#facc15'; g.fillText('Gain (dB)', W - 80, 18); g.fillStyle = '#22d3ee'; g.fillText('Phase (°)', W - 80, hG + 22);
  }

  /* ---------------- bilans de liaison ---------------- */
  const SL = (id, label, v, min, max, step, unit) => '<label for="' + id + '">' + label + '</label><div class="ph-row"><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '"><input class="lb-in mono" id="' + id + 'v" type="number" step="' + step + '" value="' + v + '" style="width:90px" aria-label="' + esc(label) + '"><span class="muted small">' + unit + '</span></div>';
  function linkBench(host, st, opts) {
    opts = opts || {}; const only = opts.only;
    const r = st.radio, fb = st.fiber;
    let h = '<div class="ph-link">';
    if (only !== 'fiber') h += '<section class="lb-panel"><header>Liaison radio (espace libre)</header><div class="body"><div class="lb-form">' +
      '<label for="rf">Fréquence</label><select class="lb-in" id="rf">' + [[433, '433 MHz (ISM)'], [868, '868 MHz (LoRa, Sigfox)'], [2400, '2,4 GHz (Wi-Fi, Bluetooth, Zigbee)'], [5500, '5,5 GHz (Wi-Fi 5)']].map(([k, l]) => '<option value="' + k + '"' + (r.f === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      SL('rptx', 'Puissance émise', r.ptx, -10, 30, 0.5, 'dBm') + SL('rgtx', 'Gain antenne émission', r.gtx, 0, 24, 0.05, 'dBi') + SL('rgrx', 'Gain antenne réception', r.grx, 0, 24, 0.05, 'dBi') +
      SL('rltx', 'Pertes câble émission', r.ltx, 0, 10, 0.5, 'dB') + SL('rlrx', 'Pertes câble réception', r.lrx, 0, 10, 0.5, 'dB') + SL('rd', 'Distance', r.d, 1, 200000, 1, 'm') + SL('rs', 'Sensibilité du récepteur', r.sens, -150, -40, 1, 'dBm') + SL('rm', 'Marge souhaitée', r.margin, 0, 40, 1, 'dB') +
      '</div><div class="ph-big" id="rres"></div><div class="ph-bars" id="rbars"></div></div></section>';
    if (only !== 'radio') h += '<section class="lb-panel"><header>Liaison fibre optique</header><div class="body"><div class="lb-form">' +
      '<label for="fl">Longueur d’onde</label><select class="lb-in" id="fl">' + [[850, '850 nm (multimode, 3 dB/km)'], [1310, '1310 nm (monomode, 0,35 dB/km)'], [1550, '1550 nm (monomode, 0,25 dB/km)']].map(([k, l]) => '<option value="' + k + '"' + (fb.lambda === k ? ' selected' : '') + '>' + l + '</option>').join('') + '</select>' +
      SL('fatt', 'Atténuation linéique', fb.att, 0.1, 5, 0.01, 'dB/km') + SL('fptx', 'Puissance émise', fb.ptx, -20, 10, 0.5, 'dBm') + SL('flen', 'Longueur', fb.len, 0, 120, 0.1, 'km') +
      SL('fnc', 'Connecteurs', fb.nc, 0, 12, 1, '') + SL('flc', 'Perte par connecteur', fb.lc, 0, 2, 0.05, 'dB') + SL('fns', 'Épissures', fb.ns, 0, 20, 1, '') + SL('fls', 'Perte par épissure', fb.ls, 0, 1, 0.01, 'dB') +
      SL('fs', 'Sensibilité du récepteur', fb.sens, -45, -5, 0.5, 'dBm') + SL('fm', 'Marge souhaitée', fb.margin, 0, 10, 0.5, 'dB') +
      '</div><div class="ph-big" id="fres"></div><div class="ph-bars" id="fbars"></div></div></section>';
    host.innerHTML = h + '</div>';
    const $ = (s) => host.querySelector(s);
    const MAP = { rptx: [r, 'ptx'], rgtx: [r, 'gtx'], rgrx: [r, 'grx'], rltx: [r, 'ltx'], rlrx: [r, 'lrx'], rd: [r, 'd'], rs: [r, 'sens'], rm: [r, 'margin'], fatt: [fb, 'att'], fptx: [fb, 'ptx'], flen: [fb, 'len'], fnc: [fb, 'nc'], flc: [fb, 'lc'], fns: [fb, 'ns'], fls: [fb, 'ls'], fs: [fb, 'sens'], fm: [fb, 'margin'] };
    const bars = (el, steps) => { const lo = Math.min(...steps.map((s) => s[1])) - 5, hi = Math.max(...steps.map((s) => s[1])) + 5; el.innerHTML = steps.map(([lab, v, cls]) => '<div class="' + (cls || '') + '"><span>' + esc(lab) + '</span><i style="--w:' + Math.max(2, 100 * (v - lo) / (hi - lo)).toFixed(1) + '%"></i><b>' + fr(v, 1) + ' dBm</b></div>').join(''); };
    const paint = () => {
      if ($('#rres')) {
        const x = P.radio(r);
        $('#rres').innerHTML = '<div><span>Pertes en espace libre</span><b>' + fr(x.fspl, 2) + ' dB</b></div><div><span>Puissance reçue</span><b>' + fr(x.prx, 2) + ' dBm</b></div><div class="' + (x.margin >= r.margin ? 'ok' : x.margin >= 0 ? 'warn' : 'ko') + '"><span>Marge</span><b>' + fr(x.margin, 2) + ' dB</b></div><div><span>Portée max (marge ' + r.margin + ' dB)</span><b>' + P.eng(x.dmaxMargin, 'm', 3) + '</b></div><div><span>PIRE</span><b>' + fr(x.eirp, 1) + ' dBm</b></div>';
        bars($('#rbars'), [['Émetteur', r.ptx], ['Après câble + antenne', r.ptx - r.ltx + r.gtx], ['Après l’espace libre', r.ptx - r.ltx + r.gtx - x.fspl], ['Reçu (antenne + câble)', x.prx, 'rx'], ['Sensibilité', r.sens, 'sens']]);
      }
      if ($('#fres')) {
        const x = P.optical(fb);
        $('#fres').innerHTML = '<div><span>Pertes fibre / connecteurs / épissures</span><b>' + fr(x.fiber, 2) + ' + ' + fr(x.conn, 2) + ' + ' + fr(x.splices, 2) + ' dB</b></div><div><span>Pertes totales</span><b>' + fr(x.total, 2) + ' dB</b></div><div><span>Puissance reçue</span><b>' + fr(x.prx, 2) + ' dBm</b></div><div class="' + (x.margin >= fb.margin ? 'ok' : x.margin >= 0 ? 'warn' : 'ko') + '"><span>Marge</span><b>' + fr(x.margin, 2) + ' dB</b></div><div><span>Longueur max (marge ' + fb.margin + ' dB)</span><b>' + fr(x.lmaxMargin, 1) + ' km</b></div>';
        bars($('#fbars'), [['Émetteur', fb.ptx], ['Après les connecteurs', fb.ptx - x.conn], ['Après les épissures', fb.ptx - x.conn - x.splices], ['Reçu', x.prx, 'rx'], ['Sensibilité', fb.sens, 'sens']]);
      }
      if (opts.onChange) opts.onChange(st);
    };
    for (const id in MAP) {
      const s = $('#' + id); if (!s) continue; const n = $('#' + id + 'v'); const [obj, k] = MAP[id];
      s.addEventListener('input', () => { obj[k] = +s.value; n.value = s.value; paint(); });
      n.addEventListener('change', () => { const v = +n.value; if (!isNaN(v)) { obj[k] = v; s.value = v; paint(); } });
    }
    if ($('#rf')) $('#rf').addEventListener('change', () => { r.f = +$('#rf').value; paint(); });
    if ($('#fl')) $('#fl').addEventListener('change', () => { fb.lambda = +$('#fl').value; fb.att = P.FIBER[fb.lambda]; $('#fatt').value = fb.att; $('#fattv').value = fb.att; paint(); });
    paint();
  }

  /* ---------------- exercices ---------------- */
  function exercise(x) {
    const key = 'phys:' + x.id; const xp = { 1: 20, 2: 35, 3: 50 }[x.lvl];
    const st = merge(DEF, merge(x.start || {}, x.scenario && x.scenario.gen ? { gen: x.scenario.gen } : {}));
    if (x.scenario && x.scenario.rc && x.tool === 'rc' && x.id === 'rc-bode') st.rc = Object.assign({}, x.scenario.rc);
    const saved = L.store.get(key, {}); let checked = null, sol = false;
    let h = L.head(x.title, [['Physique', '#labo/phys']], API.lvlChip(x.lvl));
    h += '<section class="lb-panel"><header>Consignes</header><div class="body"><div class="rt">' + API.md(x.brief) + '</div><div id="pq"></div></div></section><div id="phhost" style="margin-top:12px"></div>';
    API.setView(h, x.title);
    const host = document.getElementById('phhost');
    if (x.tool === 'oscillo') bench(host, st, { hide: x.hideGen, lock: x.lockGen });
    else if (x.tool === 'rc') rcBench(host, st, { lockRc: x.id === 'rc-bode' });
    else linkBench(host, st, { only: x.tool });
    function paint() {
      const box = document.getElementById('pq'); if (!box) return;
      let q = '';
      const nChk = (x.checks || []).length;
      if (nChk) q += '<h4 style="margin:12px 0 4px">Réglages à obtenir</h4>' + x.checks.map((c, i) => { const r = checked && checked.res[i]; return '<div class="lb-check' + (r ? (r.ok ? ' ok' : ' ko') : '') + '"><span class="st"></span><div>' + esc(c[0]) + (r && !r.ok && r.why ? '<div class="why">' + esc(r.why) + '</div>' : '') + '</div></div>'; }).join('');
      q += '<h4 style="margin:12px 0 4px">Réponses</h4><div class="ph-qs">' + x.qs.map((qq, i) => { const r = checked && checked.res[nChk + i]; return '<label class="' + (r ? (r.ok ? 'ok' : 'ko') : '') + '"><span>' + esc(qq.q) + '</span><input class="lb-in mono" data-q="' + i + '" value="' + esc(saved[i] || '') + '" placeholder="' + (qq.unit ? 'en ' + qq.unit : 'nombre') + '" spellcheck="false" autocomplete="off">' + (r && !r.ok && r.why ? '<small class="why">' + esc(r.why) + '</small>' : '') + (sol ? '<small class="ok">Réponse : ' + esc(X.model(qq, x)) + '</small>' : '') + '</label>'; }).join('') + '</div>';
      q += '<p class="io-actions"><button type="button" class="lb-btn pri" id="pchk">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="phint">' + ico('bulb', 'sm') + 'Indices</button><button type="button" class="lb-btn" id="psol"' + (checked ? '' : ' disabled title="Disponible après une vérification"') + '>' + ico('eye', 'sm') + 'Correction</button></p>';
      if (box.dataset.h) q += '<div class="call tip"><p>' + x.hints.map(esc).join('<br>') + '</p></div>';
      if (sol || (checked && checked.ok)) q += '<div class="call"><p>' + esc(x.explain) + '</p></div>';
      box.innerHTML = q;
      box.oninput = (e) => { const i = e.target.getAttribute('data-q'); if (i != null) { saved[i] = e.target.value; L.store.set(key, saved); } };
      document.getElementById('pchk').onclick = () => { checked = X.grade(x, st, saved); L.result(key, x.title, checked.ok, xp, '#labo/phys/ex/' + x.id); if (!checked.ok) API.toast(checked.res.filter((r) => r.ok).length + '/' + checked.res.length + ' critères validés'); paint(); };
      document.getElementById('phint').onclick = () => { box.dataset.h = box.dataset.h ? '' : '1'; paint(); };
      document.getElementById('psol').onclick = () => { sol = !sol; paint(); };
    }
    paint();
  }
})();
