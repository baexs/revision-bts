/* =====================================================================
   Générateur infini d'exercices aléatoires corrigés.
   Chaque générateur renvoie { q, fields:[{k,label,unit,tol,type}], ans:{}, corr }.
   Le cœur (GenCore) est testable sous Node.
   ===================================================================== */
(function (root) {
  'use strict';
  const A = root.NetAddr || (typeof require === 'function' ? require('./net/addr.js') : null);
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = (t) => t[rnd(0, t.length - 1)];
  const fr = (x, d) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d == null ? 3 : d });
  const n2 = (n) => A.n2ip(n);

  const GEN = {
    masque: { label: 'Masques et CIDR', make() {
      const len = rnd(8, 30); const m = A.len2mask(len);
      if (Math.random() < 0.5) return { q: 'Écrire le masque **/' + len + '** en notation décimale pointée, et donner le nombre d’adresses utilisables.',
        fields: [{ k: 'mask', label: 'Masque', type: 'ip' }, { k: 'h', label: 'Hôtes utilisables', tol: 0 }],
        ans: { mask: n2(m), h: Math.pow(2, 32 - len) - 2 },
        corr: '/' + len + ' = ' + len + ' bits à 1 : **' + A.ipBin(m) + '** → **' + n2(m) + '**.\nHôtes : 2^(32 − ' + len + ') − 2 = 2^' + (32 - len) + ' − 2 = **' + (Math.pow(2, 32 - len) - 2) + '**.' };
      return { q: 'Quel est le préfixe CIDR (/n) du masque **' + n2(m) + '** ? Combien d’adresses utilisables ?',
        fields: [{ k: 'len', label: 'Préfixe (/n)', tol: 0 }, { k: 'h', label: 'Hôtes utilisables', tol: 0 }],
        ans: { len, h: Math.pow(2, 32 - len) - 2 },
        corr: n2(m) + ' en binaire : **' + A.ipBin(m) + '** → ' + len + ' bits à 1 → **/' + len + '**.\nHôtes : 2^' + (32 - len) + ' − 2 = **' + (Math.pow(2, 32 - len) - 2) + '**.' };
    } },
    sousreseau: { label: 'Sous-réseaux', make() {
      const len = pick([20, 22, 24, 25, 26, 27, 28, 29, 30]);
      const base = pick([[192, 168, rnd(0, 255)], [172, rnd(16, 31), rnd(0, 255)], [10, rnd(0, 255), rnd(0, 255)]]);
      const ip = ((base[0] << 24) >>> 0) + (base[1] << 16) + (base[2] << 8) + rnd(1, 254);
      const net = A.net(ip, len), bc = A.bcast(ip, len);
      return { q: 'Une machine a l’adresse **' + n2(ip) + '/' + len + '**. Donner l’adresse du réseau, l’adresse de diffusion, la première et la dernière adresse utilisables.',
        fields: [{ k: 'net', label: 'Réseau', type: 'ip' }, { k: 'bc', label: 'Diffusion', type: 'ip' }, { k: 'first', label: 'Première', type: 'ip' }, { k: 'last', label: 'Dernière', type: 'ip' }],
        ans: { net: n2(net), bc: n2(bc), first: n2(net + 1), last: n2(bc - 1) },
        corr: 'Masque /' + len + ' = ' + n2(A.len2mask(len)) + '. Taille d’un bloc : 2^' + (32 - len) + ' = ' + Math.pow(2, 32 - len) + ' adresses.\nIP : ' + A.ipBin(ip) + '\nRéseau = IP ET masque → **' + n2(net) + '** ; diffusion = bits d’hôte à 1 → **' + n2(bc) + '**.\nPlage : **' + n2(net + 1) + '** → **' + n2(bc - 1) + '** (' + (Math.pow(2, 32 - len) - 2) + ' hôtes).' };
    } },
    conversion: { label: 'Conversions bin / hexa / déc', make() {
      const n = rnd(1, 255); const kind = rnd(0, 2);
      if (kind === 0) return { q: 'Convertir **' + n + '** (décimal) en binaire sur 8 bits et en hexadécimal.', fields: [{ k: 'b', label: 'Binaire (8 bits)', type: 'bin' }, { k: 'h', label: 'Hexadécimal', type: 'hex' }], ans: { b: n.toString(2).padStart(8, '0'), h: n.toString(16).toUpperCase() },
        corr: corrBin(n) };
      if (kind === 1) return { q: 'Convertir **0x' + n.toString(16).toUpperCase().padStart(2, '0') + '** en décimal et en binaire (8 bits).', fields: [{ k: 'd', label: 'Décimal', tol: 0 }, { k: 'b', label: 'Binaire (8 bits)', type: 'bin' }], ans: { d: n, b: n.toString(2).padStart(8, '0') }, corr: corrBin(n) };
      return { q: 'Convertir **' + n.toString(2).padStart(8, '0') + '** (binaire) en décimal et en hexadécimal.', fields: [{ k: 'd', label: 'Décimal', tol: 0 }, { k: 'h', label: 'Hexadécimal', type: 'hex' }], ans: { d: n, h: n.toString(16).toUpperCase() }, corr: corrBin(n) };
    } },
    db: { label: 'Décibels (dB, dBm)', make() {
      const k = rnd(0, 2);
      if (k === 0) { const mw = pick([0.1, 0.5, 1, 2, 10, 25, 50, 100, 200, 1000]); const dbm = 10 * Math.log10(mw);
        return { q: 'Un émetteur Wi-Fi délivre **' + fr(mw) + ' mW**. Exprimer cette puissance en dBm.', fields: [{ k: 'x', label: 'Puissance', unit: 'dBm', tol: 0.1 }], ans: { x: dbm }, corr: 'P(dBm) = 10 × log₁₀(P en mW) = 10 × log₁₀(' + fr(mw) + ') = **' + fr(dbm, 2) + ' dBm**.' }; }
      if (k === 1) { const dbm = pick([-20, -10, 0, 3, 10, 13, 17, 20, 23, 30]); const mw = Math.pow(10, dbm / 10);
        return { q: 'Convertir **' + dbm + ' dBm** en milliwatts.', fields: [{ k: 'x', label: 'Puissance', unit: 'mW', tol: Math.max(0.01, mw * 0.02) }], ans: { x: mw }, corr: 'P(mW) = 10^(P(dBm)/10) = 10^(' + dbm + '/10) = **' + fr(mw, 3) + ' mW**. Repère : +3 dB ≈ ×2, +10 dB = ×10.' }; }
      const ptx = rnd(10, 20), g1 = rnd(0, 6), g2 = rnd(0, 6), loss = rnd(60, 100);
      const prx = ptx + g1 + g2 - loss;
      return { q: 'Bilan de liaison : puissance émise **' + ptx + ' dBm**, gains d’antennes **' + g1 + ' dBi** et **' + g2 + ' dBi**, pertes totales **' + loss + ' dB**. Puissance reçue ?', fields: [{ k: 'x', label: 'Puissance reçue', unit: 'dBm', tol: 0.05 }], ans: { x: prx }, corr: 'En décibels, on additionne gains et on soustrait pertes : ' + ptx + ' + ' + g1 + ' + ' + g2 + ' − ' + loss + ' = **' + prx + ' dBm**.' };
    } },
    can: { label: 'Conversion analogique-numérique', make() {
      const n = pick([8, 10, 12, 16]); const vref = pick([3.3, 5]); const q = vref / Math.pow(2, n); const v = Math.round(Math.random() * vref * 1000) / 1000;
      const code = Math.min(Math.pow(2, n) - 1, Math.floor(v / q));
      return { q: 'Un CAN **' + n + ' bits**, tension de référence **' + vref + ' V**, mesure **' + fr(v) + ' V**. Calculer le quantum (en mV) et le code numérique obtenu.',
        fields: [{ k: 'q', label: 'Quantum', unit: 'mV', tol: 0.01 }, { k: 'c', label: 'Code (décimal)', tol: 1 }], ans: { q: q * 1000, c: code },
        corr: 'q = Vref / 2ⁿ = ' + vref + ' / ' + Math.pow(2, n) + ' = **' + fr(q * 1000, 3) + ' mV**.\nCode = partie entière de V / q = ' + fr(v) + ' / ' + fr(q, 6) + ' = **' + code + '** (0x' + code.toString(16).toUpperCase() + ').' };
    } },
    serie: { label: 'Temps de transmission série', make() {
      const baud = pick([1200, 2400, 9600, 19200, 38400, 57600, 115200]); const cfg = pick([['8N1', 8, 0, 1], ['8E1', 8, 1, 1], ['7E1', 7, 1, 1], ['8N2', 8, 0, 2]]);
      const bits = 1 + cfg[1] + cfg[2] + cfg[3]; const nchar = pick([8, 10, 12, 20, 64, 100]);
      const t = nchar * bits / baud * 1000;
      return { q: 'Liaison série **' + baud + ' bauds**, format **' + cfg[0] + '**. Combien de bits par caractère ? Durée de transmission d’une trame de **' + nchar + ' octets** (en ms) ?',
        fields: [{ k: 'b', label: 'Bits par caractère', tol: 0 }, { k: 't', label: 'Durée', unit: 'ms', tol: Math.max(0.05, t * 0.01) }], ans: { b: bits, t },
        corr: cfg[0] + ' = 1 bit de start + ' + cfg[1] + ' bits de données + ' + (cfg[2] ? '1 bit de parité' : 'pas de parité') + ' + ' + cfg[3] + ' bit(s) de stop = **' + bits + ' bits**.\nDurée = ' + nchar + ' × ' + bits + ' / ' + baud + ' = **' + fr(t, 3) + ' ms**.' };
    } },
  };
  function corrBin(n) {
    const b = n.toString(2).padStart(8, '0');
    return 'Poids des bits : 128 64 32 16 8 4 2 1.\n' + n + ' = ' + [128, 64, 32, 16, 8, 4, 2, 1].filter((p) => n & p).join(' + ') + ' → **' + b + '**.\nPar quartets : ' + b.slice(0, 4) + ' = ' + parseInt(b.slice(0, 4), 2).toString(16).toUpperCase() + ', ' + b.slice(4) + ' = ' + parseInt(b.slice(4), 2).toString(16).toUpperCase() + ' → **0x' + n.toString(16).toUpperCase().padStart(2, '0') + '**.';
  }
  function checkField(f, given, expected) {
    const g = String(given || '').trim().replace(',', '.');
    if (f.type === 'ip') return g === expected;
    if (f.type === 'bin') return g.replace(/\s/g, '').padStart(8, '0') === expected;
    if (f.type === 'hex') return g.replace(/^0x/i, '').toUpperCase().replace(/^0+(?=.)/, '') === expected.replace(/^0+(?=.)/, '');
    const v = parseFloat(g); if (isNaN(v)) return false;
    return Math.abs(v - expected) <= (f.tol || 0) + 1e-9;
  }
  const CORE = { GEN, checkField };
  if (typeof module === 'object' && module.exports && !root.LAB) { module.exports = CORE; return; }
  root.GenCore = CORE;

  /* ============================== interface ============================== */
  const L = root.LAB; if (!L) return;
  const API = L.API, esc = API.esc, ico = API.ico;
  let cur = null;
  L.mods.gen = { render(args) { const k = GEN[args[1]] ? args[1] : 'masque'; show(k); } };
  function show(kind) {
    cur = { kind, ex: GEN[kind].make(), done: false };
    const st = L.store.get('gen:stats', {}); const s = st[kind] || { ok: 0, n: 0 };
    let h = L.head('Générateur : ' + GEN[kind].label, [['Générateur']]);
    h += '<div class="seg" style="margin-bottom:14px">' + Object.keys(GEN).map((k) => '<a href="#labo/gen/' + k + '" class="' + (k === kind ? 'on' : '') + '">' + GEN[k].label + '</a>').join('') + '</div>';
    h += '<section class="card lb-gen"><div class="lb-status">Série : ' + s.ok + ' réussi(s) sur ' + s.n + '</div><div class="q rt">' + API.md(cur.ex.q) + '</div><div class="fields">' +
      cur.ex.fields.map((f) => '<label for="g_' + f.k + '">' + esc(f.label) + '</label><span><input class="lb-in mono" id="g_' + f.k + '" autocomplete="off" inputmode="' + (f.type === 'ip' ? 'decimal' : f.type ? 'text' : 'decimal') + '" style="width:200px"> ' + esc(f.unit || '') + '</span>').join('') + '</div>' +
      '<p style="margin-top:14px;display:flex;gap:8px"><button type="button" class="lb-btn pri" id="gok">' + ico('check', 'sm') + 'Vérifier</button><button type="button" class="lb-btn" id="gnext">' + ico('arrow', 'sm') + 'Nouvel exercice</button></p><div class="res" id="gres"></div></section>';
    API.setView(h, 'Générateur');
    document.getElementById('gok').onclick = verify;
    document.getElementById('gnext').onclick = () => show(kind);
    document.querySelectorAll('.lb-gen input').forEach((i) => i.onkeydown = (e) => { if (e.key === 'Enter') { if (cur.done) show(kind); else verify(); } });
    const first = document.querySelector('.lb-gen input'); if (first) first.focus();
  }
  function verify() {
    if (cur.done) return;
    const ex = cur.ex; let all = true; const rows = [];
    for (const f of ex.fields) {
      const v = document.getElementById('g_' + f.k).value; const ok = checkField(f, v, ex.ans[f.k]); all = all && ok;
      document.getElementById('g_' + f.k).style.borderColor = ok ? 'var(--ok)' : 'var(--bad)';
      const exp = typeof ex.ans[f.k] === 'number' ? fr(ex.ans[f.k], 3) : ex.ans[f.k];
      rows.push((ok ? '✔ ' : '✖ ') + f.label + ' : ' + (ok ? 'juste' : 'attendu ' + exp + (f.unit ? ' ' + f.unit : '')));
    }
    cur.done = true;
    const st = L.store.get('gen:stats', {}); const s = st[cur.kind] || (st[cur.kind] = { ok: 0, n: 0 }); s.n++; if (all) s.ok++; L.store.set('gen:stats', st);
    if (all) { API.S.lab.gen = (API.S.lab.gen || 0) + 1; API.addXP(3, document.getElementById('gok')); API.checkBadges(); }
    document.getElementById('gres').innerHTML = '<div class="call ' + (all ? 'tip' : 'warn') + '"><p>' + rows.map(esc).join('<br>') + '</p></div><div class="call"><p><b>Correction</b></p><div class="rt">' + API.md(ex.corr) + '</div></div>';
  }
})(typeof window !== 'undefined' ? window : globalThis);
