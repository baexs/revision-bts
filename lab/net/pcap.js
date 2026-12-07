/* =====================================================================
   Capture façon Wireshark : transforme les trames du simulateur en vrais
   octets (en-têtes, sommes de contrôle calculées), en arbre de couches
   dépliables synchronisé avec la vue hexadécimale, en lignes de liste
   (n°, temps, source, destination, protocole, info) ; filtres d'affichage
   (ip.addr==, arp, icmp, tcp.port==, vlan.id==…) et export .pcap.
   Sans interface : testable sous Node.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./addr.js'), require('./engine.js'));
  else root.NetPcap = f(root.NetAddr, root.NetEngine);
})(this, function (A, E) {
  'use strict';
  const BC = 'ffffffffffff';
  const macC = (m) => m.match(/../g).join(':');
  const hex = (n, w) => '0x' + (n >>> 0).toString(16).padStart(w || 4, '0');
  const ICMP_T = { 'echo-request': [8, 'Echo (ping) request'], 'echo-reply': [0, 'Echo (ping) reply'], 'time-exceeded': [11, 'Time-to-live exceeded'], unreachable: [3, 'Destination unreachable'] };
  const ICMP6_T = { 'echo-request': [128, 'Echo (ping) request'], 'echo-reply': [129, 'Echo (ping) reply'], ns: [135, 'Neighbor Solicitation'], na: [136, 'Neighbor Advertisement'], 'time-exceeded': [3, 'Time Exceeded'], unreachable: [1, 'Destination Unreachable'], rs: [133, 'Router Solicitation'], ra: [134, 'Router Advertisement'] };
  const DHCP_T = { DISCOVER: 1, OFFER: 2, REQUEST: 3, DECLINE: 4, ACK: 5, NAK: 6, RELEASE: 7, INFORM: 8 };
  const DHCP_N = { 1: 'Discover', 2: 'Offer', 3: 'Request', 5: 'ACK', 6: 'NAK', 7: 'Release' };
  const TCP_F = { FIN: 1, SYN: 2, RST: 4, PSH: 8, ACK: 16 };
  const MB_FC = { 1: 'Read Coils', 2: 'Read Discrete Inputs', 3: 'Read Holding Registers', 4: 'Read Input Registers', 5: 'Write Single Coil', 6: 'Write Single Register', 15: 'Write Multiple Coils', 16: 'Write Multiple Registers' };
  const MB_EXC = { 1: 'Illegal function', 2: 'Illegal data address', 3: 'Illegal data value', 4: 'Slave device failure' };
  const PORTNAME = { 20: 'ftp-data', 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 67: 'bootps', 68: 'bootpc', 80: 'http', 443: 'https', 502: 'mbap', 1883: 'mqtt', 8883: 'secure-mqtt', 3306: 'mysql' };

  /* ------------------------- constructeur d'octets ------------------------- */
  class Buf {
    constructor() { this.b = []; this.layers = []; this.cur = null; }
    get pos() { return this.b.length; }
    layer(id, title) { this.cur = { id, title, start: this.pos, end: this.pos, fields: [] }; this.layers.push(this.cur); return this.cur; }
    end() { if (this.cur) this.cur.end = this.pos; }
    put(label, bytes, sub) {
      const start = this.pos; for (const x of bytes) this.b.push(x & 255);
      const f = { label, start, end: this.pos }; if (sub) f.sub = sub;
      if (this.cur) { this.cur.fields.push(f); this.cur.end = this.pos; }
      return f;
    }
    u8(label, v, sub) { return this.put(label, [v], sub); }
    u16(label, v, sub) { return this.put(label, [v >>> 8, v], sub); }
    u32(label, v, sub) { v >>>= 0; return this.put(label, [v >>> 24, v >>> 16, v >>> 8, v], sub); }
  }
  const macB = (m) => m.match(/../g).map((x) => parseInt(x, 16));
  const ipB = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const ip6B = (h) => h.match(/../g).map((x) => parseInt(x, 16));
  const strB = (s) => { const o = []; for (const c of s) { const k = c.charCodeAt(0); if (k < 128) o.push(k); else for (const x of unescape(encodeURIComponent(c))) o.push(x.charCodeAt(0)); } return o; };
  function csum(bytes) {
    let s = 0;
    for (let i = 0; i < bytes.length; i += 2) s += (bytes[i] << 8) + (bytes[i + 1] || 0);
    while (s > 0xffff) s = (s & 0xffff) + (s >>> 16);
    return (~s) & 0xffff;
  }
  // pose une somme de contrôle à l'emplacement réservé (2 octets à 0)
  function patch(buf, at, v) { buf.b[at] = v >>> 8; buf.b[at + 1] = v & 255; }

  /* ------------------------- encodage d'une trame ------------------------- */
  function encode(fr, ctx) {
    ctx = ctx || {};
    const B = new Buf();
    const ethType = fr.type === 'arp' ? 0x0806 : fr.type === 'ipv6' ? 0x86dd : 0x0800;
    B.layer('eth', 'Ethernet II, Src: ' + macC(fr.src) + ', Dst: ' + macC(fr.dst));
    B.put('Destination : ' + macC(fr.dst) + (fr.dst === BC ? ' (Broadcast)' : fr.dst.slice(0, 4) === '3333' ? ' (IPv6 multicast)' : ''), macB(fr.dst));
    B.put('Source : ' + macC(fr.src), macB(fr.src));
    if (fr.vlan != null) {
      B.u16('Type : 802.1Q Virtual LAN (0x8100)', 0x8100);
      B.layer('vlan', '802.1Q Virtual LAN, PRI: 0, DEI: 0, ID: ' + fr.vlan);
      B.u16('Priorité 0, DEI 0, VLAN ID : ' + fr.vlan, fr.vlan & 0xfff, ['000. .... .... .... = Priority: Best Effort (0)', '...0 .... .... .... = DEI: Ineligible', '.... ' + (fr.vlan & 0xfff).toString(2).padStart(12, '0').replace(/(....)(?=.)/g, '$1 ') + ' = ID: ' + fr.vlan]);
      B.u16('Type : ' + (ethType === 0x0806 ? 'ARP (0x0806)' : ethType === 0x86dd ? 'IPv6 (0x86dd)' : 'IPv4 (0x0800)'), ethType);
    } else B.u16('Type : ' + (ethType === 0x0806 ? 'ARP (0x0806)' : ethType === 0x86dd ? 'IPv6 (0x86dd)' : 'IPv4 (0x0800)'), ethType);
    B.end();
    if (fr.type === 'arp') encArp(B, fr.arp);
    else if (fr.type === 'ipv6') encIp6(B, fr.ip6, ctx);
    else if (fr.ip) encIp4(B, fr.ip, ctx);
    // bourrage Ethernet : 60 octets minimum (sans FCS)
    if (B.pos < 60) { const eth = B.layers[0]; const st = B.pos; while (B.pos < 60) B.b.push(0); eth.fields.push({ label: 'Bourrage (padding) : ' + (60 - st) + ' octets', start: st, end: 60 }); }
    return { bytes: Uint8Array.from(B.b), layers: B.layers };
  }
  function encArp(B, a) {
    B.layer('arp', 'Address Resolution Protocol (' + (a.op === 'request' ? 'request' : 'reply') + ')');
    B.u16('Type de matériel : Ethernet (1)', 1); B.u16('Type de protocole : IPv4 (0x0800)', 0x0800);
    B.u8('Taille adresse matérielle : 6', 6); B.u8('Taille adresse protocole : 4', 4);
    B.u16('Opcode : ' + (a.op === 'request' ? 'request (1)' : 'reply (2)'), a.op === 'request' ? 1 : 2);
    B.put('MAC de l’émetteur : ' + macC(a.sha), macB(a.sha)); B.put('IP de l’émetteur : ' + A.n2ip(a.spa), ipB(a.spa));
    B.put('MAC de la cible : ' + macC(a.tha), macB(a.tha)); B.put('IP de la cible : ' + A.n2ip(a.tpa), ipB(a.tpa));
    B.end();
  }
  function ipId(ip) { let h = 0; for (const c of JSON.stringify([ip.src, ip.dst, ip.icmp && ip.icmp.seq, ip.tcp && ip.tcp.seq, ip.udp && ip.udp.sport, ip.ttl])) h = (h * 31 + c.charCodeAt(0)) & 0xffff; return h; }
  function encIp4(B, ip, ctx) {
    const proto = ip.proto === 'icmp' ? 1 : ip.proto === 'tcp' ? 6 : 17;
    B.layer('ip', 'Internet Protocol Version 4, Src: ' + A.n2ip(ip.src) + ', Dst: ' + A.n2ip(ip.dst));
    const st = B.pos;
    B.u8('0100 .... = Version : 4 ; .... 0101 = Longueur d’en-tête : 20 octets (5)', 0x45);
    B.u8('Services différenciés : 0x00 (DSCP CS0, ECN Not-ECT)', 0);
    const lenAt = B.pos; B.u16('Longueur totale : ?', 0);
    const id = ipId(ip); B.u16('Identification : ' + hex(id) + ' (' + id + ')', id);
    const df = proto === 6 ? 0x4000 : 0;
    B.u16('Drapeaux : ' + hex(df >> 8, 2) + (df ? ', Don’t fragment' : '') + ' ; décalage de fragment : 0', df);
    B.u8('Durée de vie (TTL) : ' + ip.ttl, ip.ttl);
    B.u8('Protocole : ' + ({ 1: 'ICMP (1)', 6: 'TCP (6)', 17: 'UDP (17)' })[proto], proto);
    const ckAt = B.pos; const ckField = B.u16('Somme de contrôle d’en-tête : ?', 0);
    B.put('Adresse source : ' + A.n2ip(ip.src), ipB(ip.src)); B.put('Adresse destination : ' + A.n2ip(ip.dst), ipB(ip.dst));
    const ipLayer = B.cur;
    if (ip.icmp) encIcmp(B, ip.icmp);
    else if (ip.tcp) encTcp(B, ip, ctx);
    else if (ip.udp) encUdp(B, ip, ctx);
    const total = B.pos - st;
    patch(B, lenAt, total); ipLayer.fields[2].label = 'Longueur totale : ' + total;
    const ck = csum(B.b.slice(st, st + 20)); patch(B, ckAt, ck); ckField.label = 'Somme de contrôle d’en-tête : ' + hex(ck) + ' [correcte]';
  }
  function encIcmp(B, c) {
    const t = ICMP_T[c.type] || [0, c.type];
    B.layer('icmp', 'Internet Control Message Protocol');
    const st = B.pos;
    B.u8('Type : ' + t[0] + ' (' + t[1] + ')', t[0]); B.u8('Code : 0', 0);
    const ckAt = B.pos; const ckf = B.u16('Somme de contrôle : ?', 0);
    if (c.type === 'echo-request' || c.type === 'echo-reply') {
      B.u16('Identifiant (BE) : ' + (c.id || 0) + ' (' + hex(c.id || 0) + ')', c.id || 0);
      B.u16('Numéro de séquence (BE) : ' + (c.seq || 0) + ' (' + hex(c.seq || 0) + ')', c.seq || 0);
      B.put('Données (32 octets) : abcdefghijklmnopqrstuvwabcdefghi', strB('abcdefghijklmnopqrstuvwabcdefghi'));
    } else B.u32('Inutilisé', 0);
    const ck = csum(B.b.slice(st)); patch(B, ckAt, ck); ckf.label = 'Somme de contrôle : ' + hex(ck) + ' [correcte]';
    B.end();
  }
  function pseudo4(ip, proto, len) { return ipB(ip.src).concat(ipB(ip.dst), [0, proto, len >>> 8, len & 255]); }
  function tcpFlagBits(fl) { let v = 0; for (const k of String(fl).split('-')) v |= TCP_F[k] || 0; return v; }
  function tcpFlagText(v) { return ['FIN', 'SYN', 'RST', 'PSH', 'ACK'].filter((k) => v & TCP_F[k]).sort((a, b) => ['SYN', 'FIN', 'RST', 'PSH', 'ACK'].indexOf(a) - ['SYN', 'FIN', 'RST', 'PSH', 'ACK'].indexOf(b)).join(', '); }
  function encTcp(B, ip, ctx) {
    const t = ip.tcp; const rel = ctx.rel || {};
    const opt = t.mss ? [2, 4, t.mss >>> 8, t.mss & 255] : [];
    const hl = 20 + opt.length; const fl = tcpFlagBits(t.flags);
    const payload = t.data ? appBytes(t.data) : [];
    B.layer('tcp', 'Transmission Control Protocol, Src Port: ' + t.sport + ', Dst Port: ' + t.dport + ', Seq: ' + (rel.seq != null ? rel.seq : t.seq || 0) + (fl & 16 ? ', Ack: ' + (rel.ack != null ? rel.ack : t.ack || 0) : '') + ', Len: ' + payload.length);
    const st = B.pos;
    B.u16('Port source : ' + t.sport, t.sport); B.u16('Port destination : ' + t.dport + (PORTNAME[t.dport] ? ' (' + PORTNAME[t.dport] + ')' : ''), t.dport);
    B.u32('Numéro de séquence : ' + (rel.seq != null ? rel.seq + ' (relatif), brut : ' + (t.seq >>> 0) : (t.seq >>> 0)), t.seq || 0);
    B.u32('Numéro d’acquittement : ' + (fl & 16 ? (rel.ack != null ? rel.ack + ' (relatif), brut : ' + (t.ack >>> 0) : (t.ack >>> 0)) : '0'), fl & 16 ? (t.ack || 0) : 0);
    B.u16('Longueur d’en-tête : ' + hl + ' octets (' + hl / 4 + ') ; drapeaux : ' + hex(fl, 3) + ' (' + tcpFlagText(fl) + ')', ((hl / 4) << 12) | fl,
      ['.... ...' + (fl & 16 ? '1' : '0') + ' .... = Acknowledgment: ' + (fl & 16 ? 'Set' : 'Not set'), '.... .... ' + (fl & 8 ? '1' : '0') + '... = Push: ' + (fl & 8 ? 'Set' : 'Not set'), '.... .... .' + (fl & 4 ? '1' : '0') + '.. = Reset: ' + (fl & 4 ? 'Set' : 'Not set'), '.... .... ..' + (fl & 2 ? '1' : '0') + '. = Syn: ' + (fl & 2 ? 'Set' : 'Not set'), '.... .... ...' + (fl & 1 ? '1' : '0') + ' = Fin: ' + (fl & 1 ? 'Set' : 'Not set')]);
    B.u16('Fenêtre : ' + (fl & 4 ? 0 : 64240), fl & 4 ? 0 : 64240);
    const ckAt = B.pos; const ckf = B.u16('Somme de contrôle : ?', 0);
    B.u16('Pointeur urgent : 0', 0);
    if (opt.length) B.put('Options : Maximum segment size : ' + t.mss + ' octets', opt);
    B.end();
    const segEnd = st + hl;
    if (payload.length) appLayer(B, t.data, ip);
    const seg = B.b.slice(st);
    const ck = csum(pseudo4(ip, 6, seg.length).concat(seg)); patch(B, ckAt, ck); ckf.label = 'Somme de contrôle : ' + hex(ck) + ' [correcte]';
    void segEnd;
  }
  function encUdp(B, ip, ctx) {
    const u = ip.udp;
    B.layer('udp', 'User Datagram Protocol, Src Port: ' + u.sport + ', Dst Port: ' + u.dport);
    const st = B.pos;
    B.u16('Port source : ' + u.sport + (PORTNAME[u.sport] ? ' (' + PORTNAME[u.sport] + ')' : ''), u.sport); B.u16('Port destination : ' + u.dport + (PORTNAME[u.dport] ? ' (' + PORTNAME[u.dport] + ')' : ''), u.dport);
    const lenAt = B.pos; const lf = B.u16('Longueur : ?', 0);
    const ckAt = B.pos; const ckf = B.u16('Somme de contrôle : ?', 0);
    B.end();
    if (u.dhcp) encDhcp(B, u.dhcp, ip);
    else if (u.dns) encDns(B, u.dns, u.sport === 53 || u.dns.a !== undefined && u.dport !== 53, ctx);
    const len = B.pos - st; patch(B, lenAt, len); lf.label = 'Longueur : ' + len;
    const ck = csum(pseudo4(ip, 17, len).concat(B.b.slice(st))) || 0xffff; patch(B, ckAt, ck); ckf.label = 'Somme de contrôle : ' + hex(ck) + ' [correcte]';
  }
  function encDhcp(B, x, ip) {
    const reply = x.op === 'OFFER' || x.op === 'ACK' || x.op === 'NAK';
    const mt = DHCP_T[x.op] || 1;
    B.layer('dhcp', 'Dynamic Host Configuration Protocol (' + (DHCP_N[mt] || x.op) + ')');
    B.u8('Type de message : ' + (reply ? 'Boot Reply (2)' : 'Boot Request (1)'), reply ? 2 : 1);
    B.u8('Type de matériel : Ethernet (0x01)', 1); B.u8('Longueur adresse matérielle : 6', 6); B.u8('Sauts : ' + (x.giaddr != null ? 1 : 0), x.giaddr != null ? 1 : 0);
    B.u32('Identifiant de transaction : ' + hex(x.xid, 8), x.xid);
    B.u16('Secondes écoulées : 0', 0); B.u16('Drapeaux : 0x8000, Broadcast', 0x8000);
    B.put('Adresse IP du client (ciaddr) : 0.0.0.0', [0, 0, 0, 0]);
    B.put('Votre adresse IP (yiaddr) : ' + (reply && x.yiaddr != null ? A.n2ip(x.yiaddr) : '0.0.0.0'), reply && x.yiaddr != null ? ipB(x.yiaddr) : [0, 0, 0, 0]);
    B.put('Adresse du serveur suivant (siaddr) : 0.0.0.0', [0, 0, 0, 0]);
    B.put('Adresse de l’agent relais (giaddr) : ' + (x.giaddr != null ? A.n2ip(x.giaddr) : '0.0.0.0'), x.giaddr != null ? ipB(x.giaddr) : [0, 0, 0, 0]);
    B.put('Adresse MAC du client : ' + macC(x.chaddr), macB(x.chaddr).concat(Array(10).fill(0)));
    B.put('Nom du serveur et fichier de démarrage : (non renseignés)', Array(192).fill(0));
    B.u32('Magic cookie : DHCP (0x63825363)', 0x63825363);
    B.put('Option (53) Type de message DHCP : ' + (DHCP_N[mt] || x.op) + ' (' + mt + ')', [53, 1, mt]);
    if (x.op === 'REQUEST' && x.req != null) B.put('Option (50) Adresse IP demandée : ' + A.n2ip(x.req), [50, 4].concat(ipB(x.req)));
    if (x.server != null && (reply || x.op === 'REQUEST')) B.put('Option (54) Identifiant du serveur DHCP : ' + A.n2ip(x.server), [54, 4].concat(ipB(x.server)));
    if (reply) {
      B.put('Option (51) Durée du bail : 86400 s (1 jour)', [51, 4, 0, 1, 81, 128]);
      if (x.mask) B.put('Option (1) Masque de sous-réseau : ' + x.mask, [1, 4].concat(ipB(A.ip2n(x.mask))));
      if (x.gw) B.put('Option (3) Routeur : ' + x.gw, [3, 4].concat(ipB(A.ip2n(x.gw))));
      if (x.dns) B.put('Option (6) Serveur DNS : ' + x.dns, [6, 4].concat(ipB(A.ip2n(x.dns))));
    } else B.put('Option (55) Liste de paramètres demandés : masque, routeur, DNS', [55, 3, 1, 3, 6]);
    B.u8('Option (255) Fin', 255);
    B.end(); void ip;
  }
  function dnsName(n) { const o = []; for (const p of n.split('.').filter(Boolean)) { o.push(p.length); for (const c of p) o.push(c.charCodeAt(0)); } o.push(0); return o; }
  function encDns(B, d, isReply, ctx) {
    const id = ctx.dnsId != null ? ctx.dnsId : (function () { let h = 7; for (const c of d.q) h = (h * 33 + c.charCodeAt(0)) & 0xffff; return h; })();
    const ans = isReply && d.a;
    B.layer('dns', 'Domain Name System (' + (isReply ? 'response' : 'query') + ')');
    B.u16('Identifiant de transaction : ' + hex(id), id);
    const flags = isReply ? (d.a ? 0x8180 : 0x8183) : 0x0100;
    B.u16('Drapeaux : ' + hex(flags) + (isReply ? (d.a ? ' Standard query response, No error' : ' Standard query response, No such name') : ' Standard query'), flags);
    B.u16('Questions : 1', 1); B.u16('Réponses : ' + (ans ? 1 : 0), ans ? 1 : 0); B.u16('Autorité : 0', 0); B.u16('Additionnels : 0', 0);
    B.put('Requête : ' + d.q + ' : type A, classe IN', dnsName(d.q).concat([0, 1, 0, 1]));
    if (ans) B.put('Réponse : ' + d.q + ' : type A, classe IN, TTL 300, adresse ' + d.a, [0xc0, 0x0c, 0, 1, 0, 1, 0, 0, 1, 44, 0, 4].concat(ipB(A.ip2n(d.a))));
    B.end();
  }
  function appBytes(data) {
    if (data.http) return strB(E.httpText(data.http));
    if (data.modbus) return E.modbusADU(data.modbus, !!data.modbus.reply);
    return [];
  }
  function appLayer(B, data) {
    if (data.http) {
      const txt = E.httpText(data.http);
      B.layer('http', 'Hypertext Transfer Protocol');
      const lines = txt.split('\r\n'); let i = 0;
      for (; i < lines.length; i++) {
        const ln = lines[i];
        if (ln === '' && i < lines.length - 1) { B.put('\\r\\n (fin des en-têtes)', [13, 10]); i++; break; }
        B.put(ln + '\\r\\n', strB(ln + (i < lines.length - 1 ? '\r\n' : '')));
      }
      const body = lines.slice(i).join('\r\n');
      if (body) B.put('Corps (' + body.length + ' octets) : ' + body, strB(body));
      B.end(); return;
    }
    if (data.modbus) {
      const m = data.modbus, reply = !!m.reply, adu = E.modbusADU(m, reply);
      B.layer('mbtcp', 'Modbus/TCP');
      B.u16('Identifiant de transaction : ' + (m.tid || 1), m.tid || 1); B.u16('Identifiant de protocole : 0 (Modbus)', 0);
      B.u16('Longueur : ' + (adu.length - 6), adu.length - 6); B.u8('Identifiant d’unité (esclave) : ' + m.unit, m.unit);
      B.end();
      B.layer('modbus', 'Modbus');
      const fc = m.exc ? m.fc | 0x80 : m.fc;
      B.u8('Code fonction : ' + (MB_FC[m.fc] || 'Fonction ' + m.fc) + ' (' + m.fc + ')' + (m.exc ? ' — exception' : ''), fc);
      const rest = adu.slice(8);
      if (m.exc) B.u8('Code d’exception : ' + (MB_EXC[m.exc] || m.exc) + ' (' + m.exc + ')', m.exc);
      else if (!reply) {
        if (m.fc === 6) { B.u16('Numéro de registre : ' + m.addr, m.addr); B.u16('Valeur : ' + m.values[0], m.values[0]); }
        else if (m.fc === 16) { B.u16('Adresse de départ : ' + m.addr, m.addr); B.u16('Nombre de registres : ' + m.values.length, m.values.length); B.u8('Nombre d’octets : ' + m.values.length * 2, m.values.length * 2); m.values.forEach((v, k) => B.u16('Registre ' + (m.addr + k) + ' : ' + v, v)); }
        else { B.u16('Adresse de départ : ' + m.addr, m.addr); B.u16((m.fc === 1 ? 'Nombre de bobines' : 'Nombre de mots') + ' : ' + m.qty, m.qty); }
      } else if (m.fc === 3 || m.fc === 4) { B.u8('Nombre d’octets : ' + m.values.length * 2, m.values.length * 2); m.values.forEach((v, k) => B.u16('Registre ' + ((m.addr != null ? m.addr : (ctxAddr(m) || 0)) + k) + ' : ' + v + ' (' + hex(v) + ')', v)); }
      else B.put('Données : ' + rest.map((x) => x.toString(16).padStart(2, '0')).join(' '), rest);
      B.end();
    }
  }
  function ctxAddr(m) { return m.reqAddr; }
  function encIp6(B, ip, ctx) {
    void ctx;
    const c = ip.icmp6 || {}; const t = ICMP6_T[c.type] || [0, c.type];
    B.layer('ipv6', 'Internet Protocol Version 6, Src: ' + A.ip6fmt(ip.src) + ', Dst: ' + A.ip6fmt(ip.dst));
    B.u32('0110 .... = Version : 6 ; classe de trafic 0x00 ; étiquette de flux 0x00000', 0x60000000);
    const lenAt = B.pos; const lf = B.u16('Longueur de la charge utile : ?', 0);
    B.u8('En-tête suivant : ICMPv6 (58)', 58); B.u8('Limite de sauts : ' + ip.hlim, ip.hlim);
    B.put('Adresse source : ' + A.ip6fmt(ip.src), ip6B(ip.src)); B.put('Adresse destination : ' + A.ip6fmt(ip.dst), ip6B(ip.dst));
    B.end();
    B.layer('icmpv6', 'Internet Control Message Protocol v6');
    const st = B.pos;
    B.u8('Type : ' + t[1] + ' (' + t[0] + ')', t[0]); B.u8('Code : 0', 0);
    const ckAt = B.pos; const ckf = B.u16('Somme de contrôle : ?', 0);
    if (c.type === 'echo-request' || c.type === 'echo-reply') {
      B.u16('Identifiant : ' + hex(c.id || 0), c.id || 0); B.u16('Séquence : ' + (c.seq || 0), c.seq || 0);
      B.put('Données (32 octets)', strB('abcdefghijklmnopqrstuvwabcdefghi'));
    } else if (c.type === 'ns' || c.type === 'na') {
      B.u32(c.type === 'na' ? 'Drapeaux : 0x60000000, Solicited, Override' : 'Réservé : 00000000', c.type === 'na' ? 0x60000000 : 0);
      B.put('Adresse cible : ' + A.ip6fmt(c.target), ip6B(c.target));
      if (c.lladdr) B.put('Option ICMPv6 (' + (c.type === 'ns' ? 'Source' : 'Target') + ' link-layer address : ' + macC(c.lladdr) + ')', [c.type === 'ns' ? 1 : 2, 1].concat(macB(c.lladdr)));
    } else B.u32('Inutilisé', 0);
    const len = B.pos - st; patch(B, lenAt, len); lf.label = 'Longueur de la charge utile : ' + len;
    const ps = ip6B(ip.src).concat(ip6B(ip.dst), [0, 0, len >>> 8, len & 255, 0, 0, 0, 58]);
    const ck = csum(ps.concat(B.b.slice(st))); patch(B, ckAt, ck); ckf.label = 'Somme de contrôle : ' + hex(ck) + ' [correcte]';
    B.end();
  }

  /* ------------------------- liste des trames (colonnes Wireshark) ------------------------- */
  function proto(fr) {
    if (fr.type === 'arp') return 'ARP';
    if (fr.type === 'ipv6') return 'ICMPv6';
    const ip = fr.ip || {};
    if (ip.icmp) return 'ICMP';
    if (ip.udp) return ip.udp.dhcp ? 'DHCP' : ip.udp.dns ? 'DNS' : 'UDP';
    if (ip.tcp) { const d = ip.tcp.data; return d && d.http ? 'HTTP' : d && d.modbus ? 'Modbus/TCP' : 'TCP'; }
    return 'IPv4';
  }
  // flux TCP : numéros relatifs (comme Wireshark)
  function analyze(caps, devName) {
    const streams = {}; let n = 0; const dnsIds = {};
    return caps.map((c, i) => {
      const fr = c.frame; const row = { no: i + 1, time: c.t, frame: fr, link: c.link, from: c.from, to: c.to };
      row.proto = proto(fr);
      if (fr.type === 'arp') { row.src = macC(fr.src); row.dst = fr.dst === BC ? 'Broadcast' : macC(fr.dst); }
      else if (fr.type === 'ipv6') { row.src = A.ip6fmt(fr.ip6.src); row.dst = A.ip6fmt(fr.ip6.dst); }
      else { row.src = A.n2ip(fr.ip.src); row.dst = A.n2ip(fr.ip.dst); }
      const ctx = {};
      if (fr.ip && fr.ip.tcp) {
        const t = fr.ip.tcp; const a = A.n2ip(fr.ip.src) + ':' + t.sport, b = A.n2ip(fr.ip.dst) + ':' + t.dport;
        const key = a < b ? a + '|' + b : b + '|' + a;
        const S = streams[key] || (streams[key] = { id: n++, isn: {} });
        if (S.isn[a] == null) S.isn[a] = /SYN/.test(t.flags) ? t.seq : (t.seq || 0) - 1;
        ctx.rel = { seq: ((t.seq || 0) - S.isn[a]) >>> 0 };
        if (S.isn[b] != null) ctx.rel.ack = ((t.ack || 0) - S.isn[b]) >>> 0; else if (/ACK/.test(t.flags)) ctx.rel.ack = 1;
        row.stream = S.id; row.rel = ctx.rel;
        if (t.data && t.data.modbus && t.data.modbus.reply) {         // adresse de départ : celle de la requête
          const req = S.lastMb; if (req) t.data.modbus.reqAddr = req.addr;
        } else if (t.data && t.data.modbus) S.lastMb = t.data.modbus;
      }
      if (fr.ip && fr.ip.udp && fr.ip.udp.dns) { const q = fr.ip.udp.dns.q + '|' + (fr.ip.udp.sport === 53 ? fr.ip.udp.dport : fr.ip.udp.sport); ctx.dnsId = dnsIds[q] || (dnsIds[q] = 0x1a2b + Object.keys(dnsIds).length * 0x101); }
      row.ctx = ctx;
      row.info = info(fr, ctx);
      row.enc = null;
      row.len = encode(fr, ctx).bytes.length;
      void devName;
      return row;
    });
  }
  function info(fr, ctx) {
    if (fr.type === 'arp') return fr.arp.op === 'request' ? 'Who has ' + A.n2ip(fr.arp.tpa) + '? Tell ' + A.n2ip(fr.arp.spa) : A.n2ip(fr.arp.spa) + ' is at ' + macC(fr.arp.sha);
    if (fr.type === 'ipv6') {
      const c = fr.ip6.icmp6; const t = ICMP6_T[c.type] || [0, c.type];
      if (c.type === 'ns') return 'Neighbor Solicitation for ' + A.ip6fmt(c.target) + (c.lladdr ? ' from ' + macC(c.lladdr) : '');
      if (c.type === 'na') return 'Neighbor Advertisement ' + A.ip6fmt(c.target) + ' (sol, ovr) is at ' + macC(c.lladdr || fr.src);
      return t[1] + (c.id != null ? ' id=' + hex(c.id) + ', seq=' + (c.seq || 0) : '') + ', hop limit=' + fr.ip6.hlim;
    }
    const ip = fr.ip;
    if (ip.icmp) { const t = ICMP_T[ip.icmp.type] || [0, ip.icmp.type]; return t[1] + (ip.icmp.id != null && /echo/.test(ip.icmp.type) ? '  id=' + hex(ip.icmp.id) + ', seq=' + (ip.icmp.seq || 0) + ', ttl=' + ip.ttl : ''); }
    if (ip.udp && ip.udp.dhcp) { const x = ip.udp.dhcp; return 'DHCP ' + (DHCP_N[DHCP_T[x.op]] || x.op) + ' - Transaction ID ' + hex(x.xid, 8); }
    if (ip.udp && ip.udp.dns) { const d = ip.udp.dns, rep = ip.udp.sport === 53; return 'Standard query ' + (rep ? 'response ' : '') + hex(ctx.dnsId || 0) + (rep && !d.a ? ' No such name' : '') + ' A ' + d.q + (rep && d.a ? ' A ' + d.a : ''); }
    if (ip.udp) return ip.udp.sport + ' → ' + ip.udp.dport + ' Len=0';
    if (ip.tcp) {
      const t = ip.tcp, r = ctx.rel || {};
      if (t.data && t.data.http) { const h = t.data.http; return h.status ? 'HTTP/1.1 ' + h.status + ' ' + h.reason + ' (' + (h.ctype || 'text/html') + ')' : (h.method || 'GET') + ' ' + (h.path || '/') + ' HTTP/1.1'; }
      if (t.data && t.data.modbus) { const m = t.data.modbus; return (m.reply ? 'Response' : 'Query') + ': Trans: ' + (m.tid || 1) + '; Unit: ' + m.unit + ', Func: ' + m.fc + ': ' + (MB_FC[m.fc] || '') + (m.exc ? '. Exception returned' : ''); }
      const fl = tcpFlagText(tcpFlagBits(t.flags));
      return t.sport + ' → ' + t.dport + ' [' + fl + '] Seq=' + (r.seq != null ? r.seq : t.seq) + (/ACK/.test(t.flags) ? ' Ack=' + (r.ack != null ? r.ack : t.ack) : '') + ' Win=' + (/RST/.test(t.flags) ? 0 : 64240) + ' Len=' + (t.len || 0) + (t.mss ? ' MSS=' + t.mss : '');
    }
    return '';
  }

  /* ------------------------- filtres d'affichage ------------------------- */
  // champs : valeur ou liste de valeurs (un filtre « == » est vrai si une des valeurs correspond)
  function fieldVals(row, name) {
    const fr = row.frame, ip = fr.ip, ip6 = fr.ip6, l4 = ip && (ip.tcp || ip.udp);
    const mac = (m) => macC(m);
    switch (name) {
      case 'eth.addr': return [mac(fr.src), mac(fr.dst)];
      case 'eth.src': return [mac(fr.src)];
      case 'eth.dst': return [mac(fr.dst)];
      case 'vlan.id': return fr.vlan != null ? [fr.vlan] : [];
      case 'arp.opcode': return fr.type === 'arp' ? [fr.arp.op === 'request' ? 1 : 2] : [];
      case 'arp.src.proto_ipv4': return fr.type === 'arp' ? [fr.arp.spa] : [];
      case 'arp.dst.proto_ipv4': return fr.type === 'arp' ? [fr.arp.tpa] : [];
      case 'ip.addr': return ip ? [ip.src, ip.dst] : [];
      case 'ip.src': return ip ? [ip.src] : [];
      case 'ip.dst': return ip ? [ip.dst] : [];
      case 'ip.ttl': return ip ? [ip.ttl] : [];
      case 'ip.proto': return ip ? [{ icmp: 1, tcp: 6, udp: 17 }[ip.proto]] : [];
      case 'ipv6.addr': return ip6 ? [ip6.src, ip6.dst] : [];
      case 'ipv6.src': return ip6 ? [ip6.src] : [];
      case 'ipv6.dst': return ip6 ? [ip6.dst] : [];
      case 'ipv6.hlim': return ip6 ? [ip6.hlim] : [];
      case 'icmp.type': return ip && ip.icmp ? [(ICMP_T[ip.icmp.type] || [])[0]] : [];
      case 'icmpv6.type': return ip6 && ip6.icmp6 ? [(ICMP6_T[ip6.icmp6.type] || [])[0]] : [];
      case 'tcp.port': return ip && ip.tcp ? [ip.tcp.sport, ip.tcp.dport] : [];
      case 'tcp.srcport': return ip && ip.tcp ? [ip.tcp.sport] : [];
      case 'tcp.dstport': return ip && ip.tcp ? [ip.tcp.dport] : [];
      case 'udp.port': return ip && ip.udp ? [ip.udp.sport, ip.udp.dport] : [];
      case 'udp.srcport': return ip && ip.udp ? [ip.udp.sport] : [];
      case 'udp.dstport': return ip && ip.udp ? [ip.udp.dport] : [];
      case 'tcp.stream': return row.stream != null ? [row.stream] : [];
      case 'tcp.seq': return row.rel ? [row.rel.seq] : [];
      case 'tcp.ack': return row.rel && row.rel.ack != null ? [row.rel.ack] : [];
      case 'tcp.len': return ip && ip.tcp ? [ip.tcp.len || 0] : [];
      case 'tcp.flags.syn': case 'tcp.flags.ack': case 'tcp.flags.fin': case 'tcp.flags.reset': case 'tcp.flags.push': {
        if (!(ip && ip.tcp)) return [];
        const bit = { syn: 2, ack: 16, fin: 1, reset: 4, push: 8 }[name.split('.')[2]];
        return [(tcpFlagBits(ip.tcp.flags) & bit) ? 1 : 0];
      }
      case 'dhcp.option.dhcp': case 'bootp.option.dhcp': return ip && ip.udp && ip.udp.dhcp ? [DHCP_T[ip.udp.dhcp.op]] : [];
      case 'dns.qry.name': return ip && ip.udp && ip.udp.dns ? [ip.udp.dns.q] : [];
      case 'http.request.method': return ip && ip.tcp && ip.tcp.data && ip.tcp.data.http && !ip.tcp.data.http.status ? [ip.tcp.data.http.method || 'GET'] : [];
      case 'http.response.code': return ip && ip.tcp && ip.tcp.data && ip.tcp.data.http && ip.tcp.data.http.status ? [ip.tcp.data.http.status] : [];
      case 'modbus.func_code': return ip && ip.tcp && ip.tcp.data && ip.tcp.data.modbus ? [ip.tcp.data.modbus.fc] : [];
      case 'mbtcp.unit_id': return ip && ip.tcp && ip.tcp.data && ip.tcp.data.modbus ? [ip.tcp.data.modbus.unit] : [];
      case 'frame.number': return [row.no];
    }
    return undefined;
  }
  const PROTOS = {
    eth: () => true, frame: () => true,
    arp: (r) => r.frame.type === 'arp', ip: (r) => !!r.frame.ip, ipv6: (r) => r.frame.type === 'ipv6',
    icmp: (r) => !!(r.frame.ip && r.frame.ip.icmp), icmpv6: (r) => r.frame.type === 'ipv6',
    tcp: (r) => !!(r.frame.ip && r.frame.ip.tcp), udp: (r) => !!(r.frame.ip && r.frame.ip.udp),
    dhcp: (r) => !!(r.frame.ip && r.frame.ip.udp && r.frame.ip.udp.dhcp), dns: (r) => !!(r.frame.ip && r.frame.ip.udp && r.frame.ip.udp.dns),
    http: (r) => !!(r.frame.ip && r.frame.ip.tcp && r.frame.ip.tcp.data && r.frame.ip.tcp.data.http),
    modbus: (r) => !!(r.frame.ip && r.frame.ip.tcp && r.frame.ip.tcp.data && r.frame.ip.tcp.data.modbus),
    vlan: (r) => r.frame.vlan != null,
  };
  PROTOS.bootp = PROTOS.dhcp; PROTOS.mbtcp = PROTOS.modbus;
  const OPS = ['==', '!=', '>=', '<=', '>', '<', 'eq', 'ne', 'gt', 'lt', 'ge', 'le', 'contains'];
  function tokenize(s) {
    const out = []; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '(' || c === ')') { out.push({ t: c }); i++; continue; }
      if (s.startsWith('&&', i) || s.startsWith('||', i)) { out.push({ t: s.substr(i, 2) }); i += 2; continue; }
      const op = ['==', '!=', '>=', '<=', '>', '<'].find((o) => s.startsWith(o, i));
      if (op) { out.push({ t: 'op', v: op }); i += op.length; continue; }
      if (c === '!') { out.push({ t: '!' }); i++; continue; }
      if (c === '"') { const j = s.indexOf('"', i + 1); if (j < 0) throw new Error('Guillemet non fermé'); out.push({ t: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue; }
      const m = s.slice(i).match(/^[A-Za-z0-9_.:\/-]+/);
      if (!m) throw new Error('Caractère inattendu « ' + c + ' »');
      const w = m[0]; i += w.length;
      const lw = w.toLowerCase();
      if (lw === 'and') out.push({ t: '&&' }); else if (lw === 'or') out.push({ t: '||' }); else if (lw === 'not') out.push({ t: '!' });
      else if (OPS.indexOf(lw) >= 0) out.push({ t: 'op', v: { eq: '==', ne: '!=', gt: '>', lt: '<', ge: '>=', le: '<=', contains: 'contains' }[lw] || lw });
      else out.push({ t: 'w', v: w });
    }
    return out;
  }
  // convertit la valeur écrite par l'utilisateur selon le champ
  function parseVal(field, raw) {
    if (/^(ip|arp)\.|\.proto_ipv4$/.test(field) && !/ttl|proto$/.test(field)) {
      const c = A.cidr(raw); if (c) return { net: c };
      const n = A.ip2n(raw); if (n === null) throw new Error('« ' + raw + ' » n’est pas une adresse IPv4 valide'); return { v: n };
    }
    if (/^ipv6\./.test(field) && !/hlim/.test(field)) { const c = A.ip6cidr(raw); if (c) return { net6: c }; const h = A.ip6parse(raw); if (!h) throw new Error('« ' + raw + ' » n’est pas une adresse IPv6 valide'); return { v: h }; }
    if (/^eth\./.test(field)) { const m = raw.toLowerCase().replace(/[:.-]/g, ''); if (!/^[0-9a-f]{12}$/.test(m)) throw new Error('« ' + raw + ' » n’est pas une adresse MAC valide'); return { v: macC(m) }; }
    if (/^(dns\.qry\.name|http\.request\.method)$/.test(field)) return { v: raw };
    if (/^(true|false)$/i.test(raw)) return { v: /true/i.test(raw) ? 1 : 0 };
    const n = /^0x[0-9a-f]+$/i.test(raw) ? parseInt(raw, 16) : /^\d+$/.test(raw) ? +raw : NaN;
    if (isNaN(n)) throw new Error('« ' + raw + ' » : valeur numérique attendue pour ' + field);
    return { v: n };
  }
  function compile(src) {
    src = String(src || '').trim();
    if (!src) return () => true;
    const tk = tokenize(src); let i = 0;
    const peek = () => tk[i], next = () => tk[i++];
    function expr() { let l = and(); while (peek() && peek().t === '||') { next(); const r = and(); const a = l; l = (x) => a(x) || r(x); } return l; }
    function and() { let l = not(); while (peek() && peek().t === '&&') { next(); const r = not(); const a = l; l = (x) => a(x) && r(x); } return l; }
    function not() { if (peek() && peek().t === '!') { next(); const f = not(); return (x) => !f(x); } return prim(); }
    function prim() {
      const t = next(); if (!t) throw new Error('Filtre incomplet');
      if (t.t === '(') { const e = expr(); const c = next(); if (!c || c.t !== ')') throw new Error('Parenthèse fermante manquante'); return e; }
      if (t.t !== 'w') throw new Error('Champ attendu avant « ' + (t.v || t.t) + ' »');
      const name = t.v.toLowerCase();
      if (peek() && peek().t === 'op') {
        const op = next().v; const vt = next();
        if (!vt || (vt.t !== 'w' && vt.t !== 'str')) throw new Error('Valeur attendue après ' + op);
        if (fieldVals({ frame: { src: BC, dst: BC } }, name) === undefined && !/^(ip|ipv6|tcp|udp|eth|arp|icmp|icmpv6|vlan|dns|http|dhcp|bootp|modbus|mbtcp|frame)\./.test(name)) throw new Error('Champ inconnu : ' + t.v);
        const val = parseVal(name, vt.v);
        return (row) => {
          const vals = fieldVals(row, name) || [];
          const eq = (x) => {
            if (val.net) return A.same(x, val.net.ip, val.net.len);
            if (val.net6) return A.ip6same(x, val.net6.ip, val.net6.len);
            return typeof x === 'string' && typeof val.v === 'string' ? x.toLowerCase() === val.v.toLowerCase() : x === val.v;
          };
          if (op === '==') return vals.some(eq);
          if (op === '!=') return !vals.some(eq);
          if (op === 'contains') return vals.some((x) => String(x).toLowerCase().indexOf(String(val.v).toLowerCase()) >= 0);
          return vals.some((x) => (op === '>' ? x > val.v : op === '<' ? x < val.v : op === '>=' ? x >= val.v : x <= val.v));
        };
      }
      if (PROTOS[name]) return PROTOS[name];
      const fv = fieldVals({ frame: { src: BC, dst: BC } }, name);
      if (fv !== undefined) return (row) => (fieldVals(row, name) || []).length > 0;
      throw new Error('Protocole ou champ inconnu : « ' + t.v + ' »');
    }
    const f = expr();
    if (i < tk.length) throw new Error('Élément inattendu : « ' + (tk[i].v || tk[i].t) + ' »');
    return f;
  }
  function filter(rows, src) { const f = compile(src); return rows.filter(f); }
  function check(src) { try { compile(src); return { ok: true }; } catch (e) { return { ok: false, error: e.message }; } }

  /* ------------------------- export .pcap (lisible par Wireshark) ------------------------- */
  function pcapFile(rows) {
    const parts = [];
    const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
    const u16 = (v) => [v & 255, (v >>> 8) & 255];
    parts.push(...u32(0xa1b2c3d4), ...u16(2), ...u16(4), ...u32(0), ...u32(0), ...u32(65535), ...u32(1));
    const t0 = 1765000000;   // origine arbitraire des horodatages
    for (const r of rows) {
      const b = encode(r.frame, r.ctx).bytes; const sec = Math.floor(r.time), us = Math.round((r.time - sec) * 1e6);
      parts.push(...u32(t0 + sec), ...u32(us), ...u32(b.length), ...u32(b.length), ...b);
    }
    return Uint8Array.from(parts);
  }
  function hexdump(bytes) {
    const out = [];
    for (let i = 0; i < bytes.length; i += 16) {
      const sl = Array.from(bytes.slice(i, i + 16));
      out.push({ off: i.toString(16).padStart(4, '0'), hex: sl.map((x) => x.toString(16).padStart(2, '0')), ascii: sl.map((x) => (x >= 32 && x < 127 ? String.fromCharCode(x) : '.')) });
    }
    return out;
  }

  return { encode, analyze, info, proto, compile, filter, check, pcapFile, hexdump, csum, tcpFlagText, tcpFlagBits, fieldVals, ICMP_T, ICMP6_T, MB_FC };
});
