// Outils rapides (data/quick.js, data/quickref.js) : chaque résultat est vérifié par une DEUXIÈME méthode
// (moteur d'adresses du simulateur, CLI Cisco simulée, SQLite, registre des ports du système, valeurs connues).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Q = require('../data/quick.js');
const REF = require('../data/quickref.js');
const A = require('../lab/net/addr.js');
const { build } = require('./helpers.js');
const { Console } = require('../lab/net/cli.js');

const root = path.join(__dirname, '..');
const sp = (s) => String(s).replace(/[\u202f\u00a0]/g, ' ');
const one = (q) => { const c = Q.calc(q); assert.equal(c.length, 1, q + ' → ' + c.length + ' carte(s)'); return c[0]; };
const row = (c, label) => { const r = c.rows.find((x) => x[0] === label); assert.ok(r, c.title + ' : ligne « ' + label + ' » absente (' + c.rows.map((x) => x[0]).join(', ') + ')'); return sp(r[1]); };

test('adresses : 3000 tirages identiques au moteur du simulateur réseau, méthode du pas comprise', () => {
  let seed = 7; const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let i = 0; i < 3000; i++) {
    const ip = [1 + rnd(223), rnd(256), rnd(256), rnd(256)].join('.'), len = 8 + rnd(23), n = A.ip2n(ip), c = one(ip + '/' + len);
    assert.equal(row(c, 'Réseau'), A.n2ip(A.net(n, len)) + '/' + len);
    assert.equal(row(c, 'Masque'), A.n2ip(A.len2mask(len)));
    assert.equal(row(c, 'Diffusion'), A.n2ip(A.bcast(n, len)));
    assert.equal(row(c, 'Première machine'), A.n2ip(A.net(n, len) + 1));
    assert.equal(row(c, 'Dernière machine'), A.n2ip(A.bcast(n, len) - 1));
    assert.equal(row(c, 'Machines possibles').replace(/ /g, ''), String(2 ** (32 - len) - 2));
    assert.equal(row(c, 'Masque générique'), A.n2ip(~A.len2mask(len) >>> 0));
    const last = c.how[c.how.length - 1];
    assert.ok(last.includes('**' + A.n2ip(A.net(n, len)) + '**') && last.includes('**' + A.n2ip(A.bcast(n, len)) + '**'), ip + '/' + len + ' : ' + last);
  }
});

test('adresses : méthode rédigée, cas particuliers et erreurs', () => {
  const c = one('192.168.10.77/26');
  assert.deepEqual(c.how, ['Le masque s’arrête dans le **4e octet** : il y vaut 192.', 'Pas = 256 − 192 = **64** : les réseaux commencent à 0, 64, 128, 192.', '77 est entre 64 et 127 → réseau **192.168.10.64**, diffusion **192.168.10.127**.']);
  assert.match(one('172.16.45.10/20').how[2], /45 est entre 32 et 47 → réseau \*\*172\.16\.32\.0\*\*, diffusion \*\*172\.16\.47\.255\*\*/);
  assert.equal(one('192.168.10.77 255.255.255.192').title, '192.168.10.77/26');
  assert.match(one('192.168.10.64/26').note, /du réseau/); assert.match(one('192.168.10.127/26').note, /de diffusion/);
  assert.equal(one('10.0.0.0/31').rows.find((r) => r[0] === 'Diffusion'), undefined);
  assert.match(row(one('10.1.1.1/32'), 'Adresses'), /une seule machine/);
  assert.match(one('192.168.1.300/24').note, /0 à 255/); assert.match(one('192.168.1.3/33').note, /\/32/);
  for (const [ip, t] of [['10.2.3.4', 'privée'], ['172.31.255.1', 'privée'], ['172.32.0.1', 'publique'], ['192.168.0.1', 'privée'], ['8.8.8.8', 'publique'], ['169.254.3.3', 'APIPA'], ['127.0.0.1', 'boucle'], ['224.0.0.5', 'multidiffusion'], ['255.255.255.255', 'diffusion'], ['100.64.0.1', 'CGNAT'], ['203.0.113.9', 'documentation']]) {
    const cards = Q.calc(ip), ty = cards[0].rows.find((r) => r[0] === 'Type'); if (ip === '255.255.255.255') continue;
    assert.ok(ty[1].includes(t), ip + ' : ' + ty[1]);
  }
  assert.equal(one('192.168.1.10 192.168.1.200 /26').title, 'Réseaux différents');
  assert.equal(one('192.168.1.10/24 192.168.1.200').title, 'Même réseau');
});

test('masques, nombre de machines et découpage', () => {
  for (let l = 1; l <= 32; l++) { assert.equal(row(one('/' + l), 'Masque'), A.n2ip(A.len2mask(l))); if (l >= 8) assert.equal(one(A.n2ip(A.len2mask(l))).title, 'Masque /' + l); }
  assert.equal(one('masque 26').title, 'Masque /26'); assert.equal(one('0.0.0.63').title, 'Masque générique 0.0.0.63 = /26');
  assert.match(row(one('/20'), 'Pas entre deux réseaux'), /^16 \(sur le 3e octet\)/); assert.match(row(one('/26'), 'Pas entre deux réseaux'), /^64 \(sur le 4e octet\)/);
  for (const [n, l] of [[1, 30], [2, 30], [3, 29], [6, 29], [7, 28], [14, 28], [30, 27], [31, 26], [60, 26], [62, 26], [63, 25], [126, 25], [127, 24], [254, 24], [255, 23], [500, 23], [1000, 22]]) assert.equal(row(one(n + ' machines'), 'Masque à choisir'), '/' + l, n + ' machines');
  assert.equal(one('60 hôtes').kind, 'hosts'); assert.equal(one('réseau pour 60 postes').kind, 'hosts');
  const s = one('192.168.1.0/24 en 4'); assert.match(row(s, 'Nouveau masque'), /^\/26/); assert.match(row(s, 'Réseau 3'), /^192\.168\.1\.128\/26 : machines de 192\.168\.1\.129 à 192\.168\.1\.190$/);
  assert.match(row(one('10.0.0.0/8 en 5'), 'Nouveau masque'), /^\/11/); assert.match(one('192.168.1.0/29 en 8').note, /Impossible/);
  assert.equal(Q.masks().length, 23); assert.equal(Q.masks()[18].len, 26);
});

test('bases : décimal, hexadécimal, binaire, signé, octets', () => {
  for (const q of ['202 en binaire', '0xCA', '0b11001010', 'hexa CA', 'ca en décimal', 'convertir 202 en hexa', 'binaire 1100 1010', '11001010']) { const c = one(q); assert.equal(row(c, 'Décimal'), '202', q); assert.equal(row(c, 'Hexadécimal'), '0xCA', q); assert.equal(row(c, 'Binaire'), '1100 1010', q); }
  for (let n = 1; n < 65536; n += 97) { const c = one(n + ' en hexa'); assert.equal(parseInt(row(c, 'Hexadécimal'), 16), n); assert.equal(parseInt(row(c, 'Binaire').replace(/ /g, ''), 2), n); assert.equal(c.how[0].match(/= (.*)\./)[1].split(' + ').reduce((s, x) => s + +x, 0), n); }
  assert.equal(Q.calc('1010').length, 2, 'ambigu : binaire ET décimal'); assert.equal(row(Q.calc('1010')[0], 'Décimal'), '10');
  for (const n of [-1, -5, -128, -129, -32768]) { const c = one(String(n)), w = n >= -128 ? 8 : 16, b = Buffer.alloc(2); if (w === 8) b.writeInt8(n); else b.writeInt16BE(n); assert.equal(row(c, 'Hexadécimal'), '0x' + b.toString('hex').slice(0, w / 4).toUpperCase(), String(n)); }
  assert.equal(row(one('200'), 'Lu en signé (8 bits)'), '−56');
  assert.equal(row(one('c0 a8 0a 0a'), 'Adresse IPv4'), '192.168.10.10'); assert.equal(row(one('01 2C'), 'Valeur sur 16 bits').split(' ')[0], '300');
  assert.match(row(one('1796803200'), 'Horodatage Unix'), /^mercredi 09\/12\/2026 à 08:00:00 UTC$/);
  assert.match(row(one('ff:ff:ff:ff:ff:ff'), 'Destinataires'), /diffusion/); assert.match(row(one('01:00:5e:00:00:05'), 'Destinataires'), /groupe/); assert.match(row(one('00:1b:21:3a:4f:10'), 'Origine'), /fabricant/);
});

test('unités : débits, tailles, durées, dBm, fréquences', () => {
  assert.equal(row(one('100 Mbit/s en Mo/s'), 'En octets'), '12,5 Mo/s'); assert.equal(row(one('100 Mbps'), 'En octets'), '12,5 Mo/s'); assert.equal(row(one('12,5 MB/s'), 'En bits'), '100 Mbit/s');
  assert.equal(row(one('4 Mio'), 'En octets'), '4,194 Mo = 4 194 304 octets'); assert.equal(row(one('1 ko'), 'En bits'), '8 kbit');
  assert.equal(row(one('25 Mo à 10 Mbit/s'), 'Durée'), '20 s'); assert.equal(row(one('700 Mo 8 Mbit/s'), 'Durée'), '11 min 40 s'); assert.equal(row(one('1 Go à 1 Gbit/s'), 'Durée'), '8 s');
  for (const [d, p] of [['20 dBm', '100 mW'], ['0 dBm', '1 mW'], ['30 dBm', '1 W'], ['14 dBm', '25,12 mW'], ['-90 dBm', '1 pW']]) assert.equal(row(one(d), 'Puissance'), p, d);
  assert.equal(row(one('100 mW'), 'En dBm'), '20 dBm'); assert.equal(row(one('1 W'), 'En dBm'), '30 dBm'); assert.equal(row(one('3 dB'), 'Rapport de puissances'), '× 1,995');
  assert.equal(row(one('2,4 GHz'), 'Longueur d’onde'), '125 mm'); assert.equal(row(one('868 MHz'), 'Longueur d’onde'), '345,6 mm'); assert.equal(row(one('50 Hz'), 'Période'), '20 ms'); assert.equal(row(one('20 ms'), 'Fréquence'), '50 Hz');
  assert.equal(Q.si(0.00000047, 'F'), '470 nF'); assert.equal(Q.si(1591.549, 'Hz'), '1,592 kHz'); assert.equal(sp(Q.nf(1234567)), '1 234 567'); assert.equal(Q.nf(-0.5), '−0,5'); assert.equal(Q.nf(0.0999999), '0,1');
  assert.equal(Q.parseSI('4,7k'), 4700); assert.ok(Math.abs(Q.parseSI('100n') - 1e-7) < 1e-20); assert.equal(Q.parseSI('2.4 GHz'), 2.4e9); assert.equal(Q.parseSI('5 V'), 5); assert.equal(Q.parseSI('20mA'), 0.02); assert.ok(isNaN(Q.parseSI('abc')));
  for (const [t, u, x] of [['100 m', 'm', 100], ['2 km', 'm', 2000], ['12 mm', 'm', 0.012], ['20 ms', 's', 0.02], ['20m', 's', 0.02], ['4,7 kΩ', 'Ω', 4700], ['4.7kohm', 'Ω', 4700], ['25 Mo', 'octets', 25e6], ['10 Mbit/s', 'bit/s', 1e7], ['9600 bps', 'bit/s', 9600], ['-90 dBm', 'dBm', -90], ['868 mhz', 'Hz', 868e6], ['10 mbit/s', 'bit/s', 1e7], ['25 mo', 'octets', 25e6], ['25 mW', 'W', 0.025], ['0,25', '', 0.25], ['1e-7', 'F', 1e-7]]) assert.ok(Math.abs(Q.parseSI(t, u) - x) <= 1e-12 * Math.max(1, Math.abs(x)) || Q.parseSI(t, u) === x, t + ' → ' + Q.parseSI(t, u));
  for (const [t, u] of [['5 A', 'V'], ['5 V', 'Ω'], ['3 s', 'Hz'], ['', 'V']]) assert.ok(isNaN(Q.parseSI(t, u)), t + ' pour ' + u);
});

test('texte ordinaire : jamais de calcul hors sujet', () => {
  for (const q of ['', ' ', 'vlan', 'ssh', 'face', 'cable', 'de', 'deca', 'bad', 'include', 'routage statique', 'RS485', 'IPv4', 'wpa2', '802.1q', 'fa0/1', 'i2c', '8n1', 'JOIN', '<img src=x onerror=alert(1)>', 'x'.repeat(5000), '1.2.3', '9'.repeat(40), '/99', '0 machines']) assert.deepEqual(Q.calc(q).map((c) => c.kind), [], q.slice(0, 30));
});

test('ports : comparés au registre du système quand il est disponible, et au cours de l’appli', () => {
  assert.equal(new Set(REF.PORTS.map((p) => p[0])).size, REF.PORTS.length);
  assert.deepEqual(REF.PORTS.map((p) => p[0]), REF.PORTS.map((p) => p[0]).sort((a, b) => a - b));
  const files = ['C:/Windows/System32/drivers/etc/services', '/etc/services'].filter((f) => fs.existsSync(f)); if (!files.length) return;
  const reg = {}; for (const l of fs.readFileSync(files[0], 'utf8').split('\n')) { const m = l.match(/^(\S+)\s+(\d+)\/(tcp|udp)\s*([^#]*)/); if (m) (reg[m[2]] = reg[m[2]] || new Set()).add(m[1].toLowerCase()); }
  const names = { 20: 'ftp-data', 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 67: 'bootps', 68: 'bootpc', 69: 'tftp', 80: 'http', 88: 'kerberos', 110: 'pop3', 123: 'ntp', 161: 'snmp', 162: 'snmptrap', 389: 'ldap', 443: 'https', 445: 'microsoft-ds', 514: 'syslog', 636: 'ldaps', 993: 'imaps', 995: 'pop3s', 1433: 'ms-sql-s', 1812: 'radius', 1813: 'radacct', 3389: 'ms-wbt-server' };
  let n = 0; for (const p in names) { assert.ok(REF.PORTS.some((x) => x[0] === +p), p); if (reg[p]) { if (reg[p].has(names[p])) n++; } }
  assert.ok(n >= 18, n + ' ports confirmés par le registre du système');
});

test('commandes Cisco : acceptées par la CLI du simulateur, dans le mode annoncé', () => {
  const bad = []; let done = 0;
  const ENTER = { user: [], priv: ['enable'], conf: ['enable', 'conf t'], if: ['enable', 'conf t', 'int g0/1'], sub: ['enable', 'conf t', 'int g0/0.10'], swif: ['enable', 'conf t', 'int fa0/5'], vlan: ['enable', 'conf t', 'vlan 10'], router: ['enable', 'conf t', 'router ospf 1'], dhcp: ['enable', 'conf t', 'ip dhcp pool LAN10'], line: ['enable', 'conf t', 'line vty 0 4'] };
  const SWITCH = /^(show (vlan|interfaces trunk|mac|spanning)|vlan |interface range|name |switchport|spanning)/;
  const SETUP = { 'crypto key generate rsa': ['hostname R1', 'ip domain-name lycee.local'] };
  for (const [sys, mode, cmd] of REF.CMDS) {
    if (sys !== 'cisco') continue; assert.ok(ENTER[mode], 'mode ' + mode);
    const net = build({ devices: [['router', 'R1'], ['switch', 'S1']], links: [] });   // équipement neuf : aucun mot de passe posé par la commande précédente
    const c = new Console(net, net.dev(SWITCH.test(cmd) ? 'S1' : 'R1').id); for (const l of ENTER[mode].concat(SETUP[cmd] || [])) c.exec(l);
    const want = { user: '>', priv: '#', conf: '(config)#', if: '(config-if)#', sub: '(config-subif)#', swif: '(config-if)#', vlan: '(config-vlan)#', router: '(config-router)#', dhcp: '(dhcp-config)#', line: '(config-line)#' }[mode];
    assert.ok(c.prompt().endsWith(want), cmd + ' : invite ' + c.prompt() + ' au lieu de ' + want);
    const out = String(c.exec(cmd) || ''); if (/% ?(Invalid|Incomplete|Ambiguous|Unknown|Unrecognized)|non reconnue|invalide|incompl/i.test(out)) bad.push(mode + ' | ' + cmd + ' → ' + out.trim().split('\n').pop()); else done++;
  }
  assert.deepEqual(bad, []); assert.ok(done >= 55, done + ' commandes');
});

test('requêtes SQL : exécutées par SQLite avec le résultat attendu', async () => {
  const SQL = await require('sql.js')(), db = new SQL.Database();
  db.exec("CREATE TABLE Capteur(id INTEGER PRIMARY KEY, nom TEXT, salle TEXT); CREATE TABLE Mesure(id INTEGER PRIMARY KEY, capteur_id INTEGER, valeur REAL, ts TEXT); INSERT INTO Capteur VALUES (1,'temp1','B12'),(2,'hum1','B12'),(3,'temp2','A01'); INSERT INTO Mesure VALUES (10,1,30,'x'),(11,1,28,'x'),(12,2,12,'x');");
  const L = REF.CMDS.filter((c) => c[0] === 'sql').map((c) => c[2]), run = (re) => { const q = L.find((x) => re.test(x)); assert.ok(q, String(re)); const r = db.exec(q); return r[0] ? r[0].values : []; };
  assert.deepEqual(run(/ORDER BY/), [['hum1', 'B12'], ['temp1', 'B12']]); assert.equal(run(/Mesure M JOIN/).length, 3); assert.deepEqual(run(/LEFT JOIN/).filter((r) => r[1] === null), [['temp2', null]]);
  assert.deepEqual(run(/HAVING/), [[1, 29]]); assert.deepEqual(run(/COUNT\(\*\)/), [[3]]); assert.equal(run(/LIKE/).length, 2);
  run(/^INSERT/); assert.deepEqual(run(/COUNT\(\*\)/), [[4]]); run(/^UPDATE/); assert.deepEqual(db.exec('SELECT salle FROM Capteur WHERE id=3')[0].values, [['C04']]); run(/^DELETE/); assert.deepEqual(run(/COUNT\(\*\)/), [[3]]);
});

test('formules : exemple cohérent, chaque grandeur recalculée à partir des autres, LaTeX valide', () => {
  const katex = require('../vendor/katex/katex.min.js');
  assert.equal(new Set(REF.FORMULAS.map((f) => f.id)).size, REF.FORMULAS.length); let n = 0;
  for (const f of REF.FORMULAS) {
    katex.renderToString(f.f, { throwOnError: true, strict: (c) => (c === 'unicodeTextInMathMode' ? 'ignore' : 'error') });
    assert.deepEqual(Object.keys(f.ex).sort(), f.v.map((v) => v[0]).sort(), f.id);
    for (const k in f.s) {
      const inp = {}; for (const [v] of f.v) if (v !== k) inp[v] = String(f.ex[v]);
      const r = Q.solve(f.id, inp); assert.ok(!r.err, f.id + '.' + k + ' : ' + r.err);
      assert.ok(Math.abs(r.value - f.ex[k]) <= 1e-9 * Math.max(1, Math.abs(f.ex[k])), f.id + '.' + k + ' : ' + r.value + ' au lieu de ' + f.ex[k]); n++;
    }
  }
  assert.ok(n >= 80, n + ' calculs');
  // valeurs de référence calculées à la main
  const v = (id, o) => Q.solve(id, o).text;
  assert.equal(v('fc', { R: '1k', C: '100n' }), '1,592 kHz'); assert.equal(v('fspl', { d: '100', f: '2,4G' }), '80,04 dB'); assert.equal(v('can', { V: '5', n: '10' }), '4,883 mV');
  assert.equal(v('led', { Ua: '5', Ul: '2', I: '20m' }), '150 Ω'); assert.equal(v('courant', { x: '25', a: '0', b: '100' }), '8 mA'); assert.equal(v('dbm', { P: '25m' }), '13,98 dBm'); assert.equal(v('hotes', { n: '26' }), '62');
  assert.match(Q.solve('ohm', { U: '5' }).err, /sauf celle/); assert.match(Q.solve('ohm', { U: '5', R: '1', I: '2' }).err, /vide/); assert.match(Q.solve('ohm', { U: 'cinq', R: '1' }).err, /comprends pas/); assert.match(Q.solve('ohm', { U: '5 A', R: '1' }).err, /unité attendue : V/); assert.equal(v('echo', { L: '', v: '2e8', t: '500n' }), '50 m'); assert.match(Q.solve('diviseur', { Us: '6', Ue: '5', R1: '1k' }).err, /pas possibles/);
});

test('recherche : la bonne fiche arrive en premier', () => {
  const first = (q) => { const r = Q.find(q)[0]; return r ? r.type + ':' + (r.type === 'cmd' ? r.d[2] : r.type === 'for' ? r.d.id : r.d[0]) : ''; };
  for (const [q, w] of [['443', 'port:443'], ['port 443', 'port:443'], ['ssh port', 'port:22'], ['port mqtt', 'port:1883'], ['404', 'http:404'], ['enable secret', 'cmd:enable secret MonSecret'], ['commande vlan', 'cmd:vlan 10'], ['sauvegarder cisco', 'cmd:copy running-config startup-config'], ['route par défaut cisco', 'cmd:ip route 0.0.0.0 0.0.0.0 203.0.113.1'], ['fréquence de coupure', 'for:fc'], ['loi d’ohm', 'for:ohm'], ['bilan de liaison', 'for:liaison'], ['quantum', 'for:can'], ['VLAN', 'sig:VLAN'], ['DMZ', 'sig:DMZ'], ['c’est quoi le NAT', 'sig:NAT'], ['droits fichier', 'cmd:chmod 640 fichier']]) assert.equal(first(q), w, q);
  assert.ok(Q.find('ouvrir port').some((r) => r.type === 'cmd' && /iptables/.test(r.d[2])));
  Q.setLexicon([['a-net', 'throughput', 'débit réel', 'The throughput is low.']]); assert.equal(Q.find('throughput')[0].type, 'mot'); assert.equal(Q.find('débit réel')[0].type, 'mot'); Q.setLexicon([]);
  assert.equal(first('masque'), 'outil:Table des masques'); assert.ok(Q.find('sous-réseau').some((r) => r.d[2] === '#labo/outil/ip')); assert.equal(first('crc'), 'sig:CRC');
  assert.equal(Q.answer('443').refFirst, true); assert.equal(Q.answer('202').refFirst, false); assert.deepEqual(Q.find('zzzzz'), []);
});

test('appli : outils chargés, disponibles hors ligne, reliés au menu, à la recherche et au raccourci', () => {
  const read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), html = read('index.html'), app = read('app.js'), sw = read('sw.js');
  for (const f of ['data/quickref.js', 'data/quick.js']) { assert.ok(html.includes('src="' + f + '?v='), f + ' dans index.html'); assert.ok(sw.includes("'./" + f + "'"), f + ' dans sw.js'); }
  assert.ok(html.indexOf('data/quickref.js') < html.indexOf('data/quick.js') && html.indexOf('data/quick.js') < html.indexOf('src="app.js'), 'ordre de chargement');
  assert.match(app, /case 'outils':vOutils\(/); assert.match(app, /navA\('outils'/); assert.match(app, /A=qkAnswer\(q,4\)/);
  assert.ok(JSON.parse(read('manifest.webmanifest')).shortcuts.some((s) => /#outils$/.test(s.url)));
  const lab = read('lab/core.js'); for (const t of Q.TOOLS) { const m = t[2].match(/^#labo\/outil\/(\w+)$/); if (m) assert.ok(lab.includes(t[2]), t[2]); else assert.match(t[2], /^#outils\//); }
});
