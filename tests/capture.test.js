// Capture façon Wireshark : encodage des trames, sessions TCP, filtres, export .pcap, exercices d'analyse
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lab/net/pcap.js');
const X = require('../lab/net/capex.js');
const A = require('../lab/net/addr.js');
const { PcConsole } = require('../lab/net/pc.js');
const { build, pc } = require('./helpers.js');

function lan() {
  const n = build({ devices: [['pc', 'PC1'], ['switch', 'SW1'], ['server', 'SRV']], links: [['PC1', 'FastEthernet0', 'SW1', 'FastEthernet0/1'], ['SRV', 'FastEthernet0', 'SW1', 'FastEthernet0/2']] });
  pc(n, 'PC1', '192.168.1.10', '255.255.255.0', '', { dns: '192.168.1.20' });
  pc(n, 'SRV', '192.168.1.20', '255.255.255.0', '', { services: { http: true, modbus: true, dns: true }, dnsRecords: [{ name: 'web.lab', ip: '192.168.1.20' }] });
  n.setProbe(n.links[0].id, true);
  return n;
}

test('sonde : seules les trames du câble sondé sont capturées, la sonde est sauvegardée', () => {
  const n = lan();
  n.ping('PC1', '192.168.1.20', 1);
  assert.ok(n.captured().length >= 4);
  assert.ok(n.captured().every((c) => c.link === n.links[0].id));
  assert.deepEqual(n.toJSON().probes, [n.links[0].id]);
  n.setProbe(n.links[0].id, false); n.clearCapture(); n.ping('PC1', '192.168.1.20', 1);
  assert.equal(n.captured().length, 0);
});

test('session TCP complète : poignée de main, données, fermeture, numéros cohérents', () => {
  const n = lan();
  const r = n.session('PC1', '192.168.1.20', 80, { http: { method: 'GET', path: '/', host: 'web.lab' } });
  assert.equal(r.ok, true); assert.equal(r.resp.http.status, 200);
  const rows = P.analyze(n.captured()).filter((x) => x.frame.ip && x.frame.ip.tcp);
  const flags = rows.map((x) => P.tcpFlagText(P.tcpFlagBits(x.frame.ip.tcp.flags)));
  assert.deepEqual(flags, ['SYN', 'SYN, ACK', 'ACK', 'PSH, ACK', 'PSH, ACK', 'ACK', 'FIN, ACK', 'FIN, ACK', 'ACK']);
  // ack relatif = seq relatif de l'autre + données reçues
  const req = rows[3], rep = rows[4];
  assert.equal(rep.rel.ack, req.rel.seq + req.frame.ip.tcp.len);
  assert.equal(rows[8].rel.ack, rows[7].rel.seq + 1);
  assert.equal(n.session('PC1', '192.168.1.20', 8080, null).ok, false);
});

test('octets : sommes de contrôle IPv4, ICMP, TCP, UDP correctes ; trame Ethernet ≥ 60 octets', () => {
  const n = lan();
  n.ping('PC1', '192.168.1.20', 1); n.resolve('PC1', 'web.lab');
  n.session('PC1', '192.168.1.20', 502, { modbus: { tid: 1, unit: 1, fc: 3, addr: 0, qty: 2 } });
  for (const r of P.analyze(n.captured())) {
    const e = P.encode(r.frame, r.ctx), b = Array.from(e.bytes);
    assert.ok(b.length >= 60);
    const ip = e.layers.find((l) => l.id === 'ip'); if (!ip) continue;
    assert.equal(P.csum(b.slice(ip.start, ip.start + 20)), 0, 'en-tête IPv4 trame ' + r.no);
    const total = (b[ip.start + 2] << 8) | b[ip.start + 3];
    const l4 = b.slice(ip.start + 20, ip.start + total);
    const ps = b.slice(ip.start + 12, ip.start + 20).concat([0, b[ip.start + 9], l4.length >> 8, l4.length & 255]);
    if (b[ip.start + 9] === 1) assert.equal(P.csum(l4), 0, 'ICMP trame ' + r.no);
    else assert.equal(P.csum(ps.concat(l4)), 0, 'TCP/UDP trame ' + r.no);
  }
});

test('Modbus TCP : MBAP correct, exception sur adresse invalide, esclave inconnu muet', () => {
  const n = lan();
  const ok = n.session('PC1', '192.168.1.20', 502, { modbus: { tid: 3, unit: 1, fc: 3, addr: 1, qty: 2 } });
  assert.deepEqual(ok.resp.modbus.values, [1013, 450]);
  const adu = require('../lab/net/engine.js').modbusADU({ tid: 3, unit: 1, fc: 3, addr: 1, qty: 2 }, false);
  assert.deepEqual(adu, [0, 3, 0, 0, 0, 6, 1, 3, 0, 1, 0, 2]);
  assert.equal(n.session('PC1', '192.168.1.20', 502, { modbus: { tid: 4, unit: 1, fc: 3, addr: 40, qty: 2 } }).resp.modbus.exc, 2);
  assert.equal(n.session('PC1', '192.168.1.20', 502, { modbus: { tid: 5, unit: 7, fc: 3, addr: 0, qty: 1 } }).resp, null);
  const w = n.session('PC1', '192.168.1.20', 502, { modbus: { tid: 6, unit: 1, fc: 6, addr: 2, values: [777] } });
  assert.equal(w.resp.modbus.values[0], 777);
});

test('lignes façon Wireshark : protocoles, infos, numéros relatifs', () => {
  const n = lan();
  n.ping('PC1', '192.168.1.20', 1);
  n.session('PC1', '192.168.1.20', 80, { http: { method: 'GET', path: '/', host: 'web.lab' } });
  const rows = P.analyze(n.captured());
  assert.match(rows[0].info, /^Who has 192\.168\.1\.20\? Tell 192\.168\.1\.10$/);
  assert.equal(rows.find((r) => r.proto === 'ICMP').info.split(' ')[0], 'Echo');
  const syn = rows.find((r) => /\[SYN\]/.test(r.info)); assert.match(syn.info, /Seq=0 Win=64240 Len=0 MSS=1460/);
  assert.ok(rows.some((r) => r.info === 'GET / HTTP/1.1'));
  assert.ok(rows.some((r) => /^HTTP\/1\.1 200 OK/.test(r.info)));
});

test('filtres d’affichage : syntaxe Wireshark et messages d’erreur', () => {
  const n = lan();
  n.ping('PC1', '192.168.1.20', 1); n.resolve('PC1', 'web.lab');
  n.session('PC1', '192.168.1.20', 80, { http: { method: 'GET', path: '/', host: 'web.lab' } });
  const rows = P.analyze(n.captured());
  const cnt = (f) => P.filter(rows, f).length;
  assert.equal(cnt('arp'), rows.filter((r) => r.proto === 'ARP').length);
  assert.equal(cnt('icmp') + cnt('arp') + cnt('dns') + cnt('tcp'), rows.length);
  assert.equal(cnt('tcp.port==80'), cnt('tcp'));
  assert.equal(cnt('tcp.flags.syn==1 && tcp.flags.ack==0'), 1);
  assert.equal(cnt('ip.addr==192.168.1.0/24'), cnt('ip'));
  assert.equal(cnt('not (arp or icmp)'), cnt('dns') + cnt('tcp'));
  assert.equal(cnt('ip.src==192.168.1.10 && udp.dstport==53'), 1);
  assert.equal(cnt('dns.qry.name=="web.lab"'), 2);
  assert.equal(cnt('http.response.code==200'), 1);
  assert.equal(cnt('vlan.id==10'), 0);
  for (const bad of ['tcp.port==', 'ip.addr==999.1.1.1', 'foo', '(arp', 'tcp.port==abc'])
    assert.equal(P.check(bad).ok, false, bad);
  assert.equal(P.check('').ok, true);
});

test('export .pcap : en-tête global et enregistrements', () => {
  const n = lan(); n.ping('PC1', '192.168.1.20', 1);
  const rows = P.analyze(n.captured()); const f = P.pcapFile(rows);
  assert.deepEqual(Array.from(f.slice(0, 4)), [0xd4, 0xc3, 0xb2, 0xa1]);
  assert.equal(f[20], 1);                               // type de lien : Ethernet
  let off = 24, nrec = 0;
  while (off < f.length) { const len = f[off + 8] | (f[off + 9] << 8); off += 16 + len; nrec++; }
  assert.equal(off, f.length); assert.equal(nrec, rows.length);
});

test('PC : curl (HTTP) et mbpoll (Modbus TCP)', () => {
  const n = lan(); const c = new PcConsole(n, n.dev('PC1').id);
  assert.match(c.exec('curl -i http://192.168.1.20/'), /HTTP\/1\.1 200 OK/);
  assert.match(c.exec('mbpoll -a 1 -r 2 -c 2 192.168.1.20'), /\[2\]:\s+1013[\s\S]*\[3\]:\s+450/);
  assert.match(c.exec('mbpoll -r 1 192.168.1.20 321'), /OK/);
  assert.match(c.exec('mbpoll -r 1 -c 1 192.168.1.20'), /\[1\]:\s+321/);
  assert.match(c.exec('mbpoll -a 9 192.168.1.20'), /ne répond pas/);
});

test('au moins 10 exercices de capture, identifiants uniques', () => {
  assert.ok(X.LIST.length >= 10, X.LIST.length + ' exercices');
  assert.equal(new Set(X.LIST.map((x) => x.id)).size, X.LIST.length);
});
for (const ex of X.LIST) {
  test('capture « ' + ex.title + ' » : la bonne réponse est acceptée, une mauvaise refusée', () => {
    const p = X.prepare(ex);
    assert.ok(p.rows.length > 0, 'capture vide');
    ex.qs.forEach((q, i) => {
      const exp = p.expected[i];
      assert.ok(exp !== undefined && exp !== null, 'réponse attendue absente : ' + q.q);
      const good = q.kind === 'filter' ? q.model : q.kind === 'choice' ? exp : q.kind === 'frames' ? exp.join(', ') : q.kind === 'text' ? exp[0] : String(exp);
      assert.ok(good !== undefined && good !== '', 'pas de réponse modèle : ' + q.q);
      assert.equal(X.grade(q, good, exp, p.rows).ok, true, q.q + ' → ' + good);
      const bad = q.kind === 'choice' ? (exp + 1) % q.options.length : q.kind === 'frames' ? exp.map((x) => x + 1).join(',') : q.kind === 'ip' ? '10.9.9.9' : q.kind === 'mac' ? '00:00:00:00:00:01' : q.kind === 'filter' ? 'frame.number==999' : q.kind === 'number' ? String(Number(exp) + 1) : 'zzz';
      assert.equal(X.grade(q, bad, exp, p.rows).ok, false, q.q + ' accepte ' + bad);
    });
    assert.ok(ex.explain && ex.brief);
  });
}

test('wire.js lit NetCapEx à l’appel (Labo réseau ouvert avant la capture)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'lab', 'net', 'wire.js'), 'utf8');
  // Le Labo réseau charge wire.js sans capex.js : une copie figée au chargement vaudrait undefined.
  assert.doesNotMatch(src, /=\s*window\.NetCapEx\s*[,;]/);
  assert.match(src, /get LIST\(\)\s*\{\s*return window\.NetCapEx\.LIST/);
});
