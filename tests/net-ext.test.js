// Extensions du simulateur (v1.3) : Spanning Tree, IPv6, OSPF, point d'accès multi-SSID, CLI associée
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../lab/net/addr.js');
const P = require('../lab/net/pcap.js');
const { Net } = require('../lab/net/engine.js');
const { PcConsole } = require('../lab/net/pc.js');
const { build, cli, pc } = require('./helpers.js');

const G = (n) => 'GigabitEthernet0/' + n;
function triangle() {
  const n = build({ devices: [['switch', 'SW1'], ['switch', 'SW2'], ['switch', 'SW3'], ['pc', 'PC1'], ['pc', 'PC2']],
    links: [['SW1', G(1), 'SW2', G(1)], ['SW2', G(2), 'SW3', G(2)], ['SW3', G(1), 'SW1', G(2)], ['PC1', 'FastEthernet0', 'SW2', 'FastEthernet0/1'], ['PC2', 'FastEthernet0', 'SW3', 'FastEthernet0/1']] });
  pc(n, 'PC1', '10.0.0.1', '255.255.255.0'); pc(n, 'PC2', '10.0.0.2', '255.255.255.0');
  return n;
}

/* ------------------------- IPv6 : adresses ------------------------- */
test('IPv6 : analyse, forme compressée, préfixes, EUI-64, nœud sollicité', () => {
  assert.equal(A.ip6fmt(A.ip6parse('2001:0db8:0000:0000:0000:ff00:0042:8329')), '2001:db8::ff00:42:8329');
  assert.equal(A.ip6fmt(A.ip6parse('2001:db8:0:0:1:0:0:1')), '2001:db8::1:0:0:1');
  assert.equal(A.ip6fmt(A.ip6parse('::')), '::');
  assert.equal(A.ip6parse('2001:db8::1::2'), null);
  assert.equal(A.ip6parse('12345::'), null);
  assert.equal(A.ip6fmt(A.ip6net(A.ip6parse('2001:db8:acad:1::ab'), 64)), '2001:db8:acad:1::');
  assert.equal(A.ip6fmt(A.ip6eui64(A.ip6parse('fe80::'), '0060a1b2c3d4')), 'fe80::260:a1ff:feb2:c3d4');
  assert.equal(A.ip6fmt(A.ip6solicited(A.ip6parse('2001:db8::abcd:1'))), 'ff02::1:ffcd:1');
  assert.equal(A.ip6mcastMac(A.ip6solicited(A.ip6parse('2001:db8::abcd:1'))), '3333ffcd0001');
});

/* ------------------------- Spanning Tree ------------------------- */
test('STP : un seul port bloqué dans un triangle, la racine est le plus petit BID', () => {
  const n = triangle(); const s = n.stp(1);
  assert.equal(s.blocked.size, 1);
  const root = n.dev(Object.values(s.root)[0]);
  const keys = ['SW1', 'SW2', 'SW3'].map((x) => n._bidKey(n.dev(x), 1)).sort();
  assert.equal(n._bidKey(root, 1), keys[0]);
  assert.ok(!s.blocked.has(root.id + '|' + G(1)) && !s.blocked.has(root.id + '|' + G(2)), 'la racine ne bloque jamais');
  assert.equal(n.ping('PC1', '10.0.0.2', 2).received, 2);
});
test('STP : sans Spanning Tree, la boucle crée une tempête de diffusion expliquée', () => {
  const n = triangle(); for (const s of ['SW1', 'SW2', 'SW3']) cli(n, s, 'en\nconf t\nno spanning-tree vlan 1');
  const r = n.ping('PC1', '10.0.0.2', 1);
  assert.equal(r.received, 0); assert.match(r.reason, /Tempête de broadcast/);
});
test('STP : la priorité choisit la racine et déplace le port bloqué', () => {
  const n = triangle();
  cli(n, 'SW2', 'en\nconf t\nspanning-tree vlan 1 priority 4096');
  const s = n.stp(1); assert.equal(n.dev(Object.values(s.root)[0]).name, 'SW2');
  const [blk] = [...s.blocked]; assert.ok(!blk.startsWith(n.dev('SW2').id));
  assert.match(cli(n, 'SW2', 'en\nconf t\nspanning-tree vlan 1 priority 1000'), /increments of 4096/);
  const out = cli(n, 'SW2', 'en\nshow spanning-tree');
  assert.match(out, /This bridge is the root/); assert.match(out, /4097/);
  assert.match(cli(n, 'SW1', 'en\nshow spanning-tree') + cli(n, 'SW3', 'en\nshow spanning-tree'), /Altn BLK/);
  assert.match(cli(n, 'SW1', 'en\nconf t\nspanning-tree vlan 1 root primary'), /priorité 0/);
  assert.equal(n.dev(Object.values(n.stp(1)).length && Object.values(n.stp(1).root)[0]).name, 'SW1');
});
test('STP : un coût de port modifie le port racine', () => {
  const n = triangle();
  cli(n, 'SW1', 'en\nconf t\nspanning-tree vlan 1 priority 0');
  const before = n.stp(1).rootPort[n.dev('SW2').id];
  assert.equal(before, G(1));                                   // SW2 → SW1 en direct (coût 4)
  cli(n, 'SW2', 'en\nconf t\nint g0/1\nspanning-tree cost 100');
  assert.equal(n.stp(1).rootPort[n.dev('SW2').id], G(2));      // passe désormais par SW3 (4 + 4)
});

/* ------------------------- IPv6 : routage ------------------------- */
function v6net() {
  const n = build({ devices: [['pc', 'PC1'], ['router', 'R1'], ['router', 'R2'], ['pc', 'PC2']], links: [['PC1', 'FastEthernet0', 'R1', G(0)], ['R1', G(1), 'R2', G(1)], ['R2', G(0), 'PC2', 'FastEthernet0']] });
  Object.assign(n.dev('PC1').cfg, { ip6: '2001:db8:1::10/64', gw6: 'fe80::1' });
  Object.assign(n.dev('PC2').cfg, { ip6: '2001:db8:2::10/64', gw6: '2001:db8:2::1' });
  cli(n, 'R1', 'en\nconf t\nint g0/0\nipv6 address 2001:db8:1::1/64\nipv6 address fe80::1 link-local\nno shut\nint g0/1\nipv6 address 2001:db8:12::1/64\nno shut');
  cli(n, 'R2', 'en\nconf t\nint g0/0\nipv6 address 2001:db8:2::1/64\nno shut\nint g0/1\nipv6 address 2001:db8:12::2/64\nno shut');
  return n;
}
test('IPv6 : NDP et ping sur le lien local (passerelle fe80::1)', () => {
  const n = v6net();
  const r = n.ping6('PC1', 'fe80::1', 1); assert.equal(r.received, 1);
  assert.equal(n.ping6('PC1', '2001:db8:1::1', 1).received, 1);
  const cache = n.nd6Table(n.dev('PC1')); assert.ok(cache.length >= 1);
});
test('IPv6 : il faut « ipv6 unicast-routing » et des routes statiques', () => {
  const n = v6net();
  let r = n.ping6('PC1', '2001:db8:2::10', 1); assert.equal(r.received, 0);
  cli(n, 'R1', 'en\nconf t\nipv6 unicast-routing'); cli(n, 'R2', 'en\nconf t\nipv6 unicast-routing');
  r = n.ping6('PC1', '2001:db8:2::10', 1); assert.equal(r.received, 0); assert.match(r.reason, /aucune route IPv6/);
  cli(n, 'R1', 'en\nconf t\nipv6 route 2001:db8:2::/64 2001:db8:12::2');
  cli(n, 'R2', 'en\nconf t\nipv6 route 2001:db8:1::/64 2001:db8:12::1');
  r = n.ping6('PC1', '2001:db8:2::10', 2); assert.equal(r.received, 2);
  assert.equal(r.replies[0].hlim, 126);                         // 128 − 2 routeurs
  assert.match(cli(n, 'R1', 'en\nshow ipv6 route'), /S  2001:DB8:2::\/64 \[1\/0\]/);
  const rc = cli(n, 'R1', 'en\nshow running-config');
  assert.match(rc, /ipv6 unicast-routing/); assert.match(rc, /ipv6 address FE80::1 link-local/); assert.match(rc, /ipv6 route 2001:DB8:2::\/64 2001:DB8:12::2/);
  // PC : ping avec une adresse IPv6, ipconfig affiche l'IPv6
  const c = new PcConsole(n, n.dev('PC1').id);
  assert.match(c.exec('ping 2001:db8:2::10'), /reçus = 4/);
  assert.match(c.exec('ipconfig'), /Adresse IPv6[ .]*: 2001:db8:1::10/);
});
test('IPv6 : trames NDP et ICMPv6 encodées (checksums), filtres ipv6', () => {
  const n = v6net(); n.setProbe(n.links[0].id, true); n.ping6('PC1', '2001:db8:1::1', 1);
  const rows = P.analyze(n.captured());
  assert.ok(rows.some((r) => /^Neighbor Solicitation for 2001:db8:1::1/.test(r.info)));
  assert.ok(rows.some((r) => /^Neighbor Advertisement 2001:db8:1::1/.test(r.info)));
  assert.ok(rows.some((r) => /^Echo \(ping\) reply/.test(r.info)));
  for (const r of rows) {
    const e = P.encode(r.frame, r.ctx), b = Array.from(e.bytes), ip = e.layers.find((l) => l.id === 'ipv6');
    const len = (b[ip.start + 4] << 8) | b[ip.start + 5];
    const ps = b.slice(ip.start + 8, ip.start + 40).concat([0, 0, len >> 8, len & 255, 0, 0, 0, 58]);
    assert.equal(P.csum(ps.concat(b.slice(ip.start + 40, ip.start + 40 + len))), 0, 'ICMPv6 trame ' + r.no);
  }
  assert.equal(P.filter(rows, 'ipv6.addr==2001:db8:1::1').length, rows.length - 1);   // la NS part vers ff02::1:ff00:1
  assert.equal(P.filter(rows, 'ipv6.dst==ff02::1:ff00:1').length, 1);
  assert.equal(P.filter(rows, 'icmpv6.type==135').length, 1);
});

/* ------------------------- OSPF ------------------------- */
function ospfTri() {
  const n = build({ devices: [['router', 'R1'], ['router', 'R2'], ['router', 'R3'], ['pc', 'PC1'], ['pc', 'PC3']],
    links: [['R1', G(1), 'R2', G(1)], ['R2', G(2), 'R3', G(2)], ['R3', G(1), 'R1', G(2)], ['PC1', 'FastEthernet0', 'R1', G(0)], ['PC3', 'FastEthernet0', 'R3', G(0)]] });
  pc(n, 'PC1', '192.168.1.10', '255.255.255.0', '192.168.1.1'); pc(n, 'PC3', '192.168.3.10', '255.255.255.0', '192.168.3.1');
  cli(n, 'R1', 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.1 255.255.255.252\nno shut\nint g0/2\nip add 10.0.0.9 255.255.255.252\nno shut');
  cli(n, 'R2', 'en\nconf t\nint g0/1\nip add 10.0.0.2 255.255.255.252\nno shut\nint g0/2\nip add 10.0.0.5 255.255.255.252\nno shut');
  cli(n, 'R3', 'en\nconf t\nint g0/0\nip add 192.168.3.1 255.255.255.0\nno shut\nint g0/2\nip add 10.0.0.6 255.255.255.252\nno shut\nint g0/1\nip add 10.0.0.10 255.255.255.252\nno shut');
  for (const r of ['R1', 'R2', 'R3']) cli(n, r, 'en\nconf t\nrouter ospf 1\nnetwork 10.0.0.0 0.0.0.255 area 0\nnetwork 192.168.0.0 0.0.255.255 area 0');
  return n;
}
test('OSPF : voisinages FULL, routes O, plus court chemin et métrique', () => {
  const n = ospfTri();
  assert.equal(n.ospf().nbrs[n.dev('R1').id].filter((x) => x.state === 'FULL').length, 2);
  const rt = n.routes(n.dev('R1')).find((r) => r.code === 'O' && A.n2ip(r.net) === '192.168.3.0');
  assert.equal(A.n2ip(rt.via), '10.0.0.10'); assert.equal(rt.metric, 2); assert.equal(rt.ad, 110);
  assert.equal(n.ping('PC1', '192.168.3.10', 1).received, 1);
  assert.match(cli(n, 'R1', 'en\nshow ip ospf neighbor'), /FULL\/DR/);
  assert.match(cli(n, 'R1', 'en\nshow ip route'), /O     192\.168\.3\.0\/24 \[110\/2\] via 10\.0\.0\.10/);
  // le coût détourne le trafic : lien direct R1–R3 trop cher → passage par R2
  cli(n, 'R1', 'en\nconf t\nint g0/2\nip ospf cost 50');
  const r2 = n.routes(n.dev('R1')).find((r) => r.code === 'O' && A.n2ip(r.net) === '192.168.3.0');
  assert.equal(A.n2ip(r2.via), '10.0.0.2'); assert.equal(r2.metric, 3);
});
test('OSPF : chaque cause d’échec de voisinage est détectée et expliquée', () => {
  const cases = [
    ['R1', 'int g0/1\nip ospf hello-interval 5', /timers différents/],
    ['R2', 'router ospf 1\npassive-interface g0/1', /passive/],
    ['R2', 'router ospf 1\nno network 10.0.0.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.255 area 1', /aires différentes/],
  ];
  for (const [r, cmd, why] of cases) {
    const n = ospfTri(); cli(n, r, 'en\nconf t\n' + cmd);
    const L = n.ospf().nbrs[n.dev('R1').id].filter((x) => n.dev(x.dev).name === 'R2');
    assert.ok(L.length && L[0].state !== 'FULL', cmd); assert.match(L[0].why, why);
    assert.match(cli(n, 'R1', 'en\nshow ip ospf neighbor'), why);
  }
});
test('OSPF : masque au lieu du masque générique, route par défaut annoncée', () => {
  const n = ospfTri();
  assert.match(cli(n, 'R2', 'en\nconf t\nrouter ospf 1\nnetwork 10.0.0.0 255.255.255.0 area 0'), /masque générique/);
  cli(n, 'R2', 'en\nconf t\nip route 0.0.0.0 0.0.0.0 Null0');
  cli(n, 'R2', 'en\nconf t\nip route 0.0.0.0 0.0.0.0 10.0.0.1');
  assert.ok(!n.routes(n.dev('R3')).some((r) => r.code === 'O*E2'));
  cli(n, 'R2', 'en\nconf t\nrouter ospf 1\ndefault-information originate');
  const d = n.routes(n.dev('R3')).find((r) => r.code === 'O*E2');
  assert.ok(d && d.len === 0 && A.n2ip(d.via) === '10.0.0.5');
  assert.match(cli(n, 'R2', 'en\nshow running-config'), /router ospf 1[\s\S]*default-information originate/);
});
test('OSPF : la configuration survit à une sauvegarde JSON et à un rechargement', () => {
  const n = ospfTri(); const n2 = new Net(JSON.parse(JSON.stringify(n.toJSON())));
  assert.equal(n2.ping('PC1', '192.168.3.10', 1).received, 1);
});

/* ------------------------- Wi-Fi : SSID et VLAN ------------------------- */
test('Point d’accès : chaque SSID dans son VLAN, trunk 802.1Q vers le switch', () => {
  const n = build({ devices: [['ap', 'AP1'], ['switch', 'SW1'], ['router', 'R1'], ['laptop', 'L1'], ['laptop', 'L2']], links: [['AP1', 'GigabitEthernet0', 'SW1', G(1)], ['R1', G(0), 'SW1', G(2)]] });
  n.connect('L1', 'Wireless0', 'AP1', 'Radio'); n.connect('L2', 'Wireless0', 'AP1', 'Radio');
  n.dev('AP1').cfg.ssids = [{ ssid: 'STAFF', key: 'motdepasse', vlan: 10 }, { ssid: 'GUEST', key: '', vlan: 20 }];
  Object.assign(n.dev('L1').cfg, { ip: '192.168.10.5', mask: '255.255.255.0', gw: '192.168.10.1', wifi: { ssid: 'STAFF', key: 'motdepasse' } });
  Object.assign(n.dev('L2').cfg, { ip: '192.168.20.5', mask: '255.255.255.0', gw: '192.168.20.1', wifi: { ssid: 'GUEST', key: '' } });
  cli(n, 'SW1', 'en\nconf t\nvlan 10\nvlan 20\nint g0/2\nswitchport mode trunk');
  cli(n, 'R1', 'en\nconf t\nint g0/0\nno shut\nint g0/0.10\nencapsulation dot1Q 10\nip add 192.168.10.1 255.255.255.0\nint g0/0.20\nencapsulation dot1Q 20\nip add 192.168.20.1 255.255.255.0');
  assert.equal(n.ping('L1', '192.168.10.1', 1).received, 0);           // port du switch encore en access
  cli(n, 'SW1', 'en\nconf t\nint g0/1\nswitchport mode trunk');
  assert.equal(n.ping('L1', '192.168.10.1', 1).received, 1);
  assert.equal(n.ping('L2', '192.168.20.1', 1).received, 1);
  assert.equal(n.ping('L2', '192.168.10.1', 1).received, 1);           // routé par R1 (pas d'ACL)
  n.dev('L2').cfg.wifi = { ssid: 'INCONNU', key: '' }; n.invalidate();
  const st = n.portState(n.dev('L2'), 'Wireless0'); assert.equal(st.up, false); assert.match(st.reason, /ne diffuse pas le SSID/);
  n.dev('L1').cfg.wifi.key = 'faux'; n.invalidate();
  assert.match(n.portState(n.dev('L1'), 'Wireless0').reason, /clé WPA2 incorrecte/);
});
test('CLI : filtre « | include » et retour du mode routeur OSPF', () => {
  const n = triangle();
  const out = cli(n, 'SW1', 'en\nshow spanning-tree | include Root');
  assert.ok(out.split('\n').filter(Boolean).every((l) => /Root/.test(l)));
  const r = build({ devices: [['router', 'R1']], links: [] });
  const c = cli(r, 'R1', 'en\nconf t\nrouter ospf 1\nnetwork 10.0.0.0 0.0.0.255 area 0\nexit\nhostname R9');
  assert.doesNotMatch(c, /Invalid/); assert.equal(r.dev('R9').cfg.ospf.nets.length, 1);
});

test('redirection de port : commande, traduction dans les deux sens, affichage, suppression', () => {
  const { Console } = require('../lab/net/cli.js'), L = require('../lab/net/labs.js');
  const lab = L.LABS.find((l) => l.id === 'redirection-port'), net = L.build(lab), c = new Console(net, net.dev('R1').id);
  const run = (t) => t.split('\n').map((l) => c.exec(l)).join('\n');
  assert.equal(net.tcp('Internet', '203.0.113.2', 8080).ok, false);
  run('en\nconf t\nip nat inside source static tcp 192.168.50.20 80 interface g0/1 8080\nend');
  assert.equal(net.tcp('Internet', '203.0.113.2', 8080).ok, true);
  assert.equal(net.tcp('Internet', '203.0.113.2', 80).ok, false, 'seul le port redirigé est ouvert');
  assert.match(run('show running-config'), /ip nat inside source static tcp 192\.168\.50\.20 80 interface GigabitEthernet0\/1 8080/);
  assert.match(run('show ip nat translations'), /tcp\s+203\.0\.113\.2:8080\s+192\.168\.50\.20:80/);
  assert.match(run('conf t\nip nat inside source static tcp 192.168.50.20 80 203.0.113.2 99999'), /Invalid port/);
  run('no ip nat inside source static tcp 192.168.50.20 80 interface g0/1 8080\nend');
  assert.equal(net.tcp('Internet', '203.0.113.2', 8080).ok, false);
  assert.equal(net.ping('CAM', '8.8.8.8').ok, true, 'le PAT marche toujours');
});
