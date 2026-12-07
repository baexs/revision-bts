/* =====================================================================
   Outils du labo : calculateur IP / VLSM, décodeur de trames, constructeur
   Modbus (CRC), conversions et interrupteurs DIP.
   Le cœur de calcul (ToolsCore) est testable sous Node.
   ===================================================================== */
(function (root) {
  'use strict';
  const A = root.NetAddr || (typeof require === 'function' ? require('./net/addr.js') : null);

  /* ============================== calculs ============================== */
  function subnet(ipStr, prefix) {
    const ip = A.ip2n(ipStr); const len = +prefix;
    if (ip === null || !(len >= 0 && len <= 32)) return null;
    const mask = A.len2mask(len), net = A.net(ip, len), bc = A.bcast(ip, len);
    const hosts = len >= 31 ? (len === 32 ? 1 : 2) : Math.pow(2, 32 - len) - 2;
    return { ip, len, mask, wild: (~mask) >>> 0, net, bc, first: len >= 31 ? net : net + 1, last: len >= 31 ? bc : bc - 1, hosts, cls: A.cls(ip), priv: A.isPrivate(ip) };
  }
  // VLSM : besoins [{nom, hotes}] dans base/len → plan trié du plus grand au plus petit
  function vlsm(baseStr, baseLen, needs) {
    const base = A.ip2n(baseStr); if (base === null) return { err: 'Adresse de base invalide' };
    const start = A.net(base, baseLen), end = A.bcast(base, baseLen);
    const sorted = needs.map((n, i) => Object.assign({ i }, n)).sort((a, b) => b.hotes - a.hotes);
    let cur = start; const out = [];
    for (const n of sorted) {
      let len = 32; while (len > 0 && Math.pow(2, 32 - len) - 2 < n.hotes) len--;
      if (n.hotes <= 2 && n.hotes > 0) len = Math.min(len, 30);
      const size = Math.pow(2, 32 - len);
      cur = Math.ceil(cur / size) * size;                     // alignement sur la taille du bloc
      if (cur + size - 1 > end) return { err: 'Plus assez d’adresses pour « ' + n.nom + ' » (' + n.hotes + ' hôtes) dans ' + baseStr + '/' + baseLen, plan: out };
      out.push({ nom: n.nom, hotes: n.hotes, len, size, net: cur, first: cur + 1, last: cur + size - 2, bc: cur + size - 1, dispo: size - 2, perdues: size - 2 - n.hotes });
      cur += size;
    }
    return { plan: out, used: cur - start, total: end - start + 1 };
  }
  function crc16(bytes) {
    let crc = 0xffff; const steps = [];
    for (const b of bytes) {
      crc ^= b; const s = { byte: b, after: [] };
      for (let i = 0; i < 8; i++) { const lsb = crc & 1; crc >>= 1; if (lsb) crc ^= 0xa001; s.after.push(crc); }
      steps.push(s);
    }
    return { crc, lo: crc & 255, hi: crc >> 8, steps };
  }
  const hex2 = (n) => n.toString(16).toUpperCase().padStart(2, '0');
  function parseHex(s) {
    const clean = String(s).replace(/0x/gi, '').replace(/[^0-9a-fA-F]/g, '');
    if (clean.length % 2) return null;
    const out = []; for (let i = 0; i < clean.length; i += 2) out.push(parseInt(clean.slice(i, i + 2), 16)); return out;
  }
  const FN = { 1: 'Read Coils', 2: 'Read Discrete Inputs', 3: 'Read Holding Registers', 4: 'Read Input Registers', 5: 'Write Single Coil', 6: 'Write Single Register', 15: 'Write Multiple Coils', 16: 'Write Multiple Registers' };
  const EXC = { 1: 'fonction illégale', 2: 'adresse de donnée illégale', 3: 'valeur illégale', 4: 'défaillance de l’esclave', 6: 'esclave occupé' };
  // PDU Modbus (après adresse ou MBAP) : on essaie requête puis réponse
  function modbusPdu(b, off, fields, color, asResp) {
    const f = b[off]; if (f == null) return;
    if (f & 0x80) { fields.push([off, 1, 'Code fonction', hex2(f) + ' = exception sur la fonction ' + (f & 0x7f), color]); if (b[off + 1] != null) fields.push([off + 1, 1, 'Code d’exception', b[off + 1] + ' (' + (EXC[b[off + 1]] || '?') + ')', color]); return; }
    fields.push([off, 1, 'Code fonction', f + ' (0x' + hex2(f) + ') ' + (FN[f] || 'inconnu'), color]);
    const rest = b.length - off - 1;
    const w = (i) => (b[i] << 8) | b[i + 1];
    if ([1, 2, 3, 4].includes(f) && (asResp || rest === b[off + 1] + 1) && rest !== 4) {
      const n = b[off + 1]; fields.push([off + 1, 1, 'Nombre d’octets', n, color]);
      if (f >= 3) for (let i = 0; i < n / 2; i++) fields.push([off + 2 + 2 * i, 2, 'Registre ' + (i + 1), w(off + 2 + 2 * i) + ' (0x' + hex2(b[off + 2 + 2 * i]) + hex2(b[off + 3 + 2 * i]) + ')', color]);
      else fields.push([off + 2, n, 'Bits (état)', b.slice(off + 2, off + 2 + n).map((x) => x.toString(2).padStart(8, '0')).join(' ') + ' (bit 0 = premier élément, à droite)', color]);
      return;
    }
    if ([1, 2, 3, 4, 5, 6].includes(f)) {
      fields.push([off + 1, 2, f === 5 || f === 6 ? 'Adresse' : 'Adresse de départ', w(off + 1) + ' (0x' + hex2(b[off + 1]) + hex2(b[off + 2]) + ')' + (f === 3 ? ' → registre 4' + String(w(off + 1) + 1).padStart(4, '0') : ''), color]);
      if (f === 5) fields.push([off + 3, 2, 'Valeur', w(off + 3) === 0xff00 ? 'FF00 = ON' : w(off + 3) === 0 ? '0000 = OFF' : 'invalide', color]);
      else fields.push([off + 3, 2, f === 6 ? 'Valeur' : 'Quantité', w(off + 3), color]);
      return;
    }
    if (f === 15 || f === 16) {
      fields.push([off + 1, 2, 'Adresse de départ', w(off + 1), color]); fields.push([off + 3, 2, 'Quantité', w(off + 3), color]);
      if (rest > 4) { fields.push([off + 5, 1, 'Nombre d’octets', b[off + 5], color]); for (let i = 0; i < b[off + 5] / 2 && f === 16; i++) fields.push([off + 6 + 2 * i, 2, 'Valeur ' + (i + 1), w(off + 6 + 2 * i), color]); }
    }
  }
  const PROTO = { 1: 'ICMP', 6: 'TCP', 17: 'UDP' };
  const PORTN = { 20: 'FTP-data', 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 53: 'DNS', 67: 'DHCP serveur', 68: 'DHCP client', 80: 'HTTP', 110: 'POP3', 123: 'NTP', 143: 'IMAP', 161: 'SNMP', 162: 'SNMP trap', 443: 'HTTPS', 502: 'Modbus TCP', 1883: 'MQTT', 3306: 'MySQL', 3389: 'RDP', 8883: 'MQTT TLS' };
  const C = { eth: '#60a5fa', vlan: '#a78bfa', arp: '#facc15', ip: '#34d399', tcp: '#fb923c', udp: '#f472b6', icmp: '#f472b6', mb: '#22d3ee', data: '#94a3b8', crc: '#f87171' };
  const T = (c) => 'color-mix(in srgb,' + c + ' var(--tmix),var(--tmixc))'; // couleur lisible sur fond clair comme sombre
  const macS = (b, o) => b.slice(o, o + 6).map(hex2).join(':');
  const ipS = (b, o) => b.slice(o, o + 4).join('.');
  // décodage automatique ; kind : 'auto' | 'eth' | 'ip' | 'rtu' | 'mbtcp'
  function decode(bytes, kind) {
    const b = bytes; const f = []; const notes = [];
    if (!b || !b.length) return { fields: f, notes: ['Aucun octet'] };
    if (kind === 'auto') {
      if (b.length >= 14 && ((b[12] === 0x08 && (b[13] === 0x00 || b[13] === 0x06)) || (b[12] === 0x81 && b[13] === 0x00))) kind = 'eth';
      else if ((b[0] >> 4) === 4 && (b[0] & 15) >= 5 && b.length >= 20) kind = 'ip';
      else if (b.length >= 8 && b[2] === 0 && b[3] === 0 && ((b[4] << 8) | b[5]) === b.length - 6) kind = 'mbtcp';
      else kind = 'rtu';
      notes.push('Type détecté : ' + { eth: 'trame Ethernet II', ip: 'paquet IPv4 (sans en-tête Ethernet)', mbtcp: 'Modbus TCP (en-tête MBAP)', rtu: 'trame Modbus RTU' }[kind]);
    }
    let o = 0;
    if (kind === 'eth') {
      f.push([0, 6, 'MAC destination', macS(b, 0) + (b.slice(0, 6).every((x) => x === 255) ? ' (diffusion)' : ''), C.eth]);
      f.push([6, 6, 'MAC source', macS(b, 6), C.eth]); o = 12;
      if (b[12] === 0x81 && b[13] === 0x00) { const tci = (b[14] << 8) | b[15]; f.push([12, 4, 'Étiquette 802.1Q', 'TPID 0x8100, priorité ' + (tci >> 13) + ', VLAN ' + (tci & 0xfff), C.vlan]); o = 16; }
      const et = (b[o] << 8) | b[o + 1];
      f.push([o, 2, 'EtherType', '0x' + et.toString(16).padStart(4, '0') + (et === 0x800 ? ' (IPv4)' : et === 0x806 ? ' (ARP)' : et === 0x86dd ? ' (IPv6)' : ''), C.eth]); o += 2;
      if (et === 0x806) { arp(b, o, f); return { fields: f, notes }; }
      if (et !== 0x800) return { fields: f, notes: notes.concat(['Contenu non décodé']) };
    }
    if (kind === 'eth' || kind === 'ip') {
      const ihl = (b[o] & 15) * 4; const tot = (b[o + 2] << 8) | b[o + 3]; const proto = b[o + 9];
      f.push([o, 1, 'Version / IHL', 'IPv' + (b[o] >> 4) + ', en-tête ' + ihl + ' octets', C.ip]);
      f.push([o + 1, 1, 'DSCP / ECN', '0x' + hex2(b[o + 1]), C.ip]);
      f.push([o + 2, 2, 'Longueur totale', tot + ' octets', C.ip]);
      f.push([o + 4, 2, 'Identification', (b[o + 4] << 8) | b[o + 5], C.ip]);
      f.push([o + 6, 2, 'Drapeaux / fragment', ((b[o + 6] & 0x40) ? 'DF (ne pas fragmenter)' : '—') + ', décalage ' + (((b[o + 6] & 31) << 8) | b[o + 7]), C.ip]);
      f.push([o + 8, 1, 'TTL', b[o + 8], C.ip]);
      f.push([o + 9, 1, 'Protocole', proto + ' (' + (PROTO[proto] || '?') + ')', C.ip]);
      f.push([o + 10, 2, 'Somme de contrôle', '0x' + hex2(b[o + 10]) + hex2(b[o + 11]), C.ip]);
      f.push([o + 12, 4, 'IP source', ipS(b, o + 12), C.ip]);
      f.push([o + 16, 4, 'IP destination', ipS(b, o + 16), C.ip]);
      o += ihl;
      if (proto === 6) {
        const sp = (b[o] << 8) | b[o + 1], dp = (b[o + 2] << 8) | b[o + 3]; const hl = (b[o + 12] >> 4) * 4; const fl = b[o + 13];
        f.push([o, 2, 'Port source', sp + (PORTN[sp] ? ' (' + PORTN[sp] + ')' : ''), C.tcp]);
        f.push([o + 2, 2, 'Port destination', dp + (PORTN[dp] ? ' (' + PORTN[dp] + ')' : ''), C.tcp]);
        f.push([o + 4, 4, 'Numéro de séquence', ((b[o + 4] << 24) >>> 0) + (b[o + 5] << 16) + (b[o + 6] << 8) + b[o + 7], C.tcp]);
        f.push([o + 8, 4, 'Numéro d’acquittement', ((b[o + 8] << 24) >>> 0) + (b[o + 9] << 16) + (b[o + 10] << 8) + b[o + 11], C.tcp]);
        f.push([o + 12, 2, 'Longueur / drapeaux', 'en-tête ' + hl + ' o, ' + ['FIN', 'SYN', 'RST', 'PSH', 'ACK', 'URG'].filter((x, i) => fl & (1 << i)).join(', '), C.tcp]);
        f.push([o + 14, 2, 'Fenêtre', (b[o + 14] << 8) | b[o + 15], C.tcp]);
        f.push([o + 16, 4, 'Somme de contrôle / pointeur urgent', '', C.tcp]);
        o += hl;
        if (o < b.length) {
          if (sp === 502 || dp === 502) mbtcp(b, o, f, sp === 502);
          else f.push([o, b.length - o, 'Données (' + (PORTN[dp] || PORTN[sp] || 'application') + ')', b.length - o + ' octets' + printable(b, o), C.data]);
        }
      } else if (proto === 17) {
        const sp = (b[o] << 8) | b[o + 1], dp = (b[o + 2] << 8) | b[o + 3];
        f.push([o, 2, 'Port source', sp + (PORTN[sp] ? ' (' + PORTN[sp] + ')' : ''), C.udp]);
        f.push([o + 2, 2, 'Port destination', dp + (PORTN[dp] ? ' (' + PORTN[dp] + ')' : ''), C.udp]);
        f.push([o + 4, 2, 'Longueur UDP', (b[o + 4] << 8) | b[o + 5], C.udp]);
        f.push([o + 6, 2, 'Somme de contrôle', '', C.udp]);
        if (o + 8 < b.length) f.push([o + 8, b.length - o - 8, 'Données', b.length - o - 8 + ' octets' + printable(b, o + 8), C.data]);
      } else if (proto === 1) {
        const t = b[o]; f.push([o, 1, 'Type ICMP', t + ' (' + ({ 0: 'echo-reply', 8: 'echo-request', 3: 'destination injoignable', 11: 'TTL dépassé' }[t] || '?') + ')', C.icmp]);
        f.push([o + 1, 1, 'Code', b[o + 1], C.icmp]); f.push([o + 2, 2, 'Somme de contrôle', '', C.icmp]);
        if (t === 0 || t === 8) { f.push([o + 4, 2, 'Identifiant', (b[o + 4] << 8) | b[o + 5], C.icmp]); f.push([o + 6, 2, 'Séquence', (b[o + 6] << 8) | b[o + 7], C.icmp]); }
      }
      return { fields: f, notes };
    }
    if (kind === 'mbtcp') { mbtcp(b, 0, f, null); return { fields: f, notes }; }
    // Modbus RTU
    f.push([0, 1, 'Adresse esclave', b[0] + (b[0] === 0 ? ' (diffusion)' : ''), C.mb]);
    modbusPdu(b.slice(0, b.length - 2), 1, f, C.mb);
    const c = crc16(b.slice(0, b.length - 2)); const got = b[b.length - 2] | (b[b.length - 1] << 8);
    f.push([b.length - 2, 2, 'CRC-16 (poids faible en premier)', hex2(b[b.length - 2]) + ' ' + hex2(b[b.length - 1]) + (c.crc === got ? ' ✔ correct' : ' ✖ incorrect : attendu ' + hex2(c.lo) + ' ' + hex2(c.hi)), C.crc]);
    if (c.crc !== got) notes.push('CRC incorrect : la trame serait rejetée par l’esclave (erreur de transmission ou octet mal recopié).');
    return { fields: f, notes };
  }
  function mbtcp(b, o, f, resp) {
    f.push([o, 2, 'MBAP : identifiant de transaction', (b[o] << 8) | b[o + 1], C.mb]);
    f.push([o + 2, 2, 'MBAP : protocole', ((b[o + 2] << 8) | b[o + 3]) + ' (0 = Modbus)', C.mb]);
    f.push([o + 4, 2, 'MBAP : longueur (octets qui suivent)', (b[o + 4] << 8) | b[o + 5], C.mb]);
    f.push([o + 6, 1, 'MBAP : identifiant d’unité', b[o + 6], C.mb]);
    modbusPdu(b, o + 7, f, C.mb, resp);
  }
  function arp(b, o, f) {
    const op = (b[o + 6] << 8) | b[o + 7];
    f.push([o, 2, 'Type de matériel', (b[o] << 8 | b[o + 1]) + ' (Ethernet)', C.arp]); f.push([o + 2, 2, 'Type de protocole', '0x0800 (IPv4)', C.arp]);
    f.push([o + 4, 2, 'Tailles adresse MAC / IP', b[o + 4] + ' / ' + b[o + 5], C.arp]); f.push([o + 6, 2, 'Opération', op + (op === 1 ? ' (requête)' : op === 2 ? ' (réponse)' : ''), C.arp]);
    f.push([o + 8, 6, 'MAC émetteur', macS(b, o + 8), C.arp]); f.push([o + 14, 4, 'IP émetteur', ipS(b, o + 14), C.arp]);
    f.push([o + 18, 6, 'MAC cible', macS(b, o + 18), C.arp]); f.push([o + 24, 4, 'IP cible', ipS(b, o + 24), C.arp]);
  }
  function printable(b, o) { const s = b.slice(o, o + 40).map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')).join(''); return /[a-zA-Z]{3}/.test(s) ? ' : « ' + s + ' »' : ''; }
  // construction d'une trame Modbus
  function buildModbus(o) {
    const fn = +o.fn, w = (n) => [(n >> 8) & 255, n & 255];
    let pdu = [fn];
    if (fn >= 1 && fn <= 4) pdu = pdu.concat(w(+o.addr), w(+o.qty));
    else if (fn === 5) pdu = pdu.concat(w(+o.addr), +o.val ? [0xff, 0] : [0, 0]);
    else if (fn === 6) pdu = pdu.concat(w(+o.addr), w(+o.val));
    else if (fn === 16) { const vals = String(o.vals).split(/[\s,;]+/).filter(Boolean).map(Number); pdu = pdu.concat(w(+o.addr), w(vals.length), [vals.length * 2]); for (const v of vals) pdu = pdu.concat(w(v)); }
    else if (fn === 15) { const bits = String(o.vals).replace(/[^01]/g, ''); const nb = Math.ceil(bits.length / 8); const bytes = []; for (let i = 0; i < nb; i++) { let v = 0; for (let k = 0; k < 8; k++) if (bits[i * 8 + k] === '1') v |= 1 << k; bytes.push(v); } pdu = pdu.concat(w(+o.addr), w(bits.length), [nb], bytes); }
    if (o.mode === 'tcp') { const mbap = w(+o.tid || 1).concat([0, 0], w(pdu.length + 1), [+o.slave]); return { bytes: mbap.concat(pdu), pdu, mbap }; }
    const frame = [+o.slave].concat(pdu); const c = crc16(frame);
    return { bytes: frame.concat([c.lo, c.hi]), pdu, crc: c };
  }
  const CORE = { subnet, vlsm, crc16, parseHex, decode, buildModbus, hex2 };
  if (typeof module === 'object' && module.exports && !root.LAB) { module.exports = CORE; return; }
  root.ToolsCore = CORE;

  /* ============================== interface ============================== */
  const L = root.LAB; if (!L) return;
  const API = L.API, esc = API.esc, ico = API.ico;
  const n2 = A.n2ip;
  L.mods.outil = {
    render(args) {
      const t = args[1] || 'ip';
      ({ ip: ipTool, trame: frameTool, modbus: modbusTool, conv: convTool })[t] ? ({ ip: ipTool, trame: frameTool, modbus: modbusTool, conv: convTool })[t]() : ipTool();
    },
  };
  const tabs = (cur) => '<div class="seg" style="margin-bottom:14px">' + [['ip', 'IP / VLSM'], ['trame', 'Décodeur de trames'], ['modbus', 'Modbus + CRC'], ['conv', 'Conversions & DIP']].map(([k, l]) => '<a href="#labo/outil/' + k + '" class="' + (k === cur ? 'on' : '') + '">' + l + '</a>').join('') + '<a href="#labo/uml">UML</a><a href="#labo/gen">Générateur</a></div>';

  /* ---------------- calculateur IP / VLSM ---------------- */
  function ipTool() {
    const st = L.store.get('tool:ip', { ip: '192.168.10.77/26', base: '172.16.0.0/22', needs: 'ADMIN 60\nPUBLIC 120\nSERVEURS 25\nIOT 12\nLIAISON 2' });
    let h = L.head('Calculateur IP, sous-réseaux et VLSM', [['Outils']]) + tabs('ip');
    h += '<div class="lb-tool"><section class="lb-panel"><header>Adresse et masque</header><div class="body"><div class="lb-bar" style="background:none;border:0;padding:0 0 10px"><input class="lb-in mono" id="tip" value="' + esc(st.ip) + '" placeholder="192.168.1.10/24 ou 192.168.1.10 255.255.255.0" style="flex:1;min-width:220px"><button type="button" class="lb-btn pri" id="tgo">Calculer</button></div><div id="tres"></div></div></section>';
    h += '<section class="lb-panel"><header>Découpage VLSM</header><div class="body"><div class="lb-form"><label>Réseau de base</label><input class="lb-in mono" id="vbase" value="' + esc(st.base) + '"><label>Besoins<br><small>« nom hôtes » par ligne</small></label><textarea class="lb-in mono" id="vneeds" rows="6">' + esc(st.needs) + '</textarea></div><p><button type="button" class="lb-btn pri" id="vgo">Découper</button></p><div id="vres"></div></div></section></div>';
    API.setView(h, 'Calculateur IP');
    const calc = () => {
      const raw = document.getElementById('tip').value.trim(); let ip, len;
      const m1 = raw.match(/^(\S+)\s*\/\s*(\d+)$/), m2 = raw.match(/^(\S+)\s+(\d+\.\d+\.\d+\.\d+)$/);
      if (m1) { ip = m1[1]; len = +m1[2]; } else if (m2) { ip = m2[1]; len = A.maskStr2len(m2[2]); if (len < 0) return show('<div class="lb-diag">Masque non contigu : ' + esc(m2[2]) + ' (les 1 doivent être tous à gauche).</div>'); } else return show('<div class="lb-diag">Format attendu : 192.168.1.10/24 ou 192.168.1.10 255.255.255.0</div>');
      const r = subnet(ip, len); if (!r) return show('<div class="lb-diag">Adresse ou préfixe invalide.</div>');
      L.store.set('tool:ip', Object.assign(st, { ip: raw }));
      const bits = (n) => { const s = A.ipBin(n).replace(/\./g, ''); return '<span class="n">' + s.slice(0, len).replace(/(.{8})/g, '$1.').replace(/\.$/, '') + '</span>' + (len % 8 === 0 && len && len < 32 ? '.' : '') + '<span class="h">' + s.slice(len).replace(/(.{8})/g, '$1.').replace(/\.$/, '') + '</span>'; };
      let o = '<div class="lb-kv"><span>Adresse</span><b>' + n2(r.ip) + ' (classe ' + r.cls + (r.priv ? ', privée RFC 1918' : ', publique') + ')</b><span>Masque</span><b>' + n2(r.mask) + ' (/' + len + ')</b><span>Masque générique</span><b>' + n2(r.wild) + '</b><span>Réseau</span><b>' + n2(r.net) + '</b><span>Diffusion</span><b>' + n2(r.bc) + '</b><span>Plage utilisable</span><b>' + n2(r.first) + ' → ' + n2(r.last) + '</b><span>Hôtes</span><b>' + r.hosts.toLocaleString('fr-FR') + '</b></div>';
      o += '<h4 style="margin:14px 0 6px">Pas à pas en binaire</h4><div class="lb-bits">IP      ' + bits(r.ip) + '<br>Masque  ' + bits(r.mask) + '<br>Réseau  ' + bits(r.net) + '  ← IP ET masque (bits d’hôte à 0)<br>Diffus. ' + bits(r.bc) + '  ← bits d’hôte à 1</div>';
      o += '<p class="lb-note"><span style="color:var(--infot)">Bleu</span> : partie réseau (' + len + ' bits). <span style="color:var(--badt)">Rouge</span> : partie hôte (' + (32 - len) + ' bits) → 2<sup>' + (32 - len) + '</sup> − 2 = ' + r.hosts + ' adresses utilisables (on retire réseau et diffusion).</p>';
      show(o);
    };
    const show = (h2) => { document.getElementById('tres').innerHTML = h2; };
    const cut = () => {
      const b = A.cidr(document.getElementById('vbase').value); const box = document.getElementById('vres');
      if (!b) { box.innerHTML = '<div class="lb-diag">Réseau de base au format 172.16.0.0/22</div>'; return; }
      const needs = document.getElementById('vneeds').value.split('\n').map((l) => l.trim().match(/^(.+?)\s+(\d+)$/)).filter(Boolean).map((m) => ({ nom: m[1], hotes: +m[2] }));
      L.store.set('tool:ip', Object.assign(st, { base: document.getElementById('vbase').value, needs: document.getElementById('vneeds').value }));
      const r = vlsm(n2(b.ip), b.len, needs);
      let o = '';
      if (r.err) o += '<div class="lb-diag">' + esc(r.err) + '</div>';
      o += '<div class="tw"><table class="lb-fields" style="width:100%"><tr><th>Réseau</th><th>Hôtes demandés</th><th>Préfixe</th><th>Adresse réseau</th><th>Plage</th><th>Diffusion</th><th>Perdues</th></tr>' + (r.plan || []).map((p) => '<tr><td><b>' + esc(p.nom) + '</b></td><td>' + p.hotes + '</td><td>/' + p.len + ' (' + n2(A.len2mask(p.len)) + ')</td><td>' + n2(p.net) + '</td><td>' + n2(p.first) + ' → ' + n2(p.last) + '</td><td>' + n2(p.bc) + '</td><td>' + p.perdues + '</td></tr>').join('') + '</table></div>';
      if (!r.err) o += '<p class="lb-note">Méthode : on trie les besoins du plus grand au plus petit, on prend pour chacun le plus petit bloc 2<sup>n</sup> tel que 2<sup>n</sup> − 2 ≥ hôtes, et chaque bloc commence sur un multiple de sa taille. Utilisé : ' + r.used + ' / ' + r.total + ' adresses.</p>';
      box.innerHTML = o;
    };
    document.getElementById('tgo').onclick = calc; document.getElementById('tip').onkeydown = (e) => { if (e.key === 'Enter') calc(); };
    document.getElementById('vgo').onclick = cut; calc(); cut();
  }

  /* ---------------- décodeur de trames ---------------- */
  const SAMPLES = [
    ['Ping (Ethernet + IPv4 + ICMP)', '00 1b 21 3a 4f 10 00 60 5c 1a 2b 01 08 00 45 00 00 3c 1c 46 40 00 80 01 9a e5 c0 a8 0a 0a c0 a8 14 0a 08 00 4d 5a 00 01 00 01 61 62 63 64 65 66 67 68 69 6a 6b 6c 6d 6e 6f 70'],
    ['Requête ARP', 'ff ff ff ff ff ff 00 60 5c 1a 2b 01 08 06 00 01 08 00 06 04 00 01 00 60 5c 1a 2b 01 c0 a8 0a 0a 00 00 00 00 00 00 c0 a8 0a 01'],
    ['Trame VLAN 20 + TCP SYN vers HTTPS', '00 1b 21 3a 4f 10 00 60 5c 1a 2b 02 81 00 00 14 08 00 45 00 00 2c 00 01 40 00 40 06 00 00 c0 a8 14 0b 5d b8 d8 22 c3 50 01 bb 00 00 00 01 00 00 00 00 60 02 ff ff 00 00 00 00'],
    ['Modbus TCP : lecture de 2 registres', '00 01 00 00 00 06 01 03 00 00 00 02'],
    ['Modbus RTU : réponse (2 registres)', '01 03 04 00 FA 01 2C DA 4F'],
    ['Modbus RTU : CRC faux (98 0B attendu)', '01 06 00 01 00 03 9A 0B'],
  ];
  function frameTool() {
    let h = L.head('Décodeur de trames', [['Outils']]) + tabs('trame');
    h += '<div class="lb-bar" style="margin-bottom:10px"><select class="lb-sel" id="fk"><option value="auto">Détection automatique</option><option value="eth">Ethernet II</option><option value="ip">IPv4 seul</option><option value="mbtcp">Modbus TCP (MBAP)</option><option value="rtu">Modbus RTU</option></select><select class="lb-sel" id="fs"><option value="">Exemples…</option>' + SAMPLES.map((s, i) => '<option value="' + i + '">' + esc(s[0]) + '</option>').join('') + '</select><span class="sp"></span><span class="lb-status">Colle une trame en hexadécimal (espaces, « 0x », « : » acceptés)</span></div>';
    h += '<textarea class="lb-in mono" id="fhex" rows="3" style="width:100%">' + esc(L.store.get('tool:hex', SAMPLES[0][1])) + '</textarea>';
    h += '<div class="lb-tool" style="margin-top:12px"><section class="lb-panel"><header>Octets</header><div class="body lb-hex" id="fbytes"></div></section><section class="lb-panel"><header>Champs</header><div class="body" id="ffields"></div></section></div>';
    API.setView(h, 'Décodeur de trames');
    const go = () => {
      const txt = document.getElementById('fhex').value; L.store.set('tool:hex', txt);
      const b = parseHex(txt);
      if (!b) { document.getElementById('ffields').innerHTML = '<div class="lb-diag">Nombre impair de chiffres hexadécimaux.</div>'; return; }
      const d = decode(b, document.getElementById('fk').value);
      const owner = new Array(b.length).fill(-1); d.fields.forEach((f, i) => { for (let k = f[0]; k < f[0] + f[1] && k < b.length; k++) owner[k] = i; });
      document.getElementById('fbytes').innerHTML = b.map((x, i) => '<span data-f="' + owner[i] + '" style="background:' + (owner[i] >= 0 ? d.fields[owner[i]][4] + '33' : 'transparent') + ';color:' + (owner[i] >= 0 ? T(d.fields[owner[i]][4]) : 'var(--mut)') + '">' + hex2(x) + '</span>').join(' ') + '<p class="lb-note">' + b.length + ' octets</p>';
      document.getElementById('ffields').innerHTML = (d.notes.length ? '<p class="lb-note" style="margin-top:0">' + d.notes.map(esc).join('<br>') + '</p>' : '') + '<table class="lb-fields" style="width:100%">' + d.fields.map((f, i) => '<tr data-f="' + i + '"><td><span class="sw" style="background:' + f[4] + '"></span>' + esc(f[2]) + '</td><td class="mono">' + esc(String(f[3])) + '</td><td class="muted">' + f[1] + ' o</td></tr>').join('') + '</table>';
    };
    document.getElementById('fhex').oninput = go; document.getElementById('fk').onchange = go;
    document.getElementById('fs').onchange = (e) => { if (e.target.value !== '') { document.getElementById('fhex').value = SAMPLES[+e.target.value][1]; go(); } };
    document.getElementById('fbytes').onmouseover = (e) => { const i = e.target.getAttribute('data-f'); document.querySelectorAll('#ffields tr').forEach((tr) => tr.style.background = tr.getAttribute('data-f') === i ? 'color-mix(in srgb,var(--btn) 24%,transparent)' : ''); };
    go();
  }

  /* ---------------- constructeur Modbus ---------------- */
  function modbusTool() {
    const st = L.store.get('tool:mb', { mode: 'rtu', slave: 1, fn: 3, addr: 0, qty: 2, val: 1, vals: '10, 20', tid: 1 });
    let h = L.head('Constructeur de trames Modbus', [['Outils']]) + tabs('modbus');
    h += '<div class="lb-tool"><section class="lb-panel"><header>Paramètres</header><div class="body"><div class="lb-form">' +
      '<label>Variante</label><select class="lb-sel" id="m_mode"><option value="rtu">Modbus RTU (série, avec CRC)</option><option value="tcp">Modbus TCP (en-tête MBAP)</option></select>' +
      '<label>Esclave / unité</label><input class="lb-in mono" id="m_slave" type="number" min="0" max="247">' +
      '<label>Fonction</label><select class="lb-sel" id="m_fn">' + [1, 2, 3, 4, 5, 6, 15, 16].map((f) => '<option value="' + f + '">' + f + ' — ' + FN[f] + '</option>').join('') + '</select>' +
      '<label>Adresse (0 = 1er élément)</label><input class="lb-in mono" id="m_addr" type="number" min="0" max="65535">' +
      '<label>Quantité</label><input class="lb-in mono" id="m_qty" type="number" min="1" max="125">' +
      '<label>Valeur (fct 5 / 6)</label><input class="lb-in mono" id="m_val" type="number" min="0" max="65535">' +
      '<label>Valeurs (fct 15 / 16)</label><input class="lb-in mono" id="m_vals" placeholder="16 : 10, 20 · 15 : 1011">' +
      '<label>Transaction (TCP)</label><input class="lb-in mono" id="m_tid" type="number" min="0" max="65535"></div></div></section>' +
      '<section class="lb-panel"><header>Trame</header><div class="body" id="mout"></div></section></div>';
    API.setView(h, 'Modbus');
    for (const k in st) { const el = document.getElementById('m_' + k); if (el) el.value = st[k]; }
    const go = () => {
      for (const k in st) { const el = document.getElementById('m_' + k); if (el) st[k] = el.type === 'number' ? +el.value : el.value; }
      L.store.set('tool:mb', st);
      const r = buildModbus(st);
      let o = '<div class="lb-hex" style="font-size:16px">' + r.bytes.map((x, i) => {
        let c = C.mb; if (st.mode === 'rtu') { if (i === 0) c = '#facc15'; else if (i >= r.bytes.length - 2) c = C.crc; } else if (i < 7) c = '#facc15';
        return '<span style="color:' + T(c) + '">' + hex2(x) + '</span>';
      }).join(' ') + '</div>';
      o += '<p class="lb-note"><span style="color:' + T('#facc15') + '">Jaune</span> : ' + (st.mode === 'rtu' ? 'adresse de l’esclave' : 'en-tête MBAP (transaction, protocole 0, longueur, unité)') + ' · <span style="color:' + T(C.mb) + '">Bleu</span> : PDU (fonction + données)' + (st.mode === 'rtu' ? ' · <span style="color:' + T(C.crc) + '">Rouge</span> : CRC-16, octet de poids faible en premier' : '') + '. Total ' + r.bytes.length + ' octets.</p>';
      if (st.mode === 'rtu') {
        o += '<h4 style="margin:12px 0 4px">Calcul du CRC pas à pas</h4><table class="lb-fields lb-bits" style="width:100%"><tr><th>Octet</th><th>CRC après les 8 décalages</th></tr>' + r.crc.steps.map((s) => '<tr><td>' + hex2(s.byte) + '</td><td>0x' + s.after[7].toString(16).toUpperCase().padStart(4, '0') + '</td></tr>').join('') + '</table><p class="lb-note">Départ 0xFFFF ; pour chaque octet : CRC ⊕ octet, puis 8 fois « décaler à droite, et si le bit sorti vaut 1, ⊕ 0xA001 ». Résultat 0x' + r.crc.crc.toString(16).toUpperCase().padStart(4, '0') + ' → envoyé ' + hex2(r.crc.lo) + ' ' + hex2(r.crc.hi) + '.</p>';
      }
      o += '<p><a class="lb-btn" href="#labo/outil/trame" id="mdec">' + ico('search', 'sm') + 'Ouvrir dans le décodeur</a></p>';
      document.getElementById('mout').innerHTML = o;
      document.getElementById('mdec').onclick = () => L.store.set('tool:hex', r.bytes.map(hex2).join(' '));
    };
    document.querySelectorAll('[id^=m_]').forEach((el) => { el.oninput = go; el.onchange = go; });
    go();
  }

  /* ---------------- conversions et DIP ---------------- */
  function convTool() {
    let h = L.head('Conversions et interrupteurs DIP', [['Outils']]) + tabs('conv');
    h += '<div class="lb-tool"><section class="lb-panel"><header>Convertisseur (entier non signé, 32 bits max)</header><div class="body"><div class="lb-form">' +
      '<label>Décimal</label><input class="lb-in mono" id="cdec" value="202"><label>Hexadécimal</label><input class="lb-in mono" id="chex"><label>Binaire</label><input class="lb-in mono" id="cbin"><label>Octal</label><input class="lb-in mono" id="coct"></div><div id="cexp" class="lb-note"></div></div></section>' +
      '<section class="lb-panel"><header>Interrupteurs DIP (8 bits)</header><div class="body"><p class="lb-note" style="margin-top:0">Exemple : adresse Modbus d’un esclave, réglée par 8 interrupteurs (1 = poids faible, à gauche).</p><div class="lb-dips" id="dips"></div><div style="margin-top:28px" class="lb-kv" id="dipv"></div><p><label class="lb-note"><input type="checkbox" id="dipmsb"> Interrupteur 1 = poids fort (MSB)</label></p></div></section></div>';
    API.setView(h, 'Conversions');
    const set = (n, from) => {
      if (n === null || isNaN(n) || n < 0 || n > 0xffffffff) return;
      const f = { cdec: String(n), chex: n.toString(16).toUpperCase(), cbin: n.toString(2), coct: n.toString(8) };
      for (const k in f) if (k !== from) document.getElementById(k).value = f[k];
      const bits = n.toString(2).padStart(Math.max(8, Math.ceil(n.toString(2).length / 4) * 4), '0');
      document.getElementById('cexp').innerHTML = 'Binaire par quartets : <b class="mono">' + bits.replace(/(.{4})(?=.)/g, '$1 ') + '</b><br>Chaque quartet = un chiffre hexadécimal : ' + bits.match(/.{4}/g).map((q) => '<span class="mono">' + q + '→' + parseInt(q, 2).toString(16).toUpperCase() + '</span>').join(' · ') +
        '<br>Décimal = ' + n.toString(2).split('').reverse().map((b, i) => b === '1' ? '2<sup>' + i + '</sup>' : null).filter(Boolean).reverse().join(' + ') + ' = ' + n;
    };
    const P = { cdec: (v) => /^\d+$/.test(v) ? +v : null, chex: (v) => /^(0x)?[0-9a-f]+$/i.test(v) ? parseInt(v.replace(/^0x/i, ''), 16) : null, cbin: (v) => /^[01 ]+$/.test(v) ? parseInt(v.replace(/ /g, ''), 2) : null, coct: (v) => /^[0-7]+$/.test(v) ? parseInt(v, 8) : null };
    for (const k in P) document.getElementById(k).oninput = (e) => set(P[k](e.target.value.trim()), k);
    set(202, 'cdec');
    let dip = L.store.get('tool:dip', 0b00010001);
    const draw = () => {
      const msb = document.getElementById('dipmsb').checked;
      document.getElementById('dips').innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const bit = msb ? 7 - i : i; return '<button type="button" class="lb-dip' + ((dip >> bit) & 1 ? ' on' : '') + '" data-b="' + bit + '" aria-label="Interrupteur ' + (i + 1) + '"><i></i><span>' + (i + 1) + '</span></button>'; }).join('');
      document.getElementById('dipv').innerHTML = '<span>Binaire</span><b>' + dip.toString(2).padStart(8, '0') + '</b><span>Décimal</span><b>' + dip + (dip >= 1 && dip <= 247 ? ' (adresse Modbus valide)' : dip === 0 ? ' (0 = diffusion)' : ' (adresse Modbus réservée)') + '</b><span>Hexadécimal</span><b>0x' + hex2(dip) + '</b>';
      L.store.set('tool:dip', dip);
    };
    document.getElementById('dips').onclick = (e) => { const b = e.target.closest('[data-b]'); if (b) { dip ^= 1 << +b.getAttribute('data-b'); draw(); } };
    document.getElementById('dipmsb').onchange = draw; draw();
  }
})(typeof window !== 'undefined' ? window : globalThis);
