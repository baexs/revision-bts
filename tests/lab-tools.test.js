// Terminal Linux simulé, outils (IP, trames, Modbus), générateur et UML.
const test = require('node:test');
const assert = require('node:assert/strict');
global.NetAddr = require('../lab/net/addr.js');
const TC = require('../lab/linux/all.js');
const Tools = require('../lab/tools.js');
const Gen = require('../lab/gen.js');
const Uml = require('../lab/uml.js');

test('terminal : fichiers, droits, tubes, redirections', () => {
  const t = new TC.TermSim();
  assert.equal(t.prompt(), 'etudiant@srv-ciel:~$ ');
  assert.match(t.exec('ls -l'), /-rw-r--r-- 1 etudiant/);
  assert.equal(t.exec('cat /root/x'), 'cat: /root/x: Aucun fichier ou dossier de ce type');
  assert.match(t.exec('ls /root'), /Permission non accordée/);
  assert.equal(t.exec('grep -c T1 mesures.csv'), '3');
  assert.equal(t.exec('cat mesures.csv | grep T1 | wc -l'), '3');
  t.exec('echo "bonjour" > a.txt'); t.exec('echo "suite" >> a.txt');
  assert.equal(t.exec('cat a.txt'), 'bonjour\nsuite');
  assert.match(t.exec('chown root a.txt'), /Opération non permise/);
  assert.equal(t.exec('sudo chown root:root a.txt'), '');
  assert.match(t.exec('echo x > a.txt'), /Permission non accordée/);   // la redirection n'est pas faite en root
  t.exec('chmod u+x script.sh'); assert.equal(t.node('/home/etudiant/script.sh').mode, 0o744);
  t.exec('chmod 750 script.sh'); assert.equal(t.node('/home/etudiant/script.sh').mode, 0o750);
  assert.match(t.exec('ip a'), /inet 192\.168\.1\.20\/24/);
  assert.match(t.exec('ping -c 2 8.8.8.8'), /2 received, 0% packet loss/);
  assert.match(t.exec('ping 10.9.9.9'), /100% packet loss/);
  assert.match(t.exec('commande-inconnue'), /commande introuvable/);
});

test('terminal : iptables à états, politique par défaut, ping bloqué par OUTPUT', () => {
  const t = new TC.TermSim();
  assert.match(t.exec('iptables -L'), /Permission denied/);
  assert.equal(t.exec('sudo iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT'), '');
  assert.equal(t.exec('sudo iptables -A INPUT -p tcp -s 192.168.1.0/24 --dport 22 -j ACCEPT'), '');
  assert.equal(t.exec('sudo iptables -P INPUT DROP'), '');
  assert.match(t.exec('paquet INPUT tcp 192.168.1.10 192.168.1.20 22'), /ACCEPTÉ.*règle 2/);
  assert.match(t.exec('paquet INPUT tcp 203.0.113.9 192.168.1.20 22'), /REFUSÉ.*politique par défaut DROP/);
  assert.match(t.exec('sudo iptables -A INPUT --dport 80 -j ACCEPT'), /précisez -p tcp/);
  assert.match(t.exec('sudo iptables -L INPUT -n --line-numbers'), /1\s+ACCEPT[\s\S]*2\s+ACCEPT\s+tcp/);
  assert.match(t.exec('ping -c 1 8.8.8.8'), /1 received/);         // réponse ESTABLISHED acceptée
  t.exec('sudo iptables -P OUTPUT DROP');
  assert.match(t.exec('ping -c 1 8.8.8.8'), /Opération non permise/);
  assert.equal(t.exec('sudo iptables -D INPUT 2'), '');
  assert.equal(t.ipt.filter.INPUT.rules.length, 1);
  assert.match(t.exec('sudo iptables -S'), /-P INPUT DROP\n-A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT/);
});

for (const ex of TC.TEX) {
  test('terminal — ' + ex.title + ' : échec au départ, réussite avec la solution', () => {
    const t = new TC.TermSim();
    assert.equal(TC.checkEx(ex, t).ok, false);
    for (const l of ex.solution.split('\n')) t.exec(l);
    const r = TC.checkEx(ex, t);
    assert.deepEqual(r.res.filter((x) => !x.ok).map((x) => x.label), []);
    // sauvegarde / restauration
    const t2 = new TC.TermSim(); t2.restore(t.snapshot());
    assert.equal(TC.checkEx(ex, t2).ok, true);
  });
}

test('outils : sous-réseau, VLSM, CRC, Modbus, décodage', () => {
  const s = Tools.subnet('192.168.10.77', 26);
  assert.equal(NetAddr.n2ip(s.net), '192.168.10.64'); assert.equal(NetAddr.n2ip(s.bc), '192.168.10.127'); assert.equal(s.hosts, 62);
  const v = Tools.vlsm('172.16.0.0', 22, [{ nom: 'A', hotes: 60 }, { nom: 'B', hotes: 120 }, { nom: 'L', hotes: 2 }]);
  assert.deepEqual(v.plan.map((p) => [p.nom, p.len, NetAddr.n2ip(p.net)]), [['B', 25, '172.16.0.0'], ['A', 26, '172.16.0.128'], ['L', 30, '172.16.0.192']]);
  assert.ok(Tools.vlsm('192.168.1.0', 26, [{ nom: 'X', hotes: 100 }]).err);
  assert.equal(Tools.crc16([1, 3, 0, 0, 0, 10]).crc, 0xcdc5);
  assert.deepEqual(Tools.buildModbus({ mode: 'rtu', slave: 1, fn: 6, addr: 1, val: 3 }).bytes, [1, 6, 0, 1, 0, 3, 0x98, 0x0b]);
  assert.deepEqual(Tools.buildModbus({ mode: 'tcp', slave: 1, fn: 3, addr: 0, qty: 2, tid: 1 }).bytes, [0, 1, 0, 0, 0, 6, 1, 3, 0, 0, 0, 2]);
  const d = Tools.decode(Tools.parseHex('01 06 00 01 00 03 9A 0B'), 'auto');
  assert.match(d.notes.join(' '), /CRC incorrect/);
  const e = Tools.decode(Tools.parseHex('00 1b 21 3a 4f 10 00 60 5c 1a 2b 02 81 00 00 14 08 00 45 00 00 2c 00 01 40 00 40 06 00 00 c0 a8 14 0b 5d b8 d8 22 c3 50 01 bb 00 00 00 01 00 00 00 00 60 02 ff ff 00 00 00 00'), 'auto');
  const txt = e.fields.map((f) => f[2] + '=' + f[3]).join('|');
  assert.match(txt, /VLAN 20/); assert.match(txt, /Port destination=443 \(HTTPS\)/); assert.match(txt, /SYN/);
});

test('générateur : 200 exercices par type, réponses cohérentes avec la vérification', () => {
  for (const k in Gen.GEN) {
    for (let i = 0; i < 200; i++) {
      const ex = Gen.GEN[k].make();
      assert.ok(ex.q && ex.corr && ex.fields.length);
      for (const f of ex.fields) {
        const v = ex.ans[f.k];
        assert.ok(v !== undefined && v !== null && !(typeof v === 'number' && isNaN(v)), k + ' ' + f.k);
        assert.equal(Gen.checkField(f, typeof v === 'number' ? String(Math.round(v * 1000) / 1000) : v, v), true, k + ' ' + f.k + ' ' + v);
      }
    }
  }
  assert.equal(Gen.checkField({ type: 'hex' }, '0x0a', 'A'), true);
  assert.equal(Gen.checkField({ tol: 0.1 }, '3,01', 3), true);
  assert.equal(Gen.checkField({ tol: 0 }, '61', 62), false);
});

for (const ex of Uml.EXS) {
  test('UML — ' + ex.title + ' : solution validée, départ refusé, erreurs détectées', () => {
    assert.equal(Uml.check(ex.spec, Uml.parse(ex.starter)).ok, false);
    const r = Uml.check(ex.spec, Uml.parse(ex.solution));
    assert.deepEqual(r.res.filter((x) => !x.ok).map((x) => x.label + ' : ' + x.why), []);
    assert.match(Uml.render(Uml.parse(ex.solution)), /^<svg/);
  });
}
test('UML : include à l’envers et héritage inversé sont expliqués', () => {
  const ex = Uml.EXS.find((e) => e.id === 'parking');
  const wrong = ex.solution.replace("(Réserver une place) ..> (S'identifier) : <<include>>", "(S'identifier) ..> (Réserver une place) : <<include>>").replace('Abonné --|> Automobiliste', 'Automobiliste --|> Abonné');
  const r = Uml.check(ex.spec, Uml.parse(wrong));
  assert.ok(r.res.some((x) => /à l’envers/.test(x.why) && /include/.test(x.label)));
  assert.ok(r.res.some((x) => /triangle touche le PARENT/.test(x.why)));
});
