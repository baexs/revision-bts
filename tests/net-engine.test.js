// Tests du moteur réseau et de la CLI : chaque scénario est configuré comme un élève le ferait.
const test = require('node:test');
const assert = require('node:assert/strict');
const { cli, pc, build } = require('./helpers.js');

const FA = (n) => 'FastEthernet0/' + n;

test('deux PC sur un switch : ping OK, masque incohérent : échec expliqué', () => {
  const n = build({ devices: [['switch', 'SW1'], ['pc', 'PC1'], ['pc', 'PC2']], links: [['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)]] });
  pc(n, 'PC1', '192.168.1.10', '255.255.255.0'); pc(n, 'PC2', '192.168.1.11', '255.255.255.0');
  const r = n.ping('PC1', '192.168.1.11');
  assert.equal(r.received, 4);
  pc(n, 'PC2', '192.168.2.11', '255.255.255.0');
  const r2 = n.ping('PC1', '192.168.2.11');
  assert.equal(r2.received, 0);
  assert.match(r2.reason, /passerelle/);
});

test('VLAN : même VLAN OK, VLAN différent bloqué, table MAC remplie', () => {
  const n = build({ devices: [['switch', 'SW1'], ['pc', 'PC1'], ['pc', 'PC2'], ['pc', 'PC3']],
    links: [['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)], ['PC3', 'FastEthernet0', 'SW1', FA(3)]] });
  cli(n, 'SW1', `enable
conf t
vlan 10
name ADMIN
vlan 20
name INFO
exit
int range fa0/1 - 2
switchport mode access
switchport access vlan 10
int fa0/3
sw mo acc
sw acc vlan 20
end`);
  pc(n, 'PC1', '192.168.1.1', '255.255.255.0'); pc(n, 'PC2', '192.168.1.2', '255.255.255.0'); pc(n, 'PC3', '192.168.1.3', '255.255.255.0');
  assert.equal(n.ping('PC1', '192.168.1.2').received, 4);
  const r = n.ping('PC1', '192.168.1.3');
  assert.equal(r.received, 0);
  assert.match(r.reason, /ARP sans réponse/);
  const out = cli(n, 'SW1', 'en\nshow mac address-table\nshow vlan brief');
  assert.match(out, /10\s+\S+\s+DYNAMIC\s+Fa0\/1/);
  assert.match(out, /10\s+ADMIN\s+active\s+Fa0\/1, Fa0\/2/);
  assert.match(out, /20\s+INFO\s+active\s+Fa0\/3/);
});

test('trunk 802.1Q entre deux switchs, VLAN non autorisé : échec avec la raison', () => {
  const n = build({ devices: [['switch', 'SW1'], ['switch', 'SW2'], ['pc', 'PC1'], ['pc', 'PC2']],
    links: [['SW1', 'GigabitEthernet0/1', 'SW2', 'GigabitEthernet0/1'], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW2', FA(1)]] });
  for (const s of ['SW1', 'SW2']) cli(n, s, 'en\nconf t\nvlan 10\nvlan 20\nint fa0/1\nsw mo acc\nsw acc vlan 10\nint g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20\nend');
  pc(n, 'PC1', '10.0.10.1', '255.255.255.0'); pc(n, 'PC2', '10.0.10.2', '255.255.255.0');
  assert.equal(n.ping('PC1', '10.0.10.2').received, 4);
  const tr = cli(n, 'SW1', 'en\nsh int trunk');
  assert.match(tr, /Gi0\/1\s+on\s+802\.1q\s+trunking\s+1/);
  assert.match(tr, /10,20/);
  cli(n, 'SW2', 'en\nconf t\nint g0/1\nswitchport trunk allowed vlan 20\nend');
  const r = n.ping('PC1', '10.0.10.2');
  assert.equal(r.received, 0);
  assert.match(r.reason, /pas autorisé sur le trunk|ARP sans réponse/);
  // le détail de la simulation contient bien le refus du VLAN 10 sur le trunk
  assert.ok(r.sims[0].drops.some((d) => /VLAN 10 refusée/.test(d.reason)));
});

test('port access d’un côté / trunk de l’autre : trames étiquetées refusées', () => {
  const n = build({ devices: [['switch', 'SW1'], ['switch', 'SW2'], ['pc', 'PC1'], ['pc', 'PC2']],
    links: [['SW1', 'GigabitEthernet0/1', 'SW2', 'GigabitEthernet0/1'], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW2', FA(1)]] });
  for (const s of ['SW1', 'SW2']) cli(n, s, 'en\nconf t\nvlan 10\nint fa0/1\nsw acc vlan 10');
  cli(n, 'SW1', 'en\nconf t\nint g0/1\nsw mo trunk');
  pc(n, 'PC1', '10.0.10.1', '255.255.255.0'); pc(n, 'PC2', '10.0.10.2', '255.255.255.0');
  const r = n.ping('PC1', '10.0.10.2');
  assert.equal(r.received, 0);
  assert.ok(r.sims[0].drops.some((d) => /mode access/.test(d.reason)));
});

function roas() {
  const n = build({ devices: [['router', 'R1'], ['switch', 'SW1'], ['pc', 'PC1'], ['pc', 'PC2']],
    links: [['R1', 'GigabitEthernet0/0', 'SW1', 'GigabitEthernet0/1'], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)]] });
  cli(n, 'SW1', 'en\nconf t\nvlan 10\nvlan 20\nint fa0/1\nsw mo acc\nsw acc vlan 10\nint fa0/2\nsw mo acc\nsw acc vlan 20\nint g0/1\nsw mo trunk\nend');
  pc(n, 'PC1', '192.168.10.10', '255.255.255.0', '192.168.10.1'); pc(n, 'PC2', '192.168.20.10', '255.255.255.0', '192.168.20.1');
  return n;
}
test('routage inter-VLAN router-on-a-stick', () => {
  const n = roas();
  assert.equal(n.ping('PC1', '192.168.20.10').received, 0);       // routeur non configuré
  const out = cli(n, 'R1', `en
conf t
int g0/0
no shut
int g0/0.10
encapsulation dot1Q 10
ip address 192.168.10.1 255.255.255.0
int g0/0.20
encapsulation dot1Q 20
ip add 192.168.20.1 255.255.255.0
end
show ip route
show ip interface brief`);
  assert.match(out, /C\s+192\.168\.10\.0\/24 is directly connected, GigabitEthernet0\/0\.10/);
  assert.match(out, /GigabitEthernet0\/0\.20\s+192\.168\.20\.1\s+YES manual up\s+up/);
  const r = n.ping('PC1', '192.168.20.10');
  assert.equal(r.received, 4);
  const t = n.tracert('PC1', '192.168.20.10');
  assert.equal(t.ok, true);
  assert.equal(t.hops.length, 2);
});

test('routage statique entre deux routeurs + route par défaut', () => {
  const n = build({ devices: [['router', 'R1'], ['router', 'R2'], ['pc', 'PC1'], ['pc', 'PC2']],
    links: [['R1', 'GigabitEthernet0/1', 'R2', 'GigabitEthernet0/1'], ['PC1', 'FastEthernet0', 'R1', 'GigabitEthernet0/0'], ['PC2', 'FastEthernet0', 'R2', 'GigabitEthernet0/0']] });
  cli(n, 'R1', 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.1 255.255.255.252\nno shut');
  cli(n, 'R2', 'en\nconf t\nint g0/0\nip add 192.168.2.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.2 255.255.255.252\nno shut');
  pc(n, 'PC1', '192.168.1.10', '255.255.255.0', '192.168.1.1'); pc(n, 'PC2', '192.168.2.10', '255.255.255.0', '192.168.2.1');
  const r0 = n.ping('PC1', '192.168.2.10');
  assert.equal(r0.received, 0);
  assert.match(r0.reason, /R1 : aucune route vers 192\.168\.2\.10/);
  cli(n, 'R1', 'en\nconf t\nip route 192.168.2.0 255.255.255.0 10.0.0.2');
  const r1 = n.ping('PC1', '192.168.2.10');
  assert.equal(r1.received, 0);
  assert.match(r1.reason, /R2 : aucune route/);                        // pas de route retour
  cli(n, 'R2', 'en\nconf t\nip route 0.0.0.0 0.0.0.0 10.0.0.1');
  assert.equal(n.ping('PC1', '192.168.2.10').received, 4);
  assert.match(cli(n, 'R2', 'en\nsh ip route'), /Gateway of last resort is 10\.0\.0\.1[\s\S]*S\*\s+0\.0\.0\.0\/0 \[1\/0\] via 10\.0\.0\.1/);
  assert.match(cli(n, 'R1', 'en\nconf t\nip route 192.168.2.0 255.255.255.1 10.0.0.2'), /Inconsistent address and mask/);
});

test('DHCP sur le routeur, puis relais vers un serveur DHCP distant', () => {
  const n = build({ devices: [['router', 'R1'], ['switch', 'SW1'], ['pc', 'PC1'], ['pc', 'PC2'], ['server', 'SRV']],
    links: [['R1', 'GigabitEthernet0/0', 'SW1', 'GigabitEthernet0/1'], ['PC1', 'FastEthernet0', 'SW1', FA(1)], ['PC2', 'FastEthernet0', 'SW1', FA(2)], ['SRV', 'FastEthernet0', 'R1', 'GigabitEthernet0/1']] });
  cli(n, 'R1', `en
conf t
int g0/0
ip add 192.168.1.1 255.255.255.0
no shut
ip dhcp excluded-address 192.168.1.1 192.168.1.20
ip dhcp pool LAN
network 192.168.1.0 255.255.255.0
default-router 192.168.1.1
dns-server 8.8.8.8`);
  n.dev('PC1').cfg.dhcp = true; n.dev('PC2').cfg.dhcp = true;
  const a = n.dhcp('PC1'), b = n.dhcp('PC2');
  assert.equal(a.ok, true); assert.equal(a.lease.ip, '192.168.1.21'); assert.equal(a.lease.gw, '192.168.1.1');
  assert.equal(b.lease.ip, '192.168.1.22');
  assert.equal(n.ping('PC1', '192.168.1.22').received, 4);
  // relais : le pool part sur le serveur 10.1.1.10
  cli(n, 'R1', 'en\nconf t\nno ip dhcp pool LAN\nint g0/1\nip add 10.1.1.1 255.255.255.0\nno shut');
  pc(n, 'SRV', '10.1.1.10', '255.255.255.0', '10.1.1.1');
  Object.assign(n.dev('SRV').cfg.services, { dhcp: true });
  n.dev('SRV').cfg.dhcpPools = [{ name: 'LAN', gw: '192.168.1.1', dns: '10.1.1.10', start: '192.168.1.100', mask: '255.255.255.0', max: 50 }];
  const c = n.dhcp('PC1');
  assert.equal(c.ok, false);                                           // pas encore de relais
  cli(n, 'R1', 'en\nconf t\nint g0/0\nip helper-address 10.1.1.10');
  const d = n.dhcp('PC1');
  assert.equal(d.ok, true, d.reason);
  assert.equal(d.lease.ip, '192.168.1.100');
  assert.equal(n.ping('PC1', '10.1.1.10').received, 4);
});

function natTopo() {
  const n = build({ devices: [['router', 'R1'], ['cloud', 'Internet'], ['pc', 'PC1'], ['server', 'WEB']],
    links: [['R1', 'GigabitEthernet0/0', 'PC1', 'FastEthernet0'], ['R1', 'GigabitEthernet0/1', 'Internet', 'Ethernet0'], ['R1', 'GigabitEthernet0/2', 'WEB', 'FastEthernet0']] });
  const inet = n.dev('Internet'); inet.cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.248', shutdown: false };
  cli(n, 'R1', 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 203.0.113.2 255.255.255.248\nno shut\nint g0/2\nip add 192.168.50.1 255.255.255.0\nno shut\nip route 0.0.0.0 0.0.0.0 203.0.113.1');
  pc(n, 'PC1', '192.168.1.10', '255.255.255.0', '192.168.1.1');
  pc(n, 'WEB', '192.168.50.10', '255.255.255.0', '192.168.50.1');
  return n;
}
test('NAT/PAT : sans NAT Internet refuse les adresses privées, avec PAT ça passe', () => {
  const n = natTopo();
  const r0 = n.ping('PC1', '8.8.8.8');
  assert.equal(r0.received, 0);
  assert.match(r0.reason, /privée/);
  cli(n, 'R1', 'en\nconf t\naccess-list 1 permit 192.168.1.0 0.0.0.255\nip nat inside source list 1 interface g0/1 overload\nint g0/0\nip nat inside\nint g0/1\nip nat outside');
  assert.equal(n.ping('PC1', '8.8.8.8').received, 4);
  const tr = cli(n, 'R1', 'en\nsh ip nat translations');
  assert.match(tr, /icmp\s+203\.0\.113\.2:\d+\s+192\.168\.1\.10:\d+/);
  // web : TCP 80 vers un hôte Internet
  assert.equal(n.tcp('PC1', '93.184.216.34', 80).ok, true);
  // DNS : PC1 utilise 8.8.8.8 pour résoudre un nom
  n.dev('PC1').cfg.dns = '8.8.8.8';
  assert.equal(n.ping('PC1', 'www.exemple.com').received, 4);
});

test('NAT statique : publier un serveur web vu depuis Internet', () => {
  const n = natTopo();
  cli(n, 'R1', 'en\nconf t\nip nat inside source static 192.168.50.10 203.0.113.3\nint g0/2\nip nat inside\nint g0/1\nip nat outside');
  // Internet joint l'adresse publique : on simule depuis le cloud
  const e = n.echo('Internet', 0xCB007103);   // 203.0.113.3
  assert.equal(e.ok, true, e.reason);
  assert.match(cli(n, 'R1', 'en\nsh ip nat tr'), /203\.0\.113\.3\s+192\.168\.50\.10/);
});

test('ACL étendue : bloque HTTP d’un réseau, laisse le ping ; compteurs', () => {
  const n = natTopo();
  n.dev('WEB').cfg.services.http = true;
  assert.equal(n.tcp('PC1', '192.168.50.10', 80).ok, true);
  cli(n, 'R1', 'en\nconf t\naccess-list 110 deny tcp 192.168.1.0 0.0.0.255 host 192.168.50.10 eq www\naccess-list 110 permit ip any any\nint g0/0\nip access-group 110 in');
  const t = n.tcp('PC1', '192.168.50.10', 80);
  assert.equal(t.ok, false);
  assert.match(t.reason, /refusé par l’ACL 110 en entrée/);
  assert.equal(n.ping('PC1', '192.168.50.10').received, 4);
  assert.match(cli(n, 'R1', 'en\nsh access-lists'), /10 deny tcp 192\.168\.1\.0 0\.0\.0\.255 host 192\.168\.50\.10 eq 80 \(1 match\)/);
  // ACL standard nommée appliquée en sortie : refus implicite
  cli(n, 'R1', 'en\nconf t\nint g0/0\nno ip access-group 110 in\nip access-list standard SERVEURS\npermit host 10.9.9.9\nint g0/2\nip access-group SERVEURS out');
  const p = n.ping('PC1', '192.168.50.10');
  assert.equal(p.received, 0);
  assert.match(p.reason, /refus implicite/);
});

test('sécurisation : SSH seulement, login local', () => {
  const n = natTopo();
  assert.equal(n.tcp('PC1', '192.168.1.1', 23).ok, false);
  cli(n, 'R1', `en
conf t
hostname R1
enable secret Cisc0!
username admin secret Adm1n!
ip domain-name lab.local
crypto key generate rsa general-keys modulus 1024
line vty 0 4
login local
transport input ssh`);
  assert.equal(n.tcp('PC1', '192.168.1.1', 22).ok, true);
  const tel = n.tcp('PC1', '192.168.1.1', 23);
  assert.equal(tel.ok, false);
  assert.match(tel.reason, /Telnet interdit/);
  const run = cli(n, 'R1', 'en\nCisc0!\nsh run');
  assert.match(run, /enable secret 5 \$1\$/);
  assert.match(run, /line vty 0 4\n login local\n transport input ssh/);
});

test('pare-feu à états : LAN → DMZ autorisé, DMZ → LAN refusé', () => {
  const n = build({ devices: [['firewall', 'FW1'], ['pc', 'PC1'], ['server', 'DMZ1']],
    links: [['FW1', 'GigabitEthernet0/0', 'PC1', 'FastEthernet0'], ['FW1', 'GigabitEthernet0/1', 'DMZ1', 'FastEthernet0']] });
  cli(n, 'FW1', 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 172.16.0.1 255.255.255.0\nno shut');
  pc(n, 'PC1', '192.168.1.10', '255.255.255.0', '192.168.1.1'); pc(n, 'DMZ1', '172.16.0.10', '255.255.255.0', '172.16.0.1');
  assert.equal(n.ping('PC1', '172.16.0.10').received, 0);              // refus par défaut
  n.dev('FW1').cfg.fw.rules.push({ in: 'GigabitEthernet0/0', proto: 'any', src: '192.168.1.0/24', dst: 'any', port: 'any', action: 'allow' });
  n.invalidate();
  assert.equal(n.ping('PC1', '172.16.0.10').received, 4);              // le retour passe (état)
  const back = n.ping('DMZ1', '192.168.1.10');
  assert.equal(back.received, 0);
  assert.match(back.reason, /pare-feu/);
});

test('CLI : abréviations, erreurs, aide, complétion, enable secret, sauvegarde', () => {
  const n = build({ devices: [['switch', 'SW1']], links: [] });
  const { Console } = require('../lab/net/cli.js');
  const c = new Console(n, n.dev('SW1').id);
  assert.equal(c.prompt(), 'SW1>');
  assert.equal(c.exec('en'), ''); assert.equal(c.prompt(), 'SW1#');
  c.exec('conf t'); assert.equal(c.prompt(), 'SW1(config)#');
  c.exec('int fa0/1'); assert.equal(c.prompt(), 'SW1(config-if)#');
  c.exec('exit'); c.exec('vlan 10'); assert.equal(c.prompt(), 'SW1(config-vlan)#');
  c.exec('end');
  const bad = c.exec('shwo vlan');
  assert.match(bad, /Unknown command|Invalid input/);
  c.exec('conf t');
  const bad2 = c.exec('vlam 10');
  assert.match(bad2, /\n% Invalid input detected at '\^' marker\./);
  assert.equal(bad2.split('\n')[0].indexOf('^'), 'SW1(config)#'.length);
  assert.match(c.exec('interface'), /% Incomplete command\./);
  c.exec('end');
  assert.match(c.exec('c'), /Ambiguous command/);
  assert.match(c.exec('s'), /Incomplete command/);
  assert.match(c.help('show '), /running-config/);
  assert.match(c.help('sh'), /show/);
  assert.equal(c.complete('sh'), 'show ');
  assert.equal(c.complete('show run'), 'show running-config ');
  c.exec('conf t'); c.exec('hostname CORE'); c.exec('enable secret abc'); c.exec('end');
  assert.equal(c.prompt(), 'CORE#');
  assert.match(c.exec('show startup-config'), /not present/);
  c.exec('copy run start');
  c.exec('conf t'); c.exec('hostname TEMP'); c.exec('end');
  c.exec('reload');
  assert.equal(c.prompt(), 'CORE>');                                   // revenu à la startup-config
  assert.equal(c.exec('enable'), 'Password: ');
  assert.equal(c.exec('mauvais'), 'Password: ');
  assert.equal(c.exec('abc'), '');
  assert.equal(c.prompt(), 'CORE#');
  assert.match(c.exec('do show vlan brief'), /% Invalid|Unknown|VLAN/);
});
