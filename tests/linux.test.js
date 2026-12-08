// Labs d'administration Linux : chaque lab échoue au départ et réussit avec sa solution.
const test = require('node:test');
const assert = require('node:assert/strict');
require('../lab/linux/all.js');
const L = require('../lab/linux/labs.js');

test('au moins 15 labs Linux, identifiants uniques', () => {
  assert.ok(L.LABS.length >= 15, L.LABS.length + ' labs');
  assert.equal(new Set(L.LABS.map((l) => l.id)).size, L.LABS.length);
});
for (const lab of L.LABS) {
  test('lab Linux « ' + lab.title + ' » : échec au départ, réussite avec la solution', () => {
    const t = L.build(lab);
    assert.equal(L.check(lab, t).ok, false, 'déjà réussi sans rien faire');
    L.solve(lab, t);
    const bad = L.check(lab, t).res.filter((r) => !r.ok).map((r) => r.label + ' → ' + r.why);
    assert.deepEqual(bad, []);
    assert.ok(lab.brief && lab.hints.length && L.solText(lab));
  });
}

test('simulateur réseau : un PC obtient son bail du Debian, résout via bind9, ouvre la page, le pare-feu Linux s’applique', () => {
  const LB = require('../lab/linux/bridge.js');
  const { Net } = require('../lab/net/engine.js');
  const { PcConsole } = require('../lab/net/pc.js');
  const net = new Net({ devices: [], links: [] });
  net.addDevice('pc', { name: 'PC1' }); net.addDevice('switch', { name: 'SW1' }); net.addDevice('server', { name: 'SRV' });
  net.connect('PC1', 'FastEthernet0', 'SW1', 'FastEthernet0/1'); net.connect('SRV', 'FastEthernet0', 'SW1', 'FastEthernet0/2');
  const srv = net.dev('SRV'); Object.assign(srv.cfg, { ip: '192.168.1.20', mask: '255.255.255.0', gw: '192.168.1.1' });
  LB.create(srv); net.dev('PC1').cfg.dhcp = true; net.invalidate();
  const t = LB.sys(net, srv);
  t.exec('sudo apt install -y isc-dhcp-server bind9');
  t.edit('/etc/dhcp/dhcpd.conf', 'option domain-name-servers 192.168.1.20;\nsubnet 192.168.1.0 netmask 255.255.255.0 {\n  range 192.168.1.100 192.168.1.199;\n  option routers 192.168.1.1;\n}\n', true);
  t.edit('/etc/bind/named.conf.local', (x) => x + 'zone "ciel.lan" { type master; file "/etc/bind/db.ciel.lan"; };\n', true);
  t.edit('/etc/bind/db.ciel.lan', '$TTL 3600\n@ IN SOA ns1.ciel.lan. admin.ciel.lan. ( 1 3600 600 86400 3600 )\n@ IN NS ns1.ciel.lan.\nns1 IN A 192.168.1.20\nwww IN A 192.168.1.20\n', true);
  t.exec('echo "<h1>OK ciel</h1>" | sudo tee /var/www/html/index.html');
  t.exec('sudo systemctl restart isc-dhcp-server named apache2');
  LB.persist(srv, t); net.invalidate();
  const c = new PcConsole(net, net.dev('PC1').id);
  assert.match(c.exec('ipconfig /renew'), /192\.168\.1\.100/);
  assert.match(c.exec('nslookup www.ciel.lan'), /192\.168\.1\.20/);
  assert.match(c.exec('curl http://www.ciel.lan'), /OK ciel/);
  assert.match(LB.sys(net, srv).read('/var/log/syslog'), /DHCPACK on 192\.168\.1\.100/);
  const t2 = LB.sys(net, srv);
  t2.exec('sudo apt install -y ufw'); t2.exec('sudo ufw allow 53'); t2.exec('sudo ufw enable'); t2.exec('y');
  LB.persist(srv, t2); net.invalidate();
  assert.match(c.exec('curl http://www.ciel.lan'), /timed out|ignoré/);
  assert.match(c.exec('nslookup www.ciel.lan'), /192\.168\.1\.20/);
});
