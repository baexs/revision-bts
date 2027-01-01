/* =====================================================================
   Outils rapides : « une question de 10 secondes ».
   Moteur pur (sans affichage, testé sous Node) : il comprend ce que l'élève
   tape — 192.168.10.77/26, /26, 60 hôtes, 0xCA, 202 en binaire, 20 dBm,
   2,4 GHz, 25 Mo à 10 Mbit/s, port 443, 404, vlan, fc… — et renvoie des
   cartes { kind, title, rows, how, note } et des fiches de référence.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./quickref.js'));
  else root.Quick = f(root.QuickRef);
})(this, function (REF) {
  'use strict';
  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase().trim();
  const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');

  /* ---------------- nombres ---------------- */
  const MINUS = '−';
  // écriture française, 4 chiffres significatifs, entiers complets
  function nf(x, sig) {
    if (!isFinite(x)) return '—';
    if (Number.isInteger(x) && Math.abs(x) < 1e15) return group(x);
    const a = Math.abs(x);
    if (a && (a >= 1e15 || a < 1e-4)) { const e = Math.floor(Math.log10(a)); return nf(x / Math.pow(10, e), sig) + ' × 10' + sup(e); }
    const d = Math.max(0, Math.min(10, (sig || 4) - 1 - Math.floor(Math.log10(a || 1))));
    const [i, dec] = Number(x.toFixed(d)).toString().split('.');
    return group(+i).replace(/^0$/, x < 0 ? MINUS + '0' : '0') + (dec ? ',' + dec : '');
  }
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const sup = (n) => String(n).split('').map((c) => SUP[c]).join('');
  function group(n) { return (n < 0 ? MINUS : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); }
  const PREF = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  const NOPREF = { 'dB': 1, 'dBm': 1, 'dBi': 1, '': 1, 'bits': 1, 'h': 1, 'octets': 1 };
  // valeur avec le bon préfixe : 1591,5 Hz → 1,592 kHz
  function si(x, unit) {
    if (!isFinite(x)) return '—';
    if (unit === 'octets') return bytes(x);
    if (NOPREF[unit] || x === 0) return nf(x) + (unit ? ' ' + unit : '');
    const a = Math.abs(x) * (1 + 1e-12); let p = PREF[PREF.length - 1];
    for (const q of PREF) if (a >= q[0]) { p = q; break; }
    if ((unit === 's' || unit === 'm' || unit === 'm/s' || unit === 'rad/s') && p[0] > 1 && !(unit === 'm' && p[0] === 1e3)) p = [1, ''];
    return nf(x / p[0]) + ' ' + p[1] + unit;
  }
  // « 4,7k », « 100n », « 2.4 G », « 1e-7 » → nombre
  // avec l'unité attendue : « 100 m » est 100 mètres pour une distance, et « 5 A » est refusé pour une tension
  function parseSI(s, unit) {
    if (unit != null) {
      const t = String(s == null ? '' : s).trim().replace(/[\u202f\u00a0\s]/g, '').replace(MINUS, '-').match(/^([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:e[+-]?\d+)?)(.*)$/i); if (!t) return NaN;
      const u = t[2].replace(/μ/g, 'µ').replace(/ohms?$/i, 'Ω').replace(/^octets?$|^o$/, 'octets').replace(/^([kMGT])o$/, '$1octets').replace(/^bits$/, 'bit').replace(/bps$/, 'bit/s').replace(/bits\/s$/, 'bit/s'), w = unit.replace(/^bits$/, 'bit'), x = parseFloat(t[1].replace(',', '.'));
      if (u === '' || u.toLowerCase() === w.toLowerCase()) return x;
      const mega = /^(Hz|bit\/s|Bd|octets)$/.test(unit);            // « 868 mhz », « 10 mbit/s » : personne ne veut dire milli
      if (mega && u[0] === 'm' && (u.length === 1 || /^(hz|bit\/s|bd|o|octets)$/i.test(u.slice(1)))) return x * 1e6;
      const p = { T: 1e12, G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, 'µ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 }[u[0]];
      return p && (u.length === 1 || u.slice(1).toLowerCase() === w.toLowerCase()) ? x * p : NaN;
    }
    const m = String(s == null ? '' : s).trim().replace(/[\u202f\u00a0\s]/g, '').replace(MINUS, '-').match(/^([+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)(?:e[+-]?\d+)?)([GMkKmµμunp]?)[A-Za-zΩ°/]*$/);
    if (!m) return NaN;
    const f = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, 'µ': 1e-6, 'μ': 1e-6, u: 1e-6, n: 1e-9, p: 1e-12 }[m[2]] || 1;
    return parseFloat(m[1].replace(',', '.')) * f;
  }
  const num = (s) => parseFloat(String(s).replace(',', '.'));
  function bytes(x) {
    for (const [f, u] of [[1e12, 'To'], [1e9, 'Go'], [1e6, 'Mo'], [1e3, 'ko']]) if (x >= f) return nf(x / f) + ' ' + u;
    return nf(x) + ' octets';
  }
  function duration(s) {
    if (s < 1) return si(s, 's');
    if (s < 60) return nf(s) + ' s';
    const t = Math.round(s), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), r = t % 60;
    return (h ? group(h) + ' h ' : '') + (h || m ? m + ' min ' : '') + r + ' s';
  }

  /* ---------------- adresses IPv4 ---------------- */
  function ip2n(s) { const m = String(s).match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); if (!m) return null; let n = 0; for (let i = 1; i < 5; i++) { if (+m[i] > 255) return null; n = n * 256 + +m[i]; } return n; }
  const n2ip = (n) => [n / 16777216, n / 65536, n / 256, n].map((x) => Math.floor(x) % 256).join('.');
  const size = (len) => Math.pow(2, 32 - len);
  const maskN = (len) => 4294967296 - size(len);
  function maskLen(n) { for (let l = 0; l <= 32; l++) if (maskN(l) === n || (l === 0 && n === 0)) return l; return -1; }
  const bin = (n, w) => n.toString(2).padStart(w, '0');
  const binIp = (n) => n2ip(n).split('.').map((o) => bin(+o, 8)).join('.');
  const netOf = (ip, len) => Math.floor(ip / size(len)) * size(len);

  const RANGES = [
    ['255.255.255.255', 32, 'diffusion limitée au réseau local'], ['0.0.0.0', 8, 'réservée (« ce réseau »)'],
    ['10.0.0.0', 8, 'privée (RFC 1918)'], ['172.16.0.0', 12, 'privée (RFC 1918)'], ['192.168.0.0', 16, 'privée (RFC 1918)'],
    ['127.0.0.0', 8, 'boucle locale : la machine elle-même'], ['169.254.0.0', 16, 'APIPA : le DHCP n’a pas répondu'],
    ['100.64.0.0', 10, 'partagée par les opérateurs (CGNAT)'], ['192.0.2.0', 24, 'réservée aux exemples de documentation'],
    ['198.51.100.0', 24, 'réservée aux exemples de documentation'], ['203.0.113.0', 24, 'réservée aux exemples de documentation'],
    ['224.0.0.0', 4, 'multidiffusion (classe D)'], ['240.0.0.0', 4, 'réservée (classe E)'],
  ];
  function ipKind(n) { for (const [b, l, t] of RANGES) if (netOf(n, l) === ip2n(b)) return t; return 'publique'; }
  const ipClass = (n) => { const a = Math.floor(n / 16777216); return a < 128 ? 'A' : a < 192 ? 'B' : a < 224 ? 'C' : a < 240 ? 'D' : 'E'; };

  function subnet(ip, len) {
    const net = netOf(ip, len), bc = net + size(len) - 1, pt = len >= 31;
    return { ip, len, net, bc, mask: maskN(len), wild: size(len) - 1, first: pt ? net : net + 1, last: pt ? bc : bc - 1, hosts: len === 32 ? 1 : len === 31 ? 2 : size(len) - 2 };
  }
  // la méthode « du pas », celle qu'on rédige sur la copie
  function stepHow(ip, len) {
    const r = subnet(ip, len), how = [], o = len % 8 ? Math.floor(len / 8) : Math.max(0, len / 8 - 1), at = (n, i) => +n2ip(n).split('.')[i];
    const ORD = ['1er', '2e', '3e', '4e'];
    if (len === 0 || len === 32) return how;
    if (len % 8 === 0) {
      how.push('/' + len + ' s’arrête pile entre deux octets : on garde ' + plural(len / 8, 'octet') + ' de l’adresse.');
      how.push('Le reste à 0 donne le réseau (**' + n2ip(r.net) + '**), le reste à 255 donne la diffusion (**' + n2ip(r.bc) + '**).');
      return how;
    }
    const m = at(r.mask, o), p = 256 - m, b = at(r.net, o), v = at(ip, o), list = []; for (let x = 0; x < 256 && list.length < 5; x += p) list.push(x);
    how.push('Le masque s’arrête dans le **' + ORD[o] + ' octet** : il y vaut ' + m + '.');
    how.push('Pas = 256 − ' + m + ' = **' + p + '** : les réseaux commencent à ' + list.join(', ') + (256 / p > 5 ? '…' : '') + '.');
    how.push(v + ' est entre ' + b + ' et ' + (b + p - 1) + ' → réseau **' + n2ip(r.net) + '**, diffusion **' + n2ip(r.bc) + '**.');
    return how;
  }
  function ipCard(ip, len) {
    const r = subnet(ip, len), rows = [['Réseau', n2ip(r.net) + '/' + len], ['Masque', n2ip(r.mask)]];
    if (len < 31) rows.push(['Première machine', n2ip(r.first)], ['Dernière machine', n2ip(r.last)], ['Diffusion', n2ip(r.bc)], ['Machines possibles', group(r.hosts)]);
    else rows.push(['Adresses', len === 32 ? n2ip(ip) + ' (une seule machine)' : n2ip(r.first) + ' et ' + n2ip(r.last) + ' (liaison point à point)']);
    rows.push(['Masque générique', n2ip(r.wild)], ['Type', ipKind(ip)]);
    const warn = len < 31 && ip === r.net ? 'C’est l’adresse **du réseau** : on ne la donne pas à une machine.' : len < 31 && ip === r.bc ? 'C’est l’adresse **de diffusion** : on ne la donne pas à une machine.' : '';
    return { kind: 'ip', title: n2ip(ip) + '/' + len, rows, how: stepHow(ip, len), note: warn, href: '#labo/outil/ip', link: 'Découper en sous-réseaux (VLSM)' };
  }
  function ipAlone(ip) {
    return { kind: 'ip', title: n2ip(ip), rows: [['Type', ipKind(ip)], ['Classe historique', ipClass(ip)], ['Binaire', binIp(ip)], ['Hexadécimal', n2ip(ip).split('.').map((o) => hex(+o, 2)).join(' ')]], how: [], note: 'Ajoute le masque pour tout calculer : ' + n2ip(ip) + '/24' };
  }
  function maskCard(len) {
    const r = subnet(0, len), o = len % 8 ? Math.floor(len / 8) : -1, rows = [['Masque', n2ip(r.mask)], ['En binaire', binIp(r.mask)], ['Masque générique', n2ip(r.wild)], ['Machines possibles', group(r.hosts)]];
    if (o >= 0) rows.push(['Pas entre deux réseaux', size(len) / Math.pow(256, 3 - o) + ' (sur le ' + ['1er', '2e', '3e', '4e'][o] + ' octet)']);
    if (len > 24) rows.push(['Réseaux /' + len + ' dans un /24', String(Math.pow(2, len - 24))]);
    const how = len >= 31 ? [] : ['/' + len + ' = ' + len + ' bits à 1 pour le réseau, il reste 32 − ' + len + ' = ' + (32 - len) + ' bits pour les machines.', 'Machines : 2' + sup(32 - len) + ' − 2 = **' + group(r.hosts) + '** (on retire le réseau et la diffusion).'];
    return { kind: 'mask', title: 'Masque /' + len, rows, how, note: '' };
  }
  function hostsCard(n) {
    let len = 30; while (len > 0 && size(len) - 2 < n) len--;
    const h = 32 - len, r = subnet(0, len), less = h > 2 ? '2' + sup(h - 1) + ' − 2 = ' + group(size(len + 1) - 2) + ' ne suffit pas ; ' : '';
    return { kind: 'hosts', title: 'Réseau pour ' + plural(n, 'machine'), rows: [['Masque à choisir', '/' + len], ['En décimal', n2ip(r.mask)], ['Machines possibles', group(r.hosts)], ['Adresses en réserve', group(r.hosts - n)]],
      how: ['On cherche le plus petit h tel que 2ʰ − 2 ≥ ' + group(n) + '.', less + '2' + sup(h) + ' − 2 = **' + group(r.hosts) + '** convient : h = ' + h + '.', 'Préfixe = 32 − ' + h + ' = **/' + len + '**.'], note: 'Compte aussi la passerelle si l’énoncé ne l’inclut pas.' };
  }
  function splitCard(ip, len, n) {
    const b = Math.ceil(Math.log2(n)), nl = len + b; if (nl > 30) return { kind: 'split', title: 'Découper ' + n2ip(netOf(ip, len)) + '/' + len + ' en ' + n, rows: [], how: [], note: 'Impossible : il faudrait un /' + nl + ', trop petit pour des machines.' };
    const base = netOf(ip, len), rows = [['Nouveau masque', '/' + nl + ' (' + n2ip(maskN(nl)) + ')'], ['Machines par réseau', group(size(nl) - 2)]];
    const c = Math.pow(2, b); for (let i = 0; i < Math.min(c, 8); i++) { const r = subnet(base + i * size(nl), nl); rows.push(['Réseau ' + (i + 1), n2ip(r.net) + '/' + nl + ' : machines de ' + n2ip(r.first) + ' à ' + n2ip(r.last)]); }
    return { kind: 'split', title: 'Découper ' + n2ip(base) + '/' + len + ' en ' + n, rows, how: ['2' + sup(b) + ' = ' + c + ' ≥ ' + n + ' : on prend ' + plural(b, 'bit') + ' de plus pour le réseau.', len + ' + ' + b + ' = **/' + nl + '**.'], note: (c > n ? plural(c - n, 'réseau').replace('réseaus', 'réseaux') + ' en réserve. ' : '') + (c > 8 ? 'Les 8 premiers sont affichés.' : '') };
  }
  function sameNet(a, b, len) {
    const na = netOf(a, len), nb = netOf(b, len), ok = na === nb;
    return { kind: 'same', title: ok ? 'Même réseau' : 'Réseaux différents', rows: [[n2ip(a), 'réseau ' + n2ip(na) + '/' + len], [n2ip(b), 'réseau ' + n2ip(nb) + '/' + len]], how: [ok ? 'Les deux adresses ont le même réseau : elles se parlent **directement**, sans routeur.' : 'Les réseaux sont différents : il faut passer par la **passerelle** (un routeur).'], note: '' };
  }

  /* ---------------- bases ---------------- */
  const hex = (n, w) => n.toString(16).toUpperCase().padStart(w || 1, '0');
  const nib = (n) => { const s = n.toString(2); return bin(n, Math.max(4, Math.ceil(s.length / 4) * 4)).replace(/(.{4})(?=.)/g, '$1 '); };
  function baseCard(n, from) {
    const rows = [['Décimal', group(n)], ['Hexadécimal', '0x' + hex(n, n > 15 ? Math.ceil(hex(n).length / 2) * 2 : 1)], ['Binaire', nib(n)]], how = [];
    if (n > 127 && n < 256) rows.push(['Lu en signé (8 bits)', MINUS + (256 - n)]);
    if (n > 32 && n < 127) rows.push(['Caractère ASCII', String.fromCharCode(n)]);
    if (n >= 1e9 && n < 4102444800) { const d = new Date(n * 1000); rows.push(['Horodatage Unix', ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getUTCDay()] + ' ' + [d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear()].map((x) => String(x).padStart(2, '0')).join('/') + ' à ' + d.toISOString().slice(11, 19) + ' UTC']); }
    if (n > 0 && n < 65536) {
      const bits = []; for (let i = 15; i >= 0; i--) if (Math.floor(n / Math.pow(2, i)) % 2) bits.push(Math.pow(2, i));
      how.push('Binaire : ' + n + ' = ' + bits.join(' + ') + '.');
      how.push('Hexadécimal : on coupe en groupes de 4 bits : ' + nib(n).split(' ').map((q) => q + ' = ' + hex(parseInt(q, 2))).join(', ') + '.');
    }
    return { kind: 'base', title: { 16: '0x' + hex(n), 2: nib(n) + ' (binaire)', 10: group(n) }[from], rows, how, note: '' };
  }
  function negCard(n) {
    const w = n >= -128 ? 8 : 16, v = Math.pow(2, w) + n;
    return { kind: 'base', title: MINUS + (-n) + ' en complément à 2', rows: [['Sur ' + w + ' bits', nib(v).padStart(w === 8 ? 9 : 19, '0')], ['Hexadécimal', '0x' + hex(v, w / 4)], ['Lu sans signe', group(v)]],
      how: ['Écris ' + (-n) + ' en binaire sur ' + w + ' bits : ' + bin(-n, w).replace(/(.{4})(?=.)/g, '$1 ') + '.', 'Inverse tous les bits, puis ajoute 1 : **' + nib(v) + '**.'], note: '' };
  }
  function bytesCard(list) {
    const rows = [['Décimal', list.join(' · ')]], h = list.map((b) => hex(b, 2)).join(' ');
    if (list.length === 4) rows.unshift(['Adresse IPv4', list.join('.')]);
    if (list.length === 2) rows.unshift(['Valeur sur 16 bits', group(list[0] * 256 + list[1]) + ' (poids fort en premier)'], ['Poids faible en premier', group(list[1] * 256 + list[0])]);
    if (list.every((b) => b >= 32 && b < 127)) rows.push(['Texte ASCII', String.fromCharCode.apply(null, list)]);
    return { kind: 'bytes', title: h, rows, how: ['Deux chiffres hexadécimaux = un octet : ' + list.slice(0, 4).map((b) => hex(b, 2) + ' = ' + Math.floor(b / 16) + ' × 16 + ' + (b % 16) + ' = ' + b).join(' ; ') + (list.length > 4 ? '…' : '') + '.'], note: '', href: '#labo/outil/trame', link: 'Décoder une trame complète' };
  }
  function macCard(list) {
    const bc = list.every((b) => b === 255), multi = list[0] & 1, local = list[0] & 2;
    const rows = [['Destinataires', bc ? 'tout le réseau local (diffusion)' : multi ? 'un groupe (multidiffusion)' : 'une seule carte réseau']];
    if (!bc && !multi) rows.push(['Origine', local ? 'choisie par logiciel (adresse locale ou aléatoire)' : 'donnée par le fabricant'], ['Fabricant (3 premiers octets)', list.slice(0, 3).map((b) => hex(b, 2)).join(':')]);
    return { kind: 'mac', title: list.map((b) => hex(b, 2)).join(':'), rows, how: ['Le 1er octet, ' + hex(list[0], 2) + ', vaut ' + bin(list[0], 8) + ' : son dernier bit dit « une carte » (0) ou « un groupe » (1).'], note: '' };
  }

  /* ---------------- unités ---------------- */
  // taille ou débit → { bits, rate } ; b = bit, B et o = octet (on garde la casse tapée)
  function unit(u) {
    let s = String(u).trim(), rate = false;
    s = s.replace(/\s*(?:\/\s*s(?:ec(?:onde)?)?|par seconde)$/i, () => { rate = true; return ''; }).replace(/ps$/, () => { rate = true; return ''; });
    const m = s.match(/^(ki|mi|gi|ti|k|m|g|t)?\s*(octets?|o|bits?|bytes?|b)$/i); if (!m) return null;
    const p = (m[1] || '').toLowerCase(), f = { '': 1, k: 1e3, m: 1e6, g: 1e9, t: 1e12, ki: 1024, mi: 1048576, gi: 1073741824, ti: 1099511627776 }[p];
    const oct = /^o|^byte/i.test(m[2]) || m[2] === 'B';
    return { f: f * (oct ? 8 : 1), rate, oct };
  }
  function sizeCard(v, u, raw) {
    const b = v * u.f, rows = [], how = [];
    if (u.rate) { rows.push(['En bits', si(b, 'bit/s')], ['En octets', bytes(b / 8) + '/s'], ['En une heure', bytes(b / 8 * 3600)]); how.push('1 octet = 8 bits : on ' + (u.oct ? 'multiplie' : 'divise') + ' par 8.'); }
    else { rows.push(['En octets', bytes(b / 8) + (b / 8 >= 1000 && Number.isInteger(b / 8) ? ' = ' + group(b / 8) + ' octets' : '')], ['En bits', si(b, 'bits').replace(/^(.*)$/, () => b >= 1e6 ? nf(b / 1e6) + ' Mbit' : b >= 1e3 ? nf(b / 1e3) + ' kbit' : nf(b) + ' bits')], ['En Kio / Mio / Gio', b / 8 >= 1073741824 ? nf(b / 8 / 1073741824) + ' Gio' : b / 8 >= 1048576 ? nf(b / 8 / 1048576) + ' Mio' : nf(b / 8 / 1024) + ' Kio']); how.push('1 ko = 1 000 octets, mais 1 Kio = 1 024 octets.'); }
    return { kind: 'unit', title: raw, rows, how, note: '' };
  }
  function transferCard(v1, u1, v2, u2, raw) {
    const b = v1 * u1.f, d = v2 * u2.f, t = b / d;
    return { kind: 'unit', title: raw, rows: [['Durée', duration(t)], ['Taille', group(Math.round(b)) + ' bits'], ['Débit', si(d, 'bit/s')]], how: ['On met tout en bits : ' + nf(v1) + (u1.oct ? ' × 8' : '') + ' → ' + group(Math.round(b)) + ' bits.', 't = taille ÷ débit = **' + duration(t) + '**.'], note: 'Durée idéale : en vrai, les en-têtes et le partage du réseau l’allongent.' };
  }
  function dbmCard(d) { const p = Math.pow(10, d / 10); return { kind: 'unit', title: nf(d).replace('-', MINUS) + ' dBm', rows: [['Puissance', si(p / 1000, 'W')]], how: ['P = 10^(' + nf(d) + ' ÷ 10) = **' + nf(p) + ' mW**.'], note: '+3 dB : puissance doublée. +10 dB : puissance ×10.' }; }
  function wattCard(w) { const d = 10 * Math.log10(w * 1000); return { kind: 'unit', title: si(w, 'W'), rows: [['En dBm', nf(d) + ' dBm']], how: ['P(dBm) = 10 × log(' + nf(w * 1000) + ' mW ÷ 1 mW) = **' + nf(d) + ' dBm**.'], note: '' }; }
  function dbCard(d) { return { kind: 'unit', title: nf(d) + ' dB', rows: [['Rapport de puissances', '× ' + nf(Math.pow(10, d / 10))], ['Rapport de tensions', '× ' + nf(Math.pow(10, d / 20))]], how: ['Puissances : 10^(dB ÷ 10). Tensions : 10^(dB ÷ 20).'], note: '' }; }
  function freqCard(f) { const rows = [['Période', si(1 / f, 's')], ['Pulsation ω', si(2 * Math.PI * f, 'rad/s')]], how = ['T = 1 ÷ f.']; if (f >= 1e5) { rows.unshift(['Longueur d’onde', si(3e8 / f, 'm')], ['Antenne quart d’onde', si(3e8 / f / 4, 'm')]); how.unshift('λ = c ÷ f, avec c = 3 × 10⁸ m/s.'); } return { kind: 'unit', title: si(f, 'Hz'), rows, how, note: '' }; }
  function periodCard(t) { return { kind: 'unit', title: 'Période ' + si(t, 's'), rows: [['Fréquence', si(1 / t, 'Hz')]], how: ['f = 1 ÷ T.'], note: '' }; }

  /* ---------------- comprendre la demande ---------------- */
  const IP = '(\\d{1,3}(?:\\.\\d{1,3}){3})';
  const clean = (q) => norm(q).replace(/[?!]+$/, '').replace(/^(?:(?:calcul(?:er|e)?|convertir|convertis|conversion|combien (?:de|fait|font)|c'est quoi|quel(?:le)? est|que vaut|valeur de)\s+)+/, '').trim();

  function calc(query) {
    const raw = String(query == null ? '' : query).trim().slice(0, 200), q = clean(raw), out = []; let m;
    if (!q) return out;
    // --- adresses
    if ((m = q.match(new RegExp('^' + IP + '(?:\\s*/\\s*(\\d{1,2}))?\\s*(?:,|et|;|-|\\s)\\s*' + IP + '(?:\\s*/\\s*(\\d{1,2}))?(?:\\s+(?:meme reseau|masque))?$')))) {
      const a = ip2n(m[1]), b = ip2n(m[3]), ml = b === null ? -1 : maskLen(b), len = m[2] || m[4];
      if (a === null || b === null) return out;
      if (!len && ml > 0) return [ipCard(a, ml)];
      if (len && +len <= 32) return [sameNet(a, b, +len)];
      return [ipAlone(a), ipAlone(b)];
    }
    if ((m = q.match(new RegExp('^(?:reseau |adresse |ip )?' + IP + '\\s*/\\s*(\\d{1,2})\\s*(?:en|par|divise(?:r)? (?:en|par)|decoupe(?:r)? en)\\s*(\\d{1,4})\\b')))) { const a = ip2n(m[1]); return a === null || +m[2] > 30 || +m[3] < 2 ? out : [splitCard(a, +m[2], +m[3])]; }
    if ((m = q.match(new RegExp('^(?:reseau |adresse |ip )?' + IP + '\\s*(?:/\\s*(\\d{1,2}))?$')))) {
      const a = ip2n(m[1]); if (a === null || +m[2] > 32) return [{ kind: 'err', title: raw, rows: [], how: [], note: a === null ? 'Adresse impossible : chaque nombre va de 0 à 255.' : 'Le préfixe va de /0 à /32.' }];
      if (m[2] != null) return [ipCard(a, +m[2])];
      const l = maskLen(a); if (l > 0 && a >= 4278190080) return [maskCard(l)];
      const w = maskLen(4294967295 - a); if (w > 0 && w < 32 && a < 16777216) return [Object.assign(maskCard(w), { title: 'Masque générique ' + n2ip(a) + ' = /' + w })];
      return [ipAlone(a)];
    }
    if ((m = q.match(/^(?:masque |cidr |prefixe |reseau |masque de )?\/\s*(\d{1,2})$/)) || (m = q.match(/^(?:masque|cidr|prefixe)\s+(\d{1,2})$/))) return +m[1] <= 32 ? [maskCard(+m[1])] : out;
    if ((m = q.match(/^(?:masque (?:pour )?|reseau (?:pour )?)?(\d{1,8})\s*(?:hotes?|machines?|postes?|pcs?|ordinateurs?|equipements?|appareils?|ordis?|hosts?|utilisateurs?)$/))) return +m[1] > 0 && +m[1] <= 16777214 ? [hostsCard(+m[1])] : out;
    // --- adresse MAC, suites d'octets
    if (/^[0-9a-f]{2}([:-])[0-9a-f]{2}(?:\1[0-9a-f]{2}){4}$/.test(q)) return [macCard(q.split(/[:-]/).map((x) => parseInt(x, 16)))];
    if (/^[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}$/.test(q)) return [macCard(q.replace(/\./g, '').match(/../g).map((x) => parseInt(x, 16)))];
    if (/^(?:0x)?[0-9a-f]{2}(?:\s+(?:0x)?[0-9a-f]{2}){1,31}$/.test(q)) return [bytesCard(q.split(/\s+/).map((x) => parseInt(x.replace(/^0x/, ''), 16)))];
    // --- bases : préfixe (0x, 0b), mot avant, mot après
    const BASE = { binaire: 2, bin: 2, decimal: 10, dec: 10, hexadecimal: 16, hexa: 16, hex: 16 }, W = '(binaire|bin|decimal|dec|hexadecimal|hexa|hex)';
    let tok = null, from = 0, to = 0;
    if ((m = q.match(/^(?:0x|#)([0-9a-f]{1,8})(?:\s+en\s+\w+)?$/))) { tok = m[1]; from = 16; } else if ((m = q.match(/^0b([01]{1,32})(?:\s+en\s+\w+)?$/))) { tok = m[1]; from = 2; }
    else if ((m = q.match(new RegExp('^([0-9a-f ]+?)\\s+(?:en|vers|to|->)\\s+' + W + '$')))) { tok = m[1]; to = BASE[m[2]]; }
    else if ((m = q.match(new RegExp('^' + W + '\\s+([0-9a-f ]+)$')))) { tok = m[2]; from = BASE[m[1]]; }
    else if ((m = q.match(new RegExp('^([0-9a-f ]+?)\\s+' + W + '$')))) { tok = m[1]; from = BASE[m[2]]; }
    else if (/^\d[\d ]*$/.test(q)) tok = q; else if (/^(?=.*\d)(?=.*[a-f])[0-9a-f]{2,8}$/.test(q) || /^f{2,8}$/.test(q)) { tok = q; from = 16; }
    if (tok != null) {
      tok = tok.replace(/ /g, ''); const isBin = /^[01]+$/.test(tok), isDec = /^\d+$/.test(tok), add = (b) => { const n = parseInt(tok, b); if (Number.isSafeInteger(n) && n <= (b === 10 ? 1e13 : 4294967295)) out.push(baseCard(n, b)); };
      if (from) { if (from === 2 ? isBin : from === 10 ? isDec : true) add(from); return out; }
      if (!isDec) { add(16); return out; }
      if (isBin && tok.length >= 4 && to !== 2) { add(2); if (to !== 10 && tok.length < 8) add(10); return out; }
      if (to === 10) { add(16); return out; }                       // « 10 en décimal » : c'était de l'hexadécimal
      add(10); return out;
    }
    if ((m = q.match(/^[-−](\d{1,5})(?:\s+en\s+\w+)?$/)) && +m[1] > 0 && +m[1] <= 32768) return [negCard(-m[1])];
    // --- unités (casse d'origine : b = bit, B = octet)
    const N = '([\\d\\s]*\\d(?:[.,]\\d+)?)', r2 = raw.replace(/^(?:convertir|temps|durée|duree|transfert)\s+(?:de\s+|pour\s+)?/i, '');
    if ((m = r2.match(new RegExp('^' + N + '\\s*([a-zA-Z]+)\\s*(?:à|a|@|sur|en|avec|/|,)?\\s+' + N + '\\s*([a-zA-Z]+(?:\\s*/\\s*s)?)$')))) { const a = unit(m[2]), b = unit(m[4]), x = num(m[1].replace(/\s/g, '')), y = num(m[3].replace(/\s/g, '')); if (a && b && !a.rate && b.rate && y > 0) return [transferCard(x, a, y, b, raw)]; }
    if ((m = r2.match(new RegExp('^' + N + '\\s*([a-zA-Z]+(?:\\s*/\\s*s(?:ec)?)?)(?:\\s+en\\s+.+)?$')))) { const u = unit(m[2]); if (u && !/^b$/i.test(m[2])) return [sizeCard(num(m[1].replace(/\s/g, '')), u, m[1] + ' ' + m[2])]; }
    if ((m = raw.replace(/−/g, '-').match(/^([-+]?\d+(?:[.,]\d+)?)\s*(dBm|dB|[GMkmµun]?W|[GMk]?Hz|[mµun]?s)(?:\s+en\s+.+)?$/i))) {
      const v = num(m[1]), u = m[2], l = u.toLowerCase(), pf = (s) => ({ g: 1e9, k: 1e3, 'µ': 1e-6, 'μ': 1e-6, u: 1e-6, n: 1e-9 }[s.toLowerCase()] || (s === 'M' ? 1e6 : s === 'm' ? 1e-3 : 1));
      if (l === 'dbm') return [dbmCard(v)]; if (l === 'db') return [dbCard(v)];
      if (v > 0 && /w$/.test(l)) return [wattCard(v * (l.length > 1 ? pf(u[0]) : 1))];
      if (v > 0 && /hz$/.test(l)) return [freqCard(v * ({ g: 1e9, m: 1e6, k: 1e3 }[l.length > 2 ? l[0] : ''] || 1))];
      if (v > 0) return [periodCard(v * (l.length > 1 ? pf(u[0]) : 1))];
    }
    return out;
  }

  /* ---------------- fiches de référence ---------------- */
  const SYS = { cisco: 'Cisco', linux: 'Linux', windows: 'Windows', sql: 'SQL' };
  const MODE = { user: 'mode utilisateur  >', priv: 'mode privilégié  #', conf: '(config)#', if: '(config-if)#', swif: '(config-if)#', sub: '(config-subif)#', vlan: '(config-vlan)#', router: '(config-router)#', dhcp: '(dhcp-config)#', line: '(config-line)#', root: 'avec sudo', PowerShell: 'PowerShell', '': '' };
  // outils complets, souvent enfouis : la recherche y mène directement
  const TOOLS = [
    ['Table des masques', 'De /8 à /30 : masque, masque générique, nombre de machines', '#outils/masques', 'masque masques cidr prefixe sous-reseau sous-reseaux wildcard reseau ip'],
    ['Calculateur IP et VLSM', 'Découper un réseau selon le nombre de machines, avec les étapes', '#labo/outil/ip', 'masque sous-reseau sous-reseaux decoupage decouper vlsm reseau adresse ip plan adressage'],
    ['Décodeur de trames', 'Ethernet, IP, TCP, UDP et Modbus, octet par octet', '#labo/outil/trame', 'trame trames hexa paquet wireshark modbus ethernet'],
    ['Constructeur Modbus et CRC', 'Trames RTU et TCP, calcul du CRC16', '#labo/outil/modbus', 'modbus crc crc16 trame rtu rs485'],
    ['Conversions et interrupteurs DIP', 'Binaire, hexadécimal, décimal, adresse d’un module', '#labo/outil/conv', 'conversion convertir binaire hexa hexadecimal decimal dip interrupteur base'],
  ];
  let IDX = null, LEX = [];
  function setLexicon(list) { LEX = (list || []).map((v) => ({ en: v[1], fr: v[2], ex: v[3] })); IDX = null; }
  function index() {
    if (IDX) return IDX; IDX = [];
    const add = (type, d, title, key, kw) => IDX.push({ type, d, title: norm(title), keys: key.map(norm), all: ' ' + norm(title + ' ' + kw).replace(/[^a-z0-9.+#/-]+/g, ' ') + ' ' });
    REF.PORTS.forEach((p) => add('port', p, p[2], [String(p[0]), p[2].replace(/ \(.*/, '')], 'port ' + p.join(' ')));
    REF.HTTP.forEach((h) => add('http', h, h[1], [String(h[0]), h[1]], 'http code erreur reponse statut ' + h.join(' ')));
    REF.CMDS.forEach((c) => add('cmd', c, c[2], [c[2]], 'commande ' + c.join(' ') + ' ' + SYS[c[0]]));
    REF.FORMULAS.forEach((f) => add('for', f, f.n, [f.id, f.n], 'formule ' + f.k + ' ' + f.v.map((v) => v[1]).join(' ')));
    REF.SIGLES.forEach((s) => add('sig', s, s[0], [s[0]], 'sigle definition ' + s.join(' ')));
    TOOLS.forEach((t) => add('outil', t, t[0], [t[0]], 'outil ' + t[1] + ' ' + t[3]));
    LEX.forEach((v) => add('mot', v, v.en, [v.en, v.fr], 'anglais traduction ' + v.en + ' ' + v.fr));
    return IDX;
  }
  const STOP = new Set('le la les l un une des du de d a au aux en et pour par sur avec dans qui que quoi est c ce ca comment faire fait veut dire signifie definition the of to what is mot quel quelle mon ma mes'.split(' '));
  const HINT = { port: 'port', ports: 'port', formule: 'for', formules: 'for', calcul: 'for', commande: 'cmd', commandes: 'cmd', cisco: 'cmd', linux: 'cmd', windows: 'cmd', sql: 'cmd', sigle: 'sig', definition: 'sig', traduction: 'mot', anglais: 'mot', traduire: 'mot', code: 'http', erreur: 'http', http: 'http' };
  function find(query, type) {
    const q = norm(query).replace(/[?!,;:'"()]+/g, ' ').replace(/\s+/g, ' ').trim(); if (q.length < 2) return [];
    const words = q.split(' '), hints = new Set(words.map((w) => HINT[w]).filter(Boolean)); let ws = words.filter((w) => !STOP.has(w)); if (!ws.length) ws = words;
    const core = ws.filter((w) => !HINT[w]).join(' ');
    return index().filter((r) => (!type || r.type === type) && ws.every((w) => r.all.indexOf((w.length < 4 ? ' ' : '') + w) >= 0)).map((r) => {
      let s = 0;
      if (r.keys.some((k) => k === q || (core && k === core))) s += 100; else if (r.title.indexOf(core || q) === 0) s += 30;
      ws.forEach((w) => { if ((' ' + r.title + ' ').indexOf(' ' + w + ' ') >= 0) s += 12; else if (r.title.indexOf(w) >= 0) s += r.type === 'cmd' ? 1 : 6; if (r.all.indexOf(' ' + w + ' ') >= 0) s += 3; });
      if (hints.has(r.type)) s += 25;
      return { type: r.type, d: r.d, s };
    }).sort((a, b) => b.s - a.s);
  }

  // réponse complète pour la recherche : calculs d'abord, puis les meilleures fiches
  function answer(query, max) {
    const cards = calc(query), refs = find(query); max = max || 4;
    const number = /^\s*(?:port|code|http|erreur)?\s*\d{2,5}\s*$/i.test(query);       // « 443 » : le port avant la conversion
    return { cards, refs: refs.slice(0, max), more: Math.max(0, refs.length - max), refFirst: number && !!refs[0] && refs[0].s >= 100 };
  }

  /* ---------------- calculatrice de formule : une case vide = ce qu'on cherche ---------------- */
  function solve(id, input) {
    const f = REF.FORMULAS.filter((x) => x.id === id)[0]; if (!f) return { err: 'Formule inconnue' };
    const o = {}, empty = [];
    for (const [k, name] of f.v) { const t = String(input[k] == null ? '' : input[k]).trim(); if (!t) { empty.push(k); continue; } const u = f.v.filter((v) => v[0] === k)[0][2], x = parseSI(t, u); if (isNaN(x)) return { err: '« ' + name + ' » : je ne comprends pas « ' + t + ' »' + (u ? ' (unité attendue : ' + u + ')' : '') + '.' }; if (x < 0 && !(f.neg || []).includes(k)) return { err: '« ' + name + ' » doit être positif.' }; o[k] = x; }
    if (empty.length !== 1) return { err: empty.length ? 'Remplis toutes les cases sauf celle que tu cherches.' : 'Laisse vide la case que tu cherches.' };
    const k = empty[0], v = f.v.filter((x) => x[0] === k)[0]; if (!f.s[k]) return { err: '« ' + v[1] + ' » ne se calcule pas avec cette formule : remplis-la.' };
    const x = f.s[k](o); if (!isFinite(x) || isNaN(x) || (x < 0 && !(f.neg || []).includes(k))) return { err: 'Ces valeurs ne sont pas possibles ensemble. Vérifie les unités.' };
    return { key: k, name: v[1], unit: v[2], value: x, text: si(x, v[2]), used: f.v.filter((y) => y[0] !== k).map((y) => y[1] + ' = ' + si(o[y[0]], y[2])).join(' ; ') };
  }

  const masks = () => Array.from({ length: 23 }, (_, i) => { const l = 8 + i, r = subnet(0, l); return { len: l, mask: n2ip(r.mask), wild: n2ip(r.wild), hosts: r.hosts }; });
  return { calc, find, answer, solve, masks, setLexicon, TOOLS, parseSI, nf, si, subnet, ip2n, n2ip, maskLen, norm, SYS, MODE, REF };
});
