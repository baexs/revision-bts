/* =====================================================================
   Labs réseau guidés et auto-corrigés.
   Chaque lab : topologie de départ, consignes, critères vérifiés par le
   moteur (ping, TCP, DHCP, configuration), indices, correction.
   « sol » est la solution exécutable : elle sert aux tests automatiques
   (chaque lab doit échouer au départ et réussir une fois résolu).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./addr.js'), require('./engine.js'), require('./cli.js'));
  else root.NetLabs = f(root.NetAddr, root.NetEngine, root.NetCLI);
})(this, function (A, E, CLI) {
  'use strict';
  const FA = (n) => 'FastEthernet0/' + n;
  const G = (n) => 'GigabitEthernet0/' + n;
  const NIC = 'FastEthernet0';

  /* ---------------- aides de vérification ---------------- */
  function H(net) {
    const ensureDhcp = (name) => { const d = net.dev(name); if (d && d.cfg.dhcp && !d.cfg.lease) net.dhcp(name); };
    return {
      net,
      dev: (n) => net.dev(n),
      ping(a, b) { ensureDhcp(a); const r = net.ping(a, b, 2); return { ok: r.received > 0, why: r.reason }; },
      noPing(a, b) { ensureDhcp(a); const r = net.ping(a, b, 2); return { ok: r.received === 0, why: r.received ? a + ' joint encore ' + b + ' : ce trafic devrait être bloqué' : '' }; },
      tcp(a, host, port) { ensureDhcp(a); const r = net.tcp(a, host, port); return { ok: r.ok, why: r.reason }; },
      noTcp(a, host, port) { ensureDhcp(a); const r = net.tcp(a, host, port); return { ok: !r.ok, why: r.ok ? 'le port ' + port + ' de ' + host + ' est joignable depuis ' + a + ' : il devrait être bloqué' : '' }; },
      dhcpIn(name, cidr) {
        const d = net.dev(name); if (!d.cfg.dhcp) return { ok: false, why: name + ' doit être configuré en DHCP (onglet Bureau → Configuration IP)' };
        const r = net.dhcp(name); if (!r.ok) return { ok: false, why: name + ' n’obtient pas d’adresse : ' + r.reason };
        const c = A.cidr(cidr); const ip = A.ip2n(r.lease.ip);
        return { ok: A.same(ip, c.ip, c.len), why: name + ' a reçu ' + r.lease.ip + ', attendu dans ' + cidr };
      },
      ping6(a, b) { const r = net.ping6(a, b, 2); return { ok: r.received > 0, why: r.reason }; },
      // Spanning Tree : pont racine d'un VLAN et liste des ports bloqués « SW Gi0/1 »
      stpRoot(v) { const s = net.stp(v); const ids = [...new Set(Object.values(s.root))]; return ids.length === 1 ? net.dev(ids[0]).name : null; },
      blocked(v) { return [...net.stp(v).blocked].map((k) => { const [id, p] = k.split('|'); return net.dev(id).name + ' ' + E.shortIf(p); }); },
      ospfFull(a, b) { const da = net.dev(a), db = net.dev(b); const L = (net.ospf().nbrs[da.id] || []).filter((x) => x.dev === db.id); const f = L.find((x) => x.state === 'FULL'); return { ok: !!f, why: f ? '' : L.length ? L[0].why : a + ' et ' + b + ' ne se voient pas en OSPF (network … area 0 de chaque côté ?)' }; },
      hasRoute(r, cidr, code) { const c = A.cidr(cidr); const x = net.routes(net.dev(r)).find((y) => y.net === A.net(c.ip, c.len) && y.len === c.len && (!code || y.code === code)); return { ok: !!x, why: x ? '' : r + ' ne connaît pas ' + cidr + (code ? ' par ' + (code[0] === 'O' ? 'OSPF' : code) : '') }; },
      cfg: (n) => net.dev(n).cfg,
      port: (n, p) => (net.dev(n).cfg.ifaces || {})[p] || { mode: 'access', access: 1 },
    };
  }
  const ok = (b, why) => ({ ok: !!b, why: b ? '' : why });
  // serveur Debian simulé (lab/linux) : chargé à la demande sous Node, déjà présent dans le navigateur
  function LX() { if (typeof window !== 'undefined' && window.LinuxBridge) return window.LinuxBridge; require('../linux/all.js'); return require('../linux/bridge.js'); }
  // exécute des étapes Linux (commandes, ou { edit: fichier, text }) en tant qu'etudiant sur le serveur d
  function linuxRun(net, d, steps) {
    const B = LX(); const t = B.sys(net, d);
    for (const st of steps) { if (typeof st === 'string') t.exec(st); else { const e = t.edit(st.edit, st.text != null ? st.text : st.fn, true); if (e) throw new Error('Linux ' + st.edit + ' : ' + e); } }
    B.persist(d, t); net.invalidate();
  }
  const LINUX_SOL = [
    { edit: '/etc/dhcp/dhcpd.conf', text: 'option domain-name "ciel.lan";\noption domain-name-servers 192.168.1.20;\ndefault-lease-time 3600;\nauthoritative;\n\nsubnet 192.168.1.0 netmask 255.255.255.0 {\n  range 192.168.1.100 192.168.1.199;\n  option routers 192.168.1.1;\n}\n' },
    { edit: '/etc/default/isc-dhcp-server', fn: (x) => x.replace('INTERFACESv4=""', 'INTERFACESv4="eth0"') },
    { edit: '/etc/bind/named.conf.local', fn: (x) => x + 'zone "ciel.lan" {\n\ttype master;\n\tfile "/etc/bind/db.ciel.lan";\n};\n' },
    { edit: '/etc/bind/db.ciel.lan', text: '$TTL 3600\n@\tIN\tSOA\tns1.ciel.lan. admin.ciel.lan. ( 2026120801 3600 600 86400 3600 )\n@\tIN\tNS\tns1.ciel.lan.\nns1\tIN\tA\t192.168.1.20\nsrv\tIN\tA\t192.168.1.20\nwww\tIN\tCNAME\tsrv\n' },
    'sudo systemctl restart isc-dhcp-server', 'sudo systemctl reload named',
  ];

  /* ---------------- construction d'une topologie de lab ---------------- */
  function build(lab) {
    const net = new E.Net({ devices: [], links: [] });
    for (const [type, name, x, y, cfg] of lab.devices) {
      const d = net.addDevice(type, { name, x, y });
      if (cfg) applyHost(d, cfg);
    }
    for (const [a, pa, b, pb] of lab.links) net.connect(a, pa, b, pb);
    if (lab.pre) runScripts(net, lab.pre);
    if (lab.setup) lab.setup(net);
    for (const d of net.devices) if (E.TYPES[d.type].cli) { d.cfg.startup = null; }
    net.invalidate();
    return net;
  }
  function applyHost(d, cfg) {
    for (const k in cfg) {
      if (k === 'services') Object.assign(d.cfg.services, cfg.services);
      else d.cfg[k] = cfg[k];
    }
  }
  function runScripts(net, scripts) {
    for (const name in scripts) {
      const d = net.dev(name); const s = scripts[name];
      if (typeof s === 'string') {
        const c = new CLI.Console(net, d.id);
        for (const l of s.split('\n').map((x) => x.trim()).filter(Boolean)) {
          const out = c.exec(l);
          if (/% Invalid|% Incomplete|% Ambiguous|Unknown command/.test(out)) throw new Error('Script ' + name + ' : « ' + l + ' » → ' + out);
        }
      } else if (typeof s === 'function') s(net, d);
      else applyHost(d, s);
    }
    net.invalidate();
  }
  function check(lab, net) {
    const h = H(net); const res = [];
    for (const [label, fn] of lab.checks) {
      let r;
      try { r = fn(h); } catch (e) { r = { ok: false, why: 'Erreur : ' + e.message }; }
      if (typeof r === 'boolean') r = { ok: r, why: '' };
      res.push({ label, ok: r.ok, why: r.ok ? '' : (r.why || '') });
    }
    return { ok: res.every((r) => r.ok), res };
  }
  function solve(lab, net) { runScripts(net, lab.sol); }
  function solText(lab) {
    if (lab.solution) return lab.solution;
    let o = '';
    for (const n in lab.sol) {
      const s = lab.sol[n];
      if (typeof s === 'string') o += '**' + n + '**\n~~~sh\n' + s.trim().split('\n').map((x) => x.trim()).join('\n') + '\n~~~\n';
      else if (typeof s === 'object') o += '**' + n + '** : ' + Object.entries(s).map(([k, v]) => k + ' = ' + JSON.stringify(v)).join(', ') + '\n';
    }
    return o;
  }

  const PCIP = (ip, mask, gw, extra) => Object.assign({ ip, mask, gw: gw || '', dhcp: false }, extra || {});
  const SWVLAN = (pairs) => pairs.map(([p, v]) => 'int ' + p + '\nswitchport mode access\nswitchport access vlan ' + v).join('\n');

  /* =============================== LES LABS =============================== */
  const LABS = [
    {
      id: 'premiers-pas', lvl: 1, tags: ['switch', 'sécurité'], title: 'Premiers pas sur un switch',
      goal: 'Nommer le switch, protéger le mode privilégié et la console, sauvegarder.',
      brief: R(`Tu viens d’installer le switch d’une salle de TP. Ouvre sa **console** (clique sur le switch → onglet CLI).
1. Nomme-le **SW-TP1**.
2. Protège le mode privilégié par le mot de passe chiffré **Ciel2026!** (enable secret).
3. Protège la **console** par le mot de passe **console** et active la demande de mot de passe.
4. Ajoute une bannière « Acces reserve ».
5. **Sauvegarde** la configuration pour qu’elle survive à un redémarrage.`),
      devices: [['switch', 'Switch', 380, 220], ['pc', 'PC-Admin', 140, 220, PCIP('192.168.1.10', '255.255.255.0')]],
      links: [['PC-Admin', NIC, 'Switch', FA(1)]],
      setup: (net) => { net.dev('Switch').cfg.hostname = 'Switch'; },
      checks: [
        ['Le switch s’appelle SW-TP1', (h) => ok(h.net.devices.some((d) => d.cfg.hostname === 'SW-TP1'), 'hostname SW-TP1 (en mode configuration)')],
        ['enable secret « Ciel2026! » configuré', (h) => { const d = h.net.devices.find((x) => x.type === 'switch'); return ok(d.cfg.sec.enableSecret === 'Ciel2026!', d.cfg.sec.enablePassword ? 'Utilise « enable secret » (chiffré) plutôt que « enable password »' : 'enable secret Ciel2026!'); }],
        ['Console protégée (password + login)', (h) => { const d = h.net.devices.find((x) => x.type === 'switch'); return ok(d.cfg.sec.con.password === 'console' && d.cfg.sec.con.login, 'line console 0 → password console → login'); }],
        ['Bannière présente', (h) => ok(h.net.devices.find((x) => x.type === 'switch').cfg.sec.banner, 'banner motd #Acces reserve#')],
        ['Configuration sauvegardée (startup-config à jour)', (h) => { const d = h.net.devices.find((x) => x.type === 'switch'); return ok(d.cfg.startup && d.cfg.startup.hostname === 'SW-TP1' && d.cfg.startup.sec.enableSecret, 'copy running-config startup-config (après avoir tout configuré)'); }],
      ],
      hints: ['Le mode configuration s’obtient avec « enable » puis « configure terminal » (conf t).', 'La console se configure dans « line console 0 ».', 'Sans « copy run start », tout est perdu au prochain « reload ».'],
      sol: { Switch: 'enable\nconf t\nhostname SW-TP1\nenable secret Ciel2026!\nline console 0\npassword console\nlogin\nexit\nbanner motd #Acces reserve#\nend\ncopy running-config startup-config' },
      explain: 'enable secret est stocké haché (MD5, type 5) alors que enable password apparaît en clair. La running-config est en RAM : seule la startup-config (NVRAM) survit au redémarrage.',
    },
    {
      id: 'adressage', lvl: 1, tags: ['IP'], title: 'Adresser deux PC',
      goal: 'Configurer les adresses IP de deux PC pour qu’ils communiquent.',
      brief: R(`Les deux PC sont reliés au même switch mais n’ont pas d’adresse.
1. Donne à **PC1** l’adresse **192.168.1.10/24** et à **PC2** l’adresse **192.168.1.20/24** (onglet **Bureau → Configuration IP**).
2. Depuis l’invite de commandes de PC1, fais **ping 192.168.1.20**.
3. Observe la table MAC du switch (« show mac address-table »).`),
      devices: [['switch', 'SW1', 380, 160], ['pc', 'PC1', 200, 320], ['pc', 'PC2', 560, 320]],
      links: [['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)]],
      checks: [
        ['PC1 a l’adresse 192.168.1.10/24', (h) => ok(h.cfg('PC1').ip === '192.168.1.10' && h.cfg('PC1').mask === '255.255.255.0', 'Adresse 192.168.1.10, masque 255.255.255.0')],
        ['PC2 a l’adresse 192.168.1.20/24', (h) => ok(h.cfg('PC2').ip === '192.168.1.20' && h.cfg('PC2').mask === '255.255.255.0', 'Adresse 192.168.1.20, masque 255.255.255.0')],
        ['PC1 ping PC2', (h) => h.ping('PC1', '192.168.1.20')],
      ],
      hints: ['/24 correspond au masque 255.255.255.0.', 'Deux machines du même réseau n’ont pas besoin de passerelle pour se parler.'],
      sol: { PC1: PCIP('192.168.1.10', '255.255.255.0'), PC2: PCIP('192.168.1.20', '255.255.255.0') },
      explain: 'Le ping commence par une requête ARP (diffusion) pour trouver l’adresse MAC de PC2. Le switch apprend les MAC des deux PC : c’est sa table MAC.',
    },
    {
      id: 'vlan', lvl: 1, tags: ['VLAN', 'switch'], title: 'Créer des VLAN et affecter les ports',
      goal: 'Séparer l’administration et l’informatique avec deux VLAN.',
      brief: R(`Les 4 PC sont dans le même réseau IP **192.168.1.0/24**. On veut séparer les services :
- VLAN **10** nommé **ADMIN** : ports **Fa0/1** et **Fa0/2** (PC1, PC2) ;
- VLAN **20** nommé **INFORMATIQUE** : ports **Fa0/3** et **Fa0/4** (PC3, PC4).
Vérifie avec « show vlan brief », puis teste : PC1 doit joindre PC2, mais **plus** PC3.`),
      devices: [['switch', 'SW1', 380, 140], ['pc', 'PC1', 140, 320, PCIP('192.168.1.1', '255.255.255.0')], ['pc', 'PC2', 300, 340, PCIP('192.168.1.2', '255.255.255.0')], ['pc', 'PC3', 460, 340, PCIP('192.168.1.3', '255.255.255.0')], ['pc', 'PC4', 620, 320, PCIP('192.168.1.4', '255.255.255.0')]],
      links: [['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)], ['PC3', NIC, 'SW1', FA(3)], ['PC4', NIC, 'SW1', FA(4)]],
      checks: [
        ['VLAN 10 « ADMIN » et 20 « INFORMATIQUE » créés', (h) => { const v = h.cfg('SW1').vlans; return ok(v[10] === 'ADMIN' && v[20] === 'INFORMATIQUE', 'vlan 10 → name ADMIN ; vlan 20 → name INFORMATIQUE'); }],
        ['Fa0/1-2 en access VLAN 10, Fa0/3-4 en access VLAN 20', (h) => ok([1, 2].every((i) => +h.port('SW1', FA(i)).access === 10) && [3, 4].every((i) => +h.port('SW1', FA(i)).access === 20), 'switchport access vlan sur chaque port (interface range possible)')],
        ['PC1 joint PC2 (même VLAN)', (h) => h.ping('PC1', '192.168.1.2')],
        ['PC3 joint PC4 (même VLAN)', (h) => h.ping('PC3', '192.168.1.4')],
        ['PC1 ne joint plus PC3 (VLAN différents)', (h) => h.noPing('PC1', '192.168.1.3')],
      ],
      hints: ['« interface range fa0/1 - 2 » configure plusieurs ports d’un coup.', 'Un VLAN = un domaine de diffusion : l’ARP de PC1 n’atteint plus PC3.'],
      sol: { SW1: 'en\nconf t\nvlan 10\nname ADMIN\nvlan 20\nname INFORMATIQUE\nexit\ninterface range fa0/1 - 2\nswitchport mode access\nswitchport access vlan 10\ninterface range fa0/3 - 4\nswitchport mode access\nswitchport access vlan 20\nend' },
      explain: 'Même avec des adresses IP du même réseau, deux VLAN ne communiquent pas : les diffusions ARP restent dans leur VLAN. Pour les relier, il faut un routeur (routage inter-VLAN).',
    },
    {
      id: 'trunk', lvl: 2, tags: ['VLAN', 'trunk', '802.1Q'], title: 'Relier deux switchs par un trunk',
      goal: 'Faire passer les VLAN 10 et 20 entre deux switchs sur un seul câble.',
      brief: R(`Les VLAN 10 et 20 existent déjà sur **SW1** et **SW2**, et les ports des PC sont affectés.
Le lien **Gi0/1 ↔ Gi0/1** entre les switchs est en mode access (VLAN 1) : rien ne passe.
1. Passe Gi0/1 en **trunk** des deux côtés.
2. N’autorise que les VLAN **10 et 20** sur le trunk.
3. Vérifie avec « show interfaces trunk ».`),
      devices: [['switch', 'SW1', 260, 160], ['switch', 'SW2', 560, 160], ['pc', 'PC1', 140, 340, PCIP('192.168.10.1', '255.255.255.0')], ['pc', 'PC2', 320, 360, PCIP('192.168.20.1', '255.255.255.0')], ['pc', 'PC3', 500, 360, PCIP('192.168.10.2', '255.255.255.0')], ['pc', 'PC4', 680, 340, PCIP('192.168.20.2', '255.255.255.0')]],
      links: [['SW1', G(1), 'SW2', G(1)], ['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)], ['PC3', NIC, 'SW2', FA(1)], ['PC4', NIC, 'SW2', FA(2)]],
      pre: { SW1: 'en\nconf t\nvlan 10\nname ADMIN\nvlan 20\nname INFO\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 20]]), SW2: 'en\nconf t\nvlan 10\nname ADMIN\nvlan 20\nname INFO\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 20]]) },
      checks: [
        ['Gi0/1 en trunk sur SW1 et SW2', (h) => ok(h.port('SW1', G(1)).mode === 'trunk' && h.port('SW2', G(1)).mode === 'trunk', 'switchport mode trunk des deux côtés')],
        ['Trunk limité aux VLAN 10 et 20', (h) => ok(['SW1', 'SW2'].every((s) => JSON.stringify(h.port(s, G(1)).allowed) === '[10,20]'), 'switchport trunk allowed vlan 10,20')],
        ['PC1 (VLAN 10) joint PC3 (VLAN 10)', (h) => h.ping('PC1', '192.168.10.2')],
        ['PC2 (VLAN 20) joint PC4 (VLAN 20)', (h) => h.ping('PC2', '192.168.20.2')],
      ],
      hints: ['Un trunk transporte plusieurs VLAN en ajoutant une étiquette 802.1Q (4 octets) dans la trame.', 'Les deux extrémités doivent être en trunk : sinon le switch en access rejette les trames étiquetées.'],
      sol: { SW1: 'en\nconf t\nint g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20\nend', SW2: 'en\nconf t\nint g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20\nend' },
      explain: 'En mode simulation, regarde une trame sur le lien entre switchs : elle porte l’étiquette VLAN 10 ou 20. Le VLAN natif (1) passe sans étiquette.',
    },
    {
      id: 'depannage-vlan', lvl: 2, tags: ['dépannage', 'VLAN', 'trunk'], title: 'Dépannage : trois pannes VLAN',
      goal: 'Trouver et corriger trois erreurs de configuration.',
      brief: R(`Le réseau devrait fonctionner comme le lab précédent (VLAN 10 et 20 sur deux switchs), mais **trois erreurs** ont été introduites.
Symptômes : PC2 ne joint pas PC4, et PC1 ne joint pas PC3.
Utilise **ping** (avec le mode simulation), « show vlan brief », « show interfaces trunk » et **ipconfig** pour trouver les pannes, puis corrige-les.`),
      devices: [['switch', 'SW1', 260, 160], ['switch', 'SW2', 560, 160], ['pc', 'PC1', 140, 340, PCIP('192.168.10.1', '255.255.255.0')], ['pc', 'PC2', 320, 360, PCIP('192.168.20.1', '255.255.255.0')], ['pc', 'PC3', 500, 360, PCIP('192.168.10.2', '255.255.255.0')], ['pc', 'PC4', 680, 340, PCIP('192.168.20.2', '255.255.255.128')]],
      links: [['SW1', G(1), 'SW2', G(1)], ['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)], ['PC3', NIC, 'SW2', FA(1)], ['PC4', NIC, 'SW2', FA(2)]],
      pre: {
        SW1: 'en\nconf t\nvlan 10\nvlan 20\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 20]]) + '\nint g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 20',
        SW2: 'en\nconf t\nvlan 10\nvlan 20\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 30]]) + '\nint g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20',
      },
      checks: [
        ['PC1 joint PC3 (VLAN 10)', (h) => h.ping('PC1', '192.168.10.2')],
        ['PC2 joint PC4 (VLAN 20)', (h) => h.ping('PC2', '192.168.20.2')],
        ['PC4 a un masque cohérent (/24)', (h) => ok(h.cfg('PC4').mask === '255.255.255.0', 'Le masque de PC4 est 255.255.255.128 alors que le réseau est en /24')],
        ['Le VLAN 30 inutile n’est plus utilisé', (h) => ok(+h.port('SW2', FA(2)).access === 20, 'SW2 Fa0/2 doit être dans le VLAN 20')],
      ],
      hints: ['« show interfaces trunk » sur SW1 : quels VLAN sont autorisés ?', '« show vlan brief » sur SW2 : dans quel VLAN est Fa0/2 ?', 'ipconfig sur PC4 : le masque est-il le même que celui de PC2 ?'],
      sol: { SW1: 'en\nconf t\nint g0/1\nswitchport trunk allowed vlan 10,20\nend', SW2: 'en\nconf t\nint fa0/2\nswitchport access vlan 20\nend', PC4: { mask: '255.255.255.0' } },
      explain: 'Méthode de dépannage : partir du symptôme, tester couche par couche (câble/port → VLAN → trunk → adressage IP). Le mode simulation montre où la trame est perdue.',
    },
    {
      id: 'inter-vlan', lvl: 2, tags: ['routage', 'VLAN', '802.1Q'], title: 'Routage inter-VLAN (router-on-a-stick)',
      goal: 'Permettre aux VLAN 10 et 20 de communiquer via un routeur.',
      brief: R(`Le switch est prêt (VLAN 10 et 20, trunk vers le routeur sur **Gi0/1**). Les PC ont leur passerelle (.1).
Sur **R1**, configure **une sous-interface par VLAN** sur **Gi0/0** :
- **Gi0/0.10** : encapsulation dot1Q 10, adresse **192.168.10.1/24** ;
- **Gi0/0.20** : encapsulation dot1Q 20, adresse **192.168.20.1/24** ;
- n’oublie pas « no shutdown » sur **Gi0/0**.
Puis vérifie que PC1 (VLAN 10) joint PC2 (VLAN 20), et fais un **tracert**.`),
      devices: [['router', 'R1', 380, 80], ['switch', 'SW1', 380, 230], ['pc', 'PC1', 200, 380, PCIP('192.168.10.10', '255.255.255.0', '192.168.10.1')], ['pc', 'PC2', 560, 380, PCIP('192.168.20.10', '255.255.255.0', '192.168.20.1')]],
      links: [['R1', G(0), 'SW1', G(1)], ['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)]],
      pre: { SW1: 'en\nconf t\nvlan 10\nvlan 20\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 20]]) + '\nint g0/1\nswitchport mode trunk' },
      checks: [
        ['Sous-interface Gi0/0.10 en dot1Q 10', (h) => ok((h.cfg('R1').ifaces[G(0) + '.10'] || {}).vlan === 10, 'interface g0/0.10 → encapsulation dot1Q 10')],
        ['Sous-interface Gi0/0.20 en dot1Q 20', (h) => ok((h.cfg('R1').ifaces[G(0) + '.20'] || {}).vlan === 20, 'interface g0/0.20 → encapsulation dot1Q 20')],
        ['PC1 joint sa passerelle 192.168.10.1', (h) => h.ping('PC1', '192.168.10.1')],
        ['PC1 (VLAN 10) joint PC2 (VLAN 20)', (h) => h.ping('PC1', '192.168.20.10')],
      ],
      hints: ['L’interface physique Gi0/0 n’a pas d’adresse IP mais doit être « no shutdown ».', 'Le numéro après le point est libre, mais on prend souvent le numéro du VLAN.'],
      sol: { R1: 'en\nconf t\nint g0/0\nno shutdown\nint g0/0.10\nencapsulation dot1Q 10\nip address 192.168.10.1 255.255.255.0\nint g0/0.20\nencapsulation dot1Q 20\nip address 192.168.20.1 255.255.255.0\nend' },
      explain: 'Le routeur reçoit les trames étiquetées sur un seul câble : l’étiquette 802.1Q désigne la sous-interface. Le paquet repart vers l’autre VLAN avec l’autre étiquette (et un TTL diminué de 1).',
    },
    {
      id: 'statique', lvl: 2, tags: ['routage'], title: 'Routage statique entre trois routeurs',
      goal: 'Écrire les routes statiques pour relier deux réseaux distants.',
      brief: R(`Trois routeurs en chaîne : **LAN A** (192.168.1.0/24) — R1 — 10.0.12.0/30 — R2 — 10.0.23.0/30 — R3 — **LAN B** (192.168.3.0/24). Les interfaces sont configurées.
Ajoute les **routes statiques** nécessaires pour que PC-A joigne PC-B **dans les deux sens** (« show ip route » pour vérifier). Contrainte : sur R1 et R3, utilise une **route par défaut**.`),
      devices: [['router', 'R1', 180, 160], ['router', 'R2', 400, 160], ['router', 'R3', 620, 160], ['pc', 'PC-A', 180, 340, PCIP('192.168.1.10', '255.255.255.0', '192.168.1.1')], ['pc', 'PC-B', 620, 340, PCIP('192.168.3.10', '255.255.255.0', '192.168.3.1')]],
      links: [['R1', G(1), 'R2', G(0)], ['R2', G(1), 'R3', G(1)], ['PC-A', NIC, 'R1', G(0)], ['PC-B', NIC, 'R3', G(0)]],
      pre: {
        R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.12.1 255.255.255.252\nno shut',
        R2: 'en\nconf t\nint g0/0\nip add 10.0.12.2 255.255.255.252\nno shut\nint g0/1\nip add 10.0.23.1 255.255.255.252\nno shut',
        R3: 'en\nconf t\nint g0/0\nip add 192.168.3.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.23.2 255.255.255.252\nno shut',
      },
      checks: [
        ['R1 a une route par défaut', (h) => ok(h.cfg('R1').routes.some((r) => r.net === '0.0.0.0' && r.mask === '0.0.0.0'), 'ip route 0.0.0.0 0.0.0.0 10.0.12.2')],
        ['R3 a une route par défaut', (h) => ok(h.cfg('R3').routes.some((r) => r.net === '0.0.0.0' && r.mask === '0.0.0.0'), 'ip route 0.0.0.0 0.0.0.0 10.0.23.1')],
        ['PC-A joint PC-B', (h) => h.ping('PC-A', '192.168.3.10')],
        ['PC-B joint PC-A', (h) => h.ping('PC-B', '192.168.1.10')],
      ],
      hints: ['R2 est au milieu : il connaît les deux liens /30 mais ni LAN A ni LAN B.', 'Le prochain saut d’une route doit être une adresse d’un réseau directement connecté.'],
      sol: { R1: 'en\nconf t\nip route 0.0.0.0 0.0.0.0 10.0.12.2', R3: 'en\nconf t\nip route 0.0.0.0 0.0.0.0 10.0.23.1', R2: 'en\nconf t\nip route 192.168.1.0 255.255.255.0 10.0.12.1\nip route 192.168.3.0 255.255.255.0 10.0.23.2' },
      explain: 'Un routeur ne connaît que ses réseaux directement connectés. Chaque routeur sur le chemin doit savoir aller ET revenir : oublier la route retour est la panne la plus fréquente.',
    },
    {
      id: 'dhcp', lvl: 2, tags: ['DHCP'], title: 'Serveur DHCP sur le routeur',
      goal: 'Distribuer automatiquement les adresses du LAN.',
      brief: R(`Le LAN **192.168.50.0/24** est derrière **R1** (Gi0/0 = 192.168.50.1). Les PC sont en **DHCP** mais n’obtiennent rien.
Sur R1 :
1. **Exclure** les adresses **192.168.50.1 à 192.168.50.10** (équipements fixes).
2. Créer le pool **LAN** : réseau 192.168.50.0/24, passerelle **192.168.50.1**, DNS **8.8.8.8**.
Puis sur chaque PC : **ipconfig /renew**.`),
      devices: [['router', 'R1', 380, 90], ['switch', 'SW1', 380, 230], ['pc', 'PC1', 220, 380, { dhcp: true }], ['pc', 'PC2', 540, 380, { dhcp: true }]],
      links: [['R1', G(0), 'SW1', G(1)], ['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)]],
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.50.1 255.255.255.0\nno shut' },
      checks: [
        ['Adresses 192.168.50.1 → .10 exclues', (h) => ok(h.cfg('R1').dhcp.excluded.some(([a, b]) => a === '192.168.50.1' && b === '192.168.50.10'), 'ip dhcp excluded-address 192.168.50.1 192.168.50.10')],
        ['PC1 obtient une adresse du LAN (après les exclusions)', (h) => { const r = h.dhcpIn('PC1', '192.168.50.0/24'); if (!r.ok) return r; return ok(A.ip2n(h.cfg('PC1').lease.ip) > A.ip2n('192.168.50.10') && h.cfg('PC1').lease.gw === '192.168.50.1', 'Adresse après .10 et passerelle 192.168.50.1 attendues'); }],
        ['PC2 obtient une adresse', (h) => h.dhcpIn('PC2', '192.168.50.0/24')],
        ['PC1 joint PC2', (h) => h.ping('PC1', h.cfg('PC2').lease ? h.cfg('PC2').lease.ip : '0.0.0.0')],
      ],
      hints: ['Les exclusions se configurent en mode (config), AVANT ou APRÈS le pool.', 'Dans « ip dhcp pool LAN » : network, default-router, dns-server.'],
      sol: { R1: 'en\nconf t\nip dhcp excluded-address 192.168.50.1 192.168.50.10\nip dhcp pool LAN\nnetwork 192.168.50.0 255.255.255.0\ndefault-router 192.168.50.1\ndns-server 8.8.8.8\nend' },
      explain: 'DHCP = DISCOVER (diffusion) → OFFER → REQUEST (diffusion) → ACK. En mode simulation, les 4 messages sont visibles. « show ip dhcp binding » liste les baux.',
    },
    {
      id: 'relais-dhcp', lvl: 3, tags: ['DHCP', 'routage'], title: 'Relais DHCP vers un serveur central',
      goal: 'Servir deux réseaux avec un seul serveur DHCP grâce au relais.',
      brief: R(`Le serveur **SRV-DHCP** (10.0.0.5, réseau serveurs) possède déjà deux pools : **LAN-A** (192.168.10.0/24) et **LAN-B** (192.168.20.0/24).
Les PC des LAN A et B sont en DHCP mais leurs **diffusions** ne traversent pas le routeur.
Sur **R1**, configure le **relais DHCP** sur les interfaces des deux LAN, puis fais « ipconfig /renew » sur les PC.`),
      devices: [['router', 'R1', 380, 140], ['server', 'SRV-DHCP', 380, 330, PCIP('10.0.0.5', '255.255.255.0', '10.0.0.1', { services: { dhcp: true, http: false, https: false }, dhcpPools: [{ name: 'LAN-A', gw: '192.168.10.1', dns: '10.0.0.5', start: '192.168.10.100', mask: '255.255.255.0', max: 50 }, { name: 'LAN-B', gw: '192.168.20.1', dns: '10.0.0.5', start: '192.168.20.100', mask: '255.255.255.0', max: 50 }] })], ['pc', 'PC-A', 140, 140, { dhcp: true }], ['pc', 'PC-B', 620, 140, { dhcp: true }]],
      links: [['R1', G(0), 'PC-A', NIC], ['R1', G(1), 'PC-B', NIC], ['R1', G(2), 'SRV-DHCP', NIC]],
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.10.1 255.255.255.0\nno shut\nint g0/1\nip add 192.168.20.1 255.255.255.0\nno shut\nint g0/2\nip add 10.0.0.1 255.255.255.0\nno shut' },
      checks: [
        ['PC-A reçoit une adresse du LAN A', (h) => h.dhcpIn('PC-A', '192.168.10.0/24')],
        ['PC-B reçoit une adresse du LAN B', (h) => h.dhcpIn('PC-B', '192.168.20.0/24')],
        ['PC-A joint le serveur', (h) => h.ping('PC-A', '10.0.0.5')],
      ],
      hints: ['La commande se tape dans l’interface qui REÇOIT la diffusion du client.', 'ip helper-address <adresse du serveur DHCP>'],
      sol: { R1: 'en\nconf t\nint g0/0\nip helper-address 10.0.0.5\nint g0/1\nip helper-address 10.0.0.5\nend' },
      explain: 'Le relais transforme la diffusion en paquet unicast vers le serveur et y ajoute « giaddr » (adresse de l’interface du relais) : c’est ainsi que le serveur choisit le bon pool.',
    },
    {
      id: 'pat', lvl: 2, tags: ['NAT', 'Internet'], title: 'Accès Internet avec PAT (NAT overload)',
      goal: 'Partager l’adresse publique du routeur entre tous les PC.',
      brief: R(`R1 relie le LAN **192.168.1.0/24** (Gi0/0, inside) à Internet (Gi0/1 = **203.0.113.2/30**, FAI = **203.0.113.1**).
1. Ajoute la **route par défaut** vers le FAI.
2. Crée l’ACL **1** qui autorise le LAN.
3. Active le **PAT** sur l’adresse de Gi0/1 (overload) et déclare les interfaces **inside / outside**.
Test : ping 8.8.8.8 et « curl http://www.exemple.com » depuis PC1 (DNS déjà réglé sur 8.8.8.8), puis « show ip nat translations ».`),
      devices: [['router', 'R1', 380, 150], ['cloud', 'Internet', 640, 150], ['switch', 'SW1', 160, 150], ['pc', 'PC1', 80, 330, PCIP('192.168.1.10', '255.255.255.0', '192.168.1.1', { dns: '8.8.8.8' })], ['pc', 'PC2', 260, 330, PCIP('192.168.1.11', '255.255.255.0', '192.168.1.1', { dns: '8.8.8.8' })]],
      links: [['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'Internet', 'Ethernet0'], ['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)]],
      setup: (net) => { net.dev('Internet').cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false }; },
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 203.0.113.2 255.255.255.252\nno shut' },
      checks: [
        ['Route par défaut vers 203.0.113.1', (h) => ok(h.cfg('R1').routes.some((r) => r.net === '0.0.0.0' && r.via === '203.0.113.1'), 'ip route 0.0.0.0 0.0.0.0 203.0.113.1')],
        ['PC1 ping 8.8.8.8', (h) => h.ping('PC1', '8.8.8.8')],
        ['PC2 ouvre le site web (TCP 80)', (h) => h.tcp('PC2', 'www.exemple.com', 80)],
        ['Les deux PC partagent l’adresse publique (PAT)', (h) => { h.ping('PC1', '8.8.8.8'); h.ping('PC2', '8.8.8.8'); const t = h.net.natTable(h.dev('R1')); return ok(t.filter((x) => !x.static && x.ig === A.ip2n('203.0.113.2')).length >= 2, 'ip nat inside source list 1 interface g0/1 overload'); }],
      ],
      hints: ['Sans NAT, Internet ignore les adresses privées (RFC 1918) : regarde la raison dans le mode simulation.', 'inside = côté LAN, outside = côté Internet.'],
      sol: { R1: 'en\nconf t\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.1.0 0.0.0.255\nip nat inside source list 1 interface g0/1 overload\nint g0/0\nip nat inside\nint g0/1\nip nat outside\nend' },
      explain: 'Le PAT remplace l’adresse source privée par l’adresse publique ET change le port source (ou l’identifiant ICMP) pour distinguer les PC. La table de traduction permet de renvoyer la réponse au bon PC.',
    },
    {
      id: 'nat-statique', lvl: 3, tags: ['NAT', 'serveur'], title: 'Publier un serveur web (NAT statique)',
      goal: 'Rendre le serveur web interne joignable depuis Internet.',
      brief: R(`Le serveur **WEB** (192.168.50.10) est derrière R1. Le FAI a attribué le bloc **203.0.113.0/29** : R1 a déjà **203.0.113.2**, et l’adresse **203.0.113.3** est réservée au serveur.
Configure un **NAT statique** 192.168.50.10 ↔ 203.0.113.3 (inside / outside), puis vérifie qu’un client d’Internet ouvre **http://203.0.113.3**.`),
      devices: [['router', 'R1', 380, 150], ['cloud', 'Internet', 640, 150], ['server', 'WEB', 160, 320, PCIP('192.168.50.10', '255.255.255.0', '192.168.50.1', { services: { http: true, https: true } })]],
      links: [['R1', G(1), 'Internet', 'Ethernet0'], ['R1', G(0), 'WEB', NIC]],
      setup: (net) => { net.dev('Internet').cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.248', shutdown: false }; },
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.50.1 255.255.255.0\nno shut\nint g0/1\nip add 203.0.113.2 255.255.255.248\nno shut\nip route 0.0.0.0 0.0.0.0 203.0.113.1' },
      checks: [
        ['NAT statique 192.168.50.10 → 203.0.113.3', (h) => ok(h.cfg('R1').nat.statics.some((s) => s.inside === '192.168.50.10' && s.outside === '203.0.113.3'), 'ip nat inside source static 192.168.50.10 203.0.113.3')],
        ['Internet ouvre http://203.0.113.3', (h) => { const r = h.net.tcp('Internet', '203.0.113.3', 80); return ok(r.ok, r.reason); }],
        ['Le serveur sort sur Internet avec son adresse publique', (h) => h.ping('WEB', '8.8.8.8')],
      ],
      hints: ['inside = Gi0/0 (côté serveur), outside = Gi0/1 (côté Internet).', 'Le routeur répond à l’ARP pour 203.0.113.3 sur l’interface outside (proxy ARP du NAT).'],
      sol: { R1: 'en\nconf t\nip nat inside source static 192.168.50.10 203.0.113.3\nint g0/0\nip nat inside\nint g0/1\nip nat outside\nend' },
      explain: 'Le NAT statique est une traduction 1 pour 1 permanente : elle fonctionne dans les deux sens, contrairement au PAT qui n’autorise que les connexions initiées de l’intérieur.',
    },
    {
      id: 'redirection-port', lvl: 3, tags: ['NAT', 'PAT', 'serveur'], title: 'Redirection de port : deux serveurs, une adresse publique',
      goal: 'Publier deux serveurs internes avec la seule adresse publique de la box.',
      brief: R(`R1 n’a qu’**une** adresse publique : **203.0.113.2** (interface Gi0/1). Derrière lui :
- **WEB** (192.168.50.10) : site en HTTP, port **80** ;
- **CAM** (192.168.50.20) : interface d’administration en HTTP, port **80** aussi.
Le PAT existe déjà (les postes sortent sur Internet). Ajoute **deux redirections de port** : le port public **80** mène à WEB, le port public **8080** mène à CAM. Les autres ports doivent rester fermés.`),
      devices: [['router', 'R1', 380, 150], ['cloud', 'Internet', 640, 150], ['switch', 'SW1', 300, 290], ['server', 'WEB', 160, 400, PCIP('192.168.50.10', '255.255.255.0', '192.168.50.1', { services: { http: true, https: true } })], ['server', 'CAM', 440, 400, PCIP('192.168.50.20', '255.255.255.0', '192.168.50.1', { services: { http: true, https: false } })]],
      links: [['R1', G(1), 'Internet', 'Ethernet0'], ['R1', G(0), 'SW1', G(1)], ['SW1', FA(1), 'WEB', NIC], ['SW1', FA(2), 'CAM', NIC]],
      setup: (net) => { net.dev('Internet').cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false }; },
      pre: { R1: 'en\nconf t\naccess-list 1 permit 192.168.50.0 0.0.0.255\nip nat inside source list 1 interface g0/1 overload\nint g0/0\nip add 192.168.50.1 255.255.255.0\nip nat inside\nno shut\nint g0/1\nip add 203.0.113.2 255.255.255.252\nip nat outside\nno shut\nip route 0.0.0.0 0.0.0.0 203.0.113.1' },
      checks: [
        ['Internet ouvre http://203.0.113.2 (WEB)', (h) => { const r = h.net.tcp('Internet', '203.0.113.2', 80); const t = h.cfg('R1').nat.statics.some((s) => s.proto === 'tcp' && s.gport === 80 && s.lport === 80 && s.inside === '192.168.50.10'); return ok(r.ok && t, r.ok ? 'Le port public 80 doit mener à 192.168.50.10, port 80.' : r.reason); }],
        ['Internet ouvre http://203.0.113.2:8080 (CAM)', (h) => { const r = h.net.tcp('Internet', '203.0.113.2', 8080); const t = h.cfg('R1').nat.statics.some((s) => s.proto === 'tcp' && s.gport === 8080 && s.lport === 80 && s.inside === '192.168.50.20'); return ok(r.ok && t, r.ok ? 'Le port public 8080 doit mener à 192.168.50.20, port 80.' : r.reason); }],
        ['Le port 443 reste fermé depuis Internet', (h) => ok(!h.net.tcp('Internet', '203.0.113.2', 443).ok && !h.cfg('R1').nat.statics.some((s) => !s.proto), 'Ne publie que les ports demandés : pas de NAT statique complet.')],
        ['Les serveurs sortent toujours sur Internet (PAT)', (h) => h.ping('CAM', '8.8.8.8')],
      ],
      hints: ['La commande se lit de gauche à droite : adresse interne, port interne, adresse publique, port public.', 'Les deux serveurs écoutent sur le port 80 : c’est le port **public** qui les distingue.', 'ip nat inside source static tcp 192.168.50.10 80 203.0.113.2 80'],
      sol: { R1: 'en\nconf t\nip nat inside source static tcp 192.168.50.10 80 203.0.113.2 80\nip nat inside source static tcp 192.168.50.20 80 203.0.113.2 8080\nend' },
      explain: 'La redirection de port associe un port de l’adresse publique à une machine et un port internes. Tout port non redirigé reste injoignable depuis Internet. En production, on placerait ces serveurs dans une DMZ et on n’exposerait pas une interface d’administration sans VPN.',
    },
    {
      id: 'acl-standard', lvl: 2, tags: ['ACL', 'sécurité'], title: 'ACL standard : protéger le réseau des serveurs',
      goal: 'Interdire le réseau invité vers les serveurs, autoriser l’administration.',
      brief: R(`R1 relie trois réseaux : **ADMIN** 192.168.10.0/24 (Gi0/0), **INVITÉS** 192.168.30.0/24 (Gi0/1), **SERVEURS** 192.168.20.0/24 (Gi0/2).
Crée une **ACL standard** qui :
- **refuse** le réseau 192.168.30.0/24,
- **autorise** tout le reste,
et applique-la **au plus près de la destination** (sur Gi0/2, en sortie).`),
      devices: [['router', 'R1', 380, 170], ['pc', 'ADMIN1', 140, 90, PCIP('192.168.10.10', '255.255.255.0', '192.168.10.1')], ['pc', 'INVITE1', 140, 320, PCIP('192.168.30.10', '255.255.255.0', '192.168.30.1')], ['server', 'SRV', 640, 170, PCIP('192.168.20.10', '255.255.255.0', '192.168.20.1')]],
      links: [['R1', G(0), 'ADMIN1', NIC], ['R1', G(1), 'INVITE1', NIC], ['R1', G(2), 'SRV', NIC]],
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.10.1 255.255.255.0\nno shut\nint g0/1\nip add 192.168.30.1 255.255.255.0\nno shut\nint g0/2\nip add 192.168.20.1 255.255.255.0\nno shut' },
      checks: [
        ['Une ACL standard existe', (h) => ok(Object.values(h.cfg('R1').acls).some((a) => a.type === 'standard'), 'access-list 10 deny 192.168.30.0 0.0.0.255 …')],
        ['INVITE1 ne joint plus le serveur', (h) => h.noPing('INVITE1', '192.168.20.10')],
        ['ADMIN1 joint toujours le serveur', (h) => h.ping('ADMIN1', '192.168.20.10')],
        ['INVITE1 joint encore sa passerelle et ADMIN1', (h) => h.ping('INVITE1', '192.168.10.10')],
      ],
      hints: ['Une ACL se termine par un « deny any » implicite : n’oublie pas « permit any ».', 'Le masque générique (wildcard) de /24 est 0.0.0.255.', 'Une ACL standard filtre seulement l’adresse SOURCE → on la place près de la destination.'],
      sol: { R1: 'en\nconf t\naccess-list 10 deny 192.168.30.0 0.0.0.255\naccess-list 10 permit any\nint g0/2\nip access-group 10 out\nend' },
      explain: 'Placée en entrée sur Gi0/1, l’ACL standard aurait aussi bloqué INVITÉS → ADMIN. En sortie de Gi0/2, seul l’accès aux serveurs est filtré.',
    },
    {
      id: 'acl-etendue', lvl: 3, tags: ['ACL', 'sécurité', 'NAT'], title: 'ACL étendue : Wi-Fi invités isolé',
      goal: 'Les invités vont sur Internet mais jamais sur le réseau interne.',
      brief: R(`Réseaux : **INTERNE** 192.168.20.0/24 (serveur web 192.168.20.10) et **INVITÉS** 192.168.30.0/24 (portable en Wi-Fi). L’accès Internet (PAT) est déjà fonctionnel.
Crée l’**ACL étendue 130**, appliquée **en entrée** sur l’interface des invités (Gi0/1), qui :
1. **refuse** tout trafic des invités vers 192.168.20.0/24 ;
2. **autorise** le reste (Internet).
Vérifie : le portable joint 8.8.8.8 mais pas 192.168.20.10, et le PC interne ouvre toujours http://192.168.20.10.`),
      devices: [['router', 'R1', 380, 170], ['cloud', 'Internet', 640, 170], ['server', 'WEB-INT', 380, 360, PCIP('192.168.20.10', '255.255.255.0', '192.168.20.1', { services: { http: true } })], ['switch', 'SW1', 150, 330], ['pc', 'PC-INT', 60, 470, PCIP('192.168.20.20', '255.255.255.0', '192.168.20.1')], ['ap', 'AP-INVITES', 150, 80], ['laptop', 'INVITE', 40, 200, PCIP('192.168.30.10', '255.255.255.0', '192.168.30.1', { dns: '8.8.8.8', wifi: { ssid: 'INVITES', key: 'bienvenue2026' } })]],
      links: [['R1', G(1), 'AP-INVITES', 'GigabitEthernet0'], ['INVITE', 'Wireless0', 'AP-INVITES', 'Radio'], ['R1', G(2), 'Internet', 'Ethernet0'], ['R1', G(0), 'SW1', G(1)], ['WEB-INT', NIC, 'SW1', FA(1)], ['PC-INT', NIC, 'SW1', FA(2)]],
      setup: (net) => { net.dev('Internet').cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false }; Object.assign(net.dev('AP-INVITES').cfg, { ssid: 'INVITES', key: 'bienvenue2026' }); },
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.20.1 255.255.255.0\nip nat inside\nno shut\nint g0/1\nip add 192.168.30.1 255.255.255.0\nip nat inside\nno shut\nint g0/2\nip add 203.0.113.2 255.255.255.252\nip nat outside\nno shut\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 192.168.0.0 0.0.255.255\nip nat inside source list 1 interface g0/2 overload' },
      checks: [
        ['ACL étendue 130 appliquée en entrée sur Gi0/1', (h) => ok((h.cfg('R1').ifaces[G(1)] || {}).aclIn === '130' && (h.cfg('R1').acls['130'] || {}).type === 'extended', 'int g0/1 → ip access-group 130 in')],
        ['Le portable invité ne joint plus le réseau interne', (h) => h.noPing('INVITE', '192.168.20.10')],
        ['Le portable invité ne peut pas ouvrir le site interne', (h) => h.noTcp('INVITE', '192.168.20.10', 80)],
        ['Le portable invité va toujours sur Internet', (h) => h.ping('INVITE', '8.8.8.8')],
        ['Le PC interne ouvre http://192.168.20.10', (h) => h.tcp('PC-INT', '192.168.20.10', 80)],
      ],
      hints: ['Syntaxe : access-list 130 deny ip <source> <wildcard> <destination> <wildcard>', 'Une ACL étendue filtre source ET destination → on la place près de la SOURCE.'],
      sol: { R1: 'en\nconf t\naccess-list 130 deny ip 192.168.30.0 0.0.0.255 192.168.20.0 0.0.0.255\naccess-list 130 permit ip any any\nint g0/1\nip access-group 130 in\nend' },
      explain: 'L’ACL étendue est placée près de la source : le trafic interdit est détruit dès son entrée dans le routeur, sans consommer de ressources plus loin.',
    },
    {
      id: 'dmz', lvl: 3, tags: ['pare-feu', 'DMZ', 'sécurité'], title: 'DMZ derrière un pare-feu',
      goal: 'Écrire la politique de filtrage d’un pare-feu à trois zones.',
      brief: R(`Le pare-feu **FW1** relie le **LAN** (192.168.1.0/24, Gi0/0), la **DMZ** (198.51.100.0/24, Gi0/1, serveur web public) et **Internet** (Gi0/2). Par défaut il **bloque tout** ; il est **à états** (les réponses d’une connexion autorisée repassent).
Dans l’onglet **Pare-feu** de FW1, écris les règles pour que :
1. le **LAN** accède à la DMZ (tout) ;
2. **Internet** accède au serveur de la DMZ **uniquement en HTTP (TCP 80)** ;
3. la **DMZ ne puisse jamais initier** de connexion vers le LAN ;
4. Internet n’accède **pas** au LAN.`),
      devices: [['firewall', 'FW1', 380, 170], ['cloud', 'Internet', 640, 170], ['server', 'WEB-DMZ', 380, 360, PCIP('198.51.100.10', '255.255.255.0', '198.51.100.1', { services: { http: true, https: true, ssh: true } })], ['pc', 'PC-LAN', 120, 170, PCIP('192.168.1.10', '255.255.255.0', '192.168.1.1')]],
      links: [['FW1', G(0), 'PC-LAN', NIC], ['FW1', G(1), 'WEB-DMZ', NIC], ['FW1', G(2), 'Internet', 'Ethernet0']],
      setup: (net) => { const i = net.dev('Internet'); i.cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false }; i.cfg.routes.push({ net: '198.51.100.0', mask: '255.255.255.0', via: '203.0.113.2' }); },
      pre: { FW1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 198.51.100.1 255.255.255.0\nno shut\nint g0/2\nip add 203.0.113.2 255.255.255.252\nno shut\nip route 0.0.0.0 0.0.0.0 203.0.113.1' },
      checks: [
        ['Le LAN accède au serveur DMZ', (h) => h.tcp('PC-LAN', '198.51.100.10', 80)],
        ['Internet ouvre le site web de la DMZ (TCP 80)', (h) => { const r = h.net.tcp('Internet', '198.51.100.10', 80); return ok(r.ok, r.reason); }],
        ['Internet ne peut pas se connecter en SSH à la DMZ', (h) => { const r = h.net.tcp('Internet', '198.51.100.10', 22); return ok(!r.ok, 'Seul TCP 80 doit être ouvert depuis Internet'); }],
        ['La DMZ ne peut pas joindre le LAN', (h) => h.noPing('WEB-DMZ', '192.168.1.10')],
        ['Internet ne joint pas le LAN', (h) => { const r = h.net.echo('Internet', A.ip2n('192.168.1.10')); return ok(!r.ok, 'Internet ne doit jamais atteindre le LAN'); }],
      ],
      hints: ['Une règle « autoriser » suffit pour l’aller : le retour est accepté automatiquement (pare-feu à états).', 'Règle Internet → DMZ : entrée Gi0/2, protocole tcp, destination 198.51.100.10, port 80.'],
      sol: { FW1: (net, d) => { d.cfg.fw.rules = [
        { in: G(0), proto: 'any', src: '192.168.1.0/24', dst: '198.51.100.0/24', port: 'any', action: 'allow' },
        { in: G(2), proto: 'tcp', src: 'any', dst: '198.51.100.10', port: '80', action: 'allow' }]; } },
      solution: R(`Règles du pare-feu (dans l’ordre) :
| N° | Entrée | Protocole | Source | Destination | Port | Action |
|---|---|---|---|---|---|---|
| 1 | Gi0/0 (LAN) | any | 192.168.1.0/24 | 198.51.100.0/24 | any | autoriser |
| 2 | Gi0/2 (Internet) | tcp | any | 198.51.100.10 | 80 | autoriser |
| — | tout le reste | | | | | refusé par défaut |
Aucune règle depuis la DMZ : elle ne peut rien initier vers le LAN, seules les **réponses** aux connexions du LAN repassent (état).`),
      explain: 'La DMZ héberge les services exposés : si le serveur web est piraté, l’attaquant reste bloqué dans la DMZ. C’est le principe de segmentation et de moindre privilège.',
    },
    {
      id: 'ssh', lvl: 2, tags: ['sécurité', 'SSH'], title: 'Sécuriser l’accès au routeur (SSH)',
      goal: 'Remplacer Telnet par SSH avec authentification locale.',
      brief: R(`L’administrateur (PC-ADMIN) gère **R1** à distance. Sécurise l’accès :
1. hostname **R1**, **enable secret** « Adm!n2026 » ;
2. compte local **admin** / secret **SshP@ss** ;
3. domaine **ciel.local** puis génère une clé **RSA 1024 bits** ;
4. lignes **vty 0 4** : **login local** et **SSH uniquement** ;
5. **chiffre** les mots de passe restants (service password-encryption).
Teste depuis PC-ADMIN : « ssh -l admin 192.168.1.1 » doit marcher, « telnet 192.168.1.1 » doit être refusé.`),
      devices: [['router', 'R1', 420, 170], ['pc', 'PC-ADMIN', 160, 170, PCIP('192.168.1.10', '255.255.255.0', '192.168.1.1')]],
      links: [['R1', G(0), 'PC-ADMIN', NIC]],
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nline vty 0 4\npassword cisco\nlogin' },
      checks: [
        ['enable secret configuré', (h) => ok(h.cfg('R1').sec.enableSecret === 'Adm!n2026', 'enable secret Adm!n2026')],
        ['Compte local admin', (h) => ok((h.cfg('R1').sec.users.admin || {}).secret === 'SshP@ss', 'username admin secret SshP@ss')],
        ['SSH ouvert (TCP 22)', (h) => h.tcp('PC-ADMIN', '192.168.1.1', 22)],
        ['Telnet refusé (TCP 23)', (h) => h.noTcp('PC-ADMIN', '192.168.1.1', 23)],
        ['Authentification locale sur les vty', (h) => ok(h.cfg('R1').sec.vty.login === 'local', 'line vty 0 4 → login local')],
        ['Mots de passe chiffrés', (h) => ok(h.cfg('R1').sec.pwdEnc, 'service password-encryption')],
      ],
      hints: ['La clé RSA exige un hostname différent de « Router » et un nom de domaine.', 'transport input ssh interdit Telnet (qui transmet tout en clair).'],
      sol: { R1: 'en\nconf t\nhostname R1\nenable secret Adm!n2026\nusername admin secret SshP@ss\nip domain-name ciel.local\ncrypto key generate rsa general-keys modulus 1024\nline vty 0 4\nlogin local\ntransport input ssh\nexit\nservice password-encryption\nend' },
      explain: 'Telnet transmet identifiant et mot de passe en clair (visibles dans Wireshark). SSH chiffre la session grâce à la paire de clés RSA du routeur.',
    },
    {
      id: 'switch-admin', lvl: 2, tags: ['switch', 'VLAN', 'SSH'], title: 'Administrer un switch à distance (VLAN de gestion)',
      goal: 'Donner une adresse de gestion au switch et le joindre depuis un autre réseau.',
      brief: R(`Le switch **SW1** doit être administrable depuis le poste **PC-ADMIN** (réseau 10.99.0.0/24 derrière R1).
1. Crée le **VLAN 99 GESTION**, puis l’interface **Vlan99** avec l’adresse **192.168.99.2/24** (no shutdown).
2. Donne au switch sa **passerelle** : 192.168.99.1 (ip default-gateway).
3. Le trunk vers R1 (Gi0/1) et la sous-interface Gi0/0.99 de R1 sont déjà prêts.
Test : depuis PC-ADMIN, ping 192.168.99.2.`),
      devices: [['router', 'R1', 380, 100], ['switch', 'SW1', 380, 260], ['pc', 'PC-ADMIN', 640, 100, PCIP('10.99.0.10', '255.255.255.0', '10.99.0.1')]],
      links: [['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'PC-ADMIN', NIC]],
      pre: { R1: 'en\nconf t\nint g0/0\nno shut\nint g0/0.99\nencapsulation dot1Q 99\nip add 192.168.99.1 255.255.255.0\nint g0/1\nip add 10.99.0.1 255.255.255.0\nno shut', SW1: 'en\nconf t\nint g0/1\nswitchport mode trunk' },
      checks: [
        ['VLAN 99 GESTION créé', (h) => ok(h.cfg('SW1').vlans[99] === 'GESTION', 'vlan 99 → name GESTION')],
        ['Interface Vlan99 en 192.168.99.2/24', (h) => { const s = h.cfg('SW1').svi[99] || {}; return ok(s.ip === '192.168.99.2' && s.mask === '255.255.255.0' && !s.shutdown, 'interface vlan 99 → ip address 192.168.99.2 255.255.255.0 → no shutdown'); }],
        ['PC-ADMIN joint le switch', (h) => h.ping('PC-ADMIN', '192.168.99.2')],
      ],
      hints: ['Un switch de niveau 2 a besoin d’une SVI (interface VLAN) pour avoir une adresse IP.', 'Sans « ip default-gateway », le switch ne sait pas répondre à un autre réseau.'],
      sol: { SW1: 'en\nconf t\nvlan 99\nname GESTION\nexit\ninterface vlan 99\nip address 192.168.99.2 255.255.255.0\nno shutdown\nexit\nip default-gateway 192.168.99.1\nend' },
      explain: 'La SVI est une interface virtuelle du switch dans un VLAN. Isoler la gestion dans un VLAN dédié limite qui peut atteindre les équipements réseau.',
    },
    {
      id: 'diag-ip', lvl: 1, tags: ['dépannage', 'IP'], title: 'Dépannage : le PC n’accède pas au serveur',
      goal: 'Diagnostiquer une configuration IP incorrecte.',
      brief: R(`**PC-COMPTA** ne joint pas le serveur **SRV** (192.168.20.10), alors que **PC-RH** y arrive.
Compare les deux configurations avec **ipconfig**, utilise **ping** vers la passerelle puis vers le serveur, et corrige la configuration de PC-COMPTA.`),
      devices: [['router', 'R1', 380, 130], ['switch', 'SW1', 200, 270], ['pc', 'PC-RH', 80, 420, PCIP('192.168.10.11', '255.255.255.0', '192.168.10.1')], ['pc', 'PC-COMPTA', 320, 420, PCIP('192.168.10.12', '255.255.255.0', '192.168.10.254')], ['server', 'SRV', 620, 130, PCIP('192.168.20.10', '255.255.255.0', '192.168.20.1')]],
      links: [['R1', G(0), 'SW1', G(1)], ['PC-RH', NIC, 'SW1', FA(1)], ['PC-COMPTA', NIC, 'SW1', FA(2)], ['R1', G(1), 'SRV', NIC]],
      pre: { R1: 'en\nconf t\nint g0/0\nip add 192.168.10.1 255.255.255.0\nno shut\nint g0/1\nip add 192.168.20.1 255.255.255.0\nno shut' },
      checks: [
        ['PC-COMPTA joint sa passerelle', (h) => h.ping('PC-COMPTA', '192.168.10.1')],
        ['PC-COMPTA joint le serveur', (h) => h.ping('PC-COMPTA', '192.168.20.10')],
      ],
      hints: ['La passerelle d’un PC doit être l’adresse du routeur dans SON réseau.', 'ipconfig sur les deux PC : quelle ligne diffère ?'],
      sol: { 'PC-COMPTA': { gw: '192.168.10.1' } },
      explain: 'Un PC envoie au routeur tout ce qui sort de son réseau. Avec une mauvaise passerelle (192.168.10.254 n’existe pas), la requête ARP reste sans réponse.',
    },
    {
      id: 'sujet-mediatheques', lvl: 3, tags: ['sujet blanc', 'VLAN', 'routage', 'NAT'], title: 'Sujet blanc : réseau des médiathèques',
      goal: 'Monter l’architecture complète du sujet « Lire Ensemble ».',
      brief: R(`Reprise du sujet blanc **Médiathèques « Lire Ensemble »**. Plan d’adressage :
| VLAN | Nom | Réseau | Passerelle (R1) |
|---|---|---|---|
| 10 | PERSONNEL | 172.16.10.0/24 | 172.16.10.254 |
| 20 | PUBLIC | 172.16.20.0/24 | 172.16.20.254 |
| 30 | SERVEURS | 172.16.30.0/27 | 172.16.30.30 |
Les VLAN et les ports d’accès de SW1 sont faits ; Internet : R1 Gi0/1 = **203.0.113.2/30**, FAI 203.0.113.1.
À faire : le **trunk** SW1 Gi0/1 ↔ R1, les **sous-interfaces** de R1 (Gi0/0.10, .20, .30), la **route par défaut** et le **PAT** pour les trois VLAN.`),
      devices: [['router', 'R1', 380, 90], ['cloud', 'Internet', 640, 90], ['switch', 'SW1', 380, 250], ['pc', 'PC-PERSO', 160, 420, PCIP('172.16.10.10', '255.255.255.0', '172.16.10.254', { dns: '8.8.8.8' })], ['pc', 'PC-PUBLIC', 380, 440, PCIP('172.16.20.10', '255.255.255.0', '172.16.20.254', { dns: '8.8.8.8' })], ['server', 'SRV-SIGB', 600, 420, PCIP('172.16.30.10', '255.255.255.224', '172.16.30.30', { services: { http: true, https: true } })]],
      links: [['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'Internet', 'Ethernet0'], ['PC-PERSO', NIC, 'SW1', FA(1)], ['PC-PUBLIC', NIC, 'SW1', FA(2)], ['SRV-SIGB', NIC, 'SW1', FA(3)]],
      setup: (net) => { net.dev('Internet').cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false }; },
      pre: { SW1: 'en\nconf t\nvlan 10\nname PERSONNEL\nvlan 20\nname PUBLIC\nvlan 30\nname SERVEURS\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 20], ['fa0/3', 30]]), R1: 'en\nconf t\nint g0/1\nip add 203.0.113.2 255.255.255.252\nno shut' },
      checks: [
        ['PC-PERSO joint le serveur SIGB', (h) => h.ping('PC-PERSO', '172.16.30.10')],
        ['PC-PUBLIC ouvre le site du SIGB (TCP 443)', (h) => h.tcp('PC-PUBLIC', '172.16.30.10', 443)],
        ['PC-PERSO joint Internet (8.8.8.8)', (h) => h.ping('PC-PERSO', '8.8.8.8')],
        ['PC-PUBLIC ouvre http://www.exemple.com', (h) => h.tcp('PC-PUBLIC', 'www.exemple.com', 80)],
      ],
      hints: ['/27 → masque 255.255.255.224 ; la passerelle .30 est la dernière adresse utilisable.', 'L’ACL du PAT doit couvrir 172.16.0.0/16 (wildcard 0.0.255.255).'],
      sol: { SW1: 'en\nconf t\nint g0/1\nswitchport mode trunk\nswitchport trunk allowed vlan 10,20,30', R1: 'en\nconf t\nint g0/0\nno shut\nint g0/0.10\nencapsulation dot1Q 10\nip add 172.16.10.254 255.255.255.0\nip nat inside\nint g0/0.20\nencapsulation dot1Q 20\nip add 172.16.20.254 255.255.255.0\nip nat inside\nint g0/0.30\nencapsulation dot1Q 30\nip add 172.16.30.30 255.255.255.224\nip nat inside\nint g0/1\nip nat outside\nexit\nip route 0.0.0.0 0.0.0.0 203.0.113.1\naccess-list 1 permit 172.16.0.0 0.0.255.255\nip nat inside source list 1 interface g0/1 overload\nend' },
      explain: 'C’est l’architecture la plus fréquente à l’E4 : VLAN + routage inter-VLAN + PAT. Pense à vérifier chaque couche : trunk (show interfaces trunk), sous-interfaces (show ip interface brief), routes (show ip route), NAT (show ip nat translations).',
    },
    {
      id: 'sujet-laiterie', lvl: 3, tags: ['sujet blanc', 'ACL', 'OT'], title: 'Sujet blanc : filtrer le réseau industriel (Laiterie)',
      goal: 'Appliquer la matrice de flux du sujet BioLait avec une ACL étendue.',
      brief: R(`Reprise du sujet **Laiterie BioLait**. Le routeur **R-ASA** relie le réseau **OT** 10.20.0.0/26 (supervision 10.20.0.10, automate 10.20.0.21), le réseau **bureautique** 192.168.1.0/24 et le **serveur d’historisation** 172.30.0.5 (MariaDB 3306, web 443).
Matrice de flux à respecter (tout le reste est interdit vers le serveur) :
| Source | Destination | Service |
|---|---|---|
| supervision 10.20.0.10 | 172.30.0.5 | TCP 3306 |
| bureautique 192.168.1.0/24 | 172.30.0.5 | TCP 443 |
Écris l’ACL étendue nommée **VERS-HISTO** et applique-la en **sortie** de l’interface du serveur (Gi0/2).`),
      devices: [['router', 'R-ASA', 380, 170], ['pc', 'SUPERVISION', 120, 80, PCIP('10.20.0.10', '255.255.255.192', '10.20.0.1')], ['pc', 'AUTOMATE', 120, 260, PCIP('10.20.0.21', '255.255.255.192', '10.20.0.1')], ['switch', 'SW-OT', 250, 170], ['pc', 'BUREAU', 380, 380, PCIP('192.168.1.57', '255.255.255.0', '192.168.1.1')], ['server', 'HISTO', 640, 170, PCIP('172.30.0.5', '255.255.255.240', '172.30.0.1', { services: { mysql: true, https: true, http: false, ssh: true } })]],
      links: [['SUPERVISION', NIC, 'SW-OT', FA(1)], ['AUTOMATE', NIC, 'SW-OT', FA(2)], ['SW-OT', G(1), 'R-ASA', G(0)], ['BUREAU', NIC, 'R-ASA', G(1)], ['HISTO', NIC, 'R-ASA', G(2)]],
      pre: { 'R-ASA': 'en\nconf t\nint g0/0\nip add 10.20.0.1 255.255.255.192\nno shut\nint g0/1\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/2\nip add 172.30.0.1 255.255.255.240\nno shut' },
      checks: [
        ['La supervision écrit dans MariaDB (TCP 3306)', (h) => h.tcp('SUPERVISION', '172.30.0.5', 3306)],
        ['L’automate ne joint PAS MariaDB', (h) => h.noTcp('AUTOMATE', '172.30.0.5', 3306)],
        ['La bureautique consulte le web (TCP 443)', (h) => h.tcp('BUREAU', '172.30.0.5', 443)],
        ['La bureautique n’accède pas à MariaDB', (h) => h.noTcp('BUREAU', '172.30.0.5', 3306)],
        ['SSH vers le serveur interdit', (h) => h.noTcp('SUPERVISION', '172.30.0.5', 22)],
      ],
      hints: ['Une règle par ligne de la matrice : permit tcp host 10.20.0.10 host 172.30.0.5 eq 3306 …', 'Le deny implicite final bloque tout le reste : pas besoin d’écrire « deny ip any any ».', 'En sortie de Gi0/2, la réponse du serveur n’est pas filtrée par cette ACL.'],
      sol: { 'R-ASA': 'en\nconf t\nip access-list extended VERS-HISTO\npermit tcp host 10.20.0.10 host 172.30.0.5 eq 3306\npermit tcp 192.168.1.0 0.0.0.255 host 172.30.0.5 eq 443\nexit\nint g0/2\nip access-group VERS-HISTO out\nend' },
      explain: 'C’est la traduction directe d’une matrice de flux en ACL : chaque flux autorisé devient une ligne « permit », dans l’ordre du plus précis au plus général, et le refus implicite protège le reste.',
    },
    {
      id: 'sujet-aquarium', lvl: 3, tags: ['sujet blanc', 'IoT', 'VLAN', 'ACL'], title: 'Sujet blanc : VLAN IoT de l’aquarium',
      goal: 'Isoler les capteurs IoT : seul le broker MQTT leur est accessible.',
      brief: R(`Reprise du sujet **Aquarium Atlantis**. Plan : **VLAN 10 ADMIN** 192.168.10.0/24, **VLAN 20 IOT** 192.168.20.0/26 (ESP32), **VLAN 30 SERVEURS** 192.168.30.0/28 (broker MQTT **192.168.30.4**). Routage inter-VLAN par R1 (déjà configuré).
Écris l’ACL étendue **120** en **entrée** de la sous-interface IoT (Gi0/0.20) pour que les ESP32 :
- puissent joindre le broker en **MQTT sur TLS (TCP 8883)** ;
- ne puissent **rien** joindre d’autre (ni l’admin, ni le web du serveur).
L’administration doit toujours tout atteindre.`),
      devices: [['router', 'R1', 380, 80], ['switch', 'SW1', 380, 240], ['pc', 'PC-ADMIN', 140, 400, PCIP('192.168.10.10', '255.255.255.0', '192.168.10.1')], ['pc', 'ESP32-B1', 380, 420, PCIP('192.168.20.11', '255.255.255.192', '192.168.20.1')], ['server', 'MQTT', 620, 400, PCIP('192.168.30.4', '255.255.255.240', '192.168.30.1', { services: { mqtts: true, mqtt: true, http: true, https: true } })]],
      links: [['R1', G(0), 'SW1', G(1)], ['PC-ADMIN', NIC, 'SW1', FA(1)], ['ESP32-B1', NIC, 'SW1', FA(2)], ['MQTT', NIC, 'SW1', FA(3)]],
      pre: { SW1: 'en\nconf t\nvlan 10\nname ADMIN\nvlan 20\nname IOT\nvlan 30\nname SERVEURS\n' + SWVLAN([['fa0/1', 10], ['fa0/2', 20], ['fa0/3', 30]]) + '\nint g0/1\nswitchport mode trunk',
        R1: 'en\nconf t\nint g0/0\nno shut\nint g0/0.10\nencapsulation dot1Q 10\nip add 192.168.10.1 255.255.255.0\nint g0/0.20\nencapsulation dot1Q 20\nip add 192.168.20.1 255.255.255.192\nint g0/0.30\nencapsulation dot1Q 30\nip add 192.168.30.1 255.255.255.240' },
      checks: [
        ['L’ESP32 publie sur le broker (TCP 8883)', (h) => h.tcp('ESP32-B1', '192.168.30.4', 8883)],
        ['L’ESP32 ne joint pas le PC admin', (h) => h.noPing('ESP32-B1', '192.168.10.10')],
        ['L’ESP32 n’ouvre pas le web du serveur', (h) => h.noTcp('ESP32-B1', '192.168.30.4', 80)],
        ['L’ESP32 n’utilise pas MQTT en clair (1883)', (h) => h.noTcp('ESP32-B1', '192.168.30.4', 1883)],
        ['L’admin ouvre le web du serveur', (h) => h.tcp('PC-ADMIN', '192.168.30.4', 80)],
      ],
      hints: ['Masque générique de /26 : 0.0.0.63.', 'permit tcp 192.168.20.0 0.0.0.63 host 192.168.30.4 eq 8883 — et rien d’autre.'],
      sol: { R1: 'en\nconf t\naccess-list 120 permit tcp 192.168.20.0 0.0.0.63 host 192.168.30.4 eq 8883\nint g0/0.20\nip access-group 120 in\nend' },
      explain: 'Les objets connectés sont souvent les maillons faibles (mots de passe partagés, mises à jour rares). Les isoler dans un VLAN avec une liste blanche minimale applique le moindre privilège.',
    },
    /* =================== v1.3 : IPv6, Spanning Tree, OSPF, Wi-Fi multi-SSID =================== */
    {
      id: 'ipv6-base', lvl: 1, tags: ['IPv6', 'routage'], title: 'IPv6 : adresser le routeur',
      goal: 'Donner des adresses IPv6 au routeur pour que les deux LAN communiquent.',
      brief: R(`Les PC sont déjà configurés en IPv6 :
- **PC1** 2001:db8:acad:1::10/64, passerelle **fe80::1** ;
- **PC2** 2001:db8:acad:2::10/64, passerelle **fe80::1**.
Configure **R1** :
- Gi0/0 : [[ipv6 address 2001:db8:acad:1::1/64]] et l’adresse lien-local [[fe80::1]] ;
- Gi0/1 : [[ipv6 address 2001:db8:acad:2::1/64]] et [[fe80::1]] (la même lien-local sur deux liens différents est permise) ;
- active les interfaces et le **routage IPv6** ([[ipv6 unicast-routing]]).
Vérifie avec [[show ipv6 interface brief]] puis un [[ping 2001:db8:acad:2::10]] depuis PC1.`),
      devices: [['router', 'R1', 380, 90], ['switch', 'SW1', 200, 250], ['switch', 'SW2', 560, 250], ['pc', 'PC1', 120, 410, PCIP('', '', '', { ip6: '2001:db8:acad:1::10/64', gw6: 'fe80::1' })], ['pc', 'PC2', 640, 410, PCIP('', '', '', { ip6: '2001:db8:acad:2::10/64', gw6: 'fe80::1' })]],
      links: [['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'SW2', G(1)], ['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW2', FA(1)]],
      checks: [
        ['PC1 joint sa passerelle fe80::1', (h) => h.ping6('PC1', 'fe80::1')],
        ['PC1 joint R1 (2001:db8:acad:1::1)', (h) => h.ping6('PC1', '2001:db8:acad:1::1')],
        ['Le routage IPv6 est activé sur R1', (h) => ok(h.cfg('R1').ipv6routing, 'Il manque « ipv6 unicast-routing » en configuration globale')],
        ['PC1 joint PC2 en IPv6', (h) => h.ping6('PC1', '2001:db8:acad:2::10')],
      ],
      hints: ['Une interface de routeur est éteinte par défaut : « no shutdown ».', 'Lien-local : « ipv6 address fe80::1 link-local » dans chaque interface.', 'Sans « ipv6 unicast-routing », R1 répond aux ping mais ne fait pas passer les paquets d’un LAN à l’autre.'],
      sol: { R1: 'en\nconf t\nipv6 unicast-routing\nint g0/0\nipv6 address 2001:db8:acad:1::1/64\nipv6 address fe80::1 link-local\nno shut\nint g0/1\nipv6 address 2001:db8:acad:2::1/64\nipv6 address fe80::1 link-local\nno shut\nend' },
      explain: 'En IPv6, chaque interface a une adresse lien-local (FE80::/10) utilisée pour la découverte des voisins (NDP, qui remplace ARP) ; on la fixe souvent à FE80::1 pour que la passerelle soit facile à retenir. « ipv6 unicast-routing » transforme l’équipement en routeur IPv6.',
    },
    {
      id: 'ipv6-statique', lvl: 2, tags: ['IPv6', 'routage statique'], title: 'IPv6 : routes statiques entre deux routeurs',
      goal: 'Écrire les routes statiques IPv6 pour joindre le LAN distant.',
      brief: R(`R1 et R2 sont déjà adressés en IPv6 et routent ([[ipv6 unicast-routing]]). Liaison R1–R2 : **2001:db8:12::/64** (R1 = ::1, R2 = ::2).
- LAN 1 : 2001:db8:1::/64 (PC1 = ::10)
- LAN 2 : 2001:db8:2::/64 (PC2 = ::10)
Ajoute sur chaque routeur la route statique vers le LAN distant :
[[ipv6 route <préfixe/longueur> <prochain saut>]].`),
      devices: [['pc', 'PC1', 80, 300, PCIP('', '', '', { ip6: '2001:db8:1::10/64', gw6: 'fe80::1' })], ['router', 'R1', 260, 160], ['router', 'R2', 500, 160], ['pc', 'PC2', 680, 300, PCIP('', '', '', { ip6: '2001:db8:2::10/64', gw6: 'fe80::1' })]],
      links: [['PC1', NIC, 'R1', G(0)], ['R1', G(1), 'R2', G(1)], ['R2', G(0), 'PC2', NIC]],
      pre: {
        R1: 'en\nconf t\nipv6 unicast-routing\nint g0/0\nipv6 address 2001:db8:1::1/64\nipv6 address fe80::1 link-local\nno shut\nint g0/1\nipv6 address 2001:db8:12::1/64\nno shut',
        R2: 'en\nconf t\nipv6 unicast-routing\nint g0/0\nipv6 address 2001:db8:2::1/64\nipv6 address fe80::1 link-local\nno shut\nint g0/1\nipv6 address 2001:db8:12::2/64\nno shut',
      },
      checks: [
        ['R1 a une route vers 2001:db8:2::/64', (h) => ok(h.net.routes6(h.dev('R1')).some((r) => r.code === 'S' && r.len === 64 && A.ip6fmt(r.net) === '2001:db8:2::'), 'Pas de route statique installée vers 2001:db8:2::/64 sur R1')],
        ['R2 a une route vers 2001:db8:1::/64', (h) => ok(h.net.routes6(h.dev('R2')).some((r) => r.code === 'S' && r.len === 64 && A.ip6fmt(r.net) === '2001:db8:1::'), 'Pas de route statique installée vers 2001:db8:1::/64 sur R2')],
        ['PC1 joint PC2 en IPv6', (h) => h.ping6('PC1', '2001:db8:2::10')],
      ],
      hints: ['Le prochain saut doit être dans un réseau directement connecté : sur R1, c’est 2001:db8:12::2.', 'ipv6 route 2001:db8:2::/64 2001:db8:12::2'],
      sol: { R1: 'en\nconf t\nipv6 route 2001:db8:2::/64 2001:db8:12::2\nend', R2: 'en\nconf t\nipv6 route 2001:db8:1::/64 2001:db8:12::1\nend' },
      explain: 'Le principe est le même qu’en IPv4 : un routeur ne connaît que ses réseaux connectés. Chaque routeur doit savoir où envoyer les paquets vers le réseau distant, et le retour doit aussi être prévu.',
    },
    {
      id: 'stp-boucle', lvl: 2, tags: ['Spanning Tree', 'switch', 'boucle'], title: 'Boucle de commutation et Spanning Tree',
      goal: 'Faire cesser la tempête de diffusion causée par une boucle.',
      brief: R(`Pour la redondance, les trois switchs sont reliés en triangle. Quelqu’un a **désactivé le Spanning Tree** sur les trois : la moindre diffusion (une requête ARP) tourne en boucle, c’est une **tempête de diffusion** et PC1 ne joint plus PC2.
1. Constate la panne : ping de PC1 vers 192.168.1.20.
2. Réactive le Spanning Tree pour le VLAN 1 sur **chaque** switch : [[spanning-tree vlan 1]].
3. Avec [[show spanning-tree]], trouve le port **bloqué** (rôle Altn, état BLK) et le **pont racine**.`),
      devices: [['switch', 'SW1', 380, 80], ['switch', 'SW2', 220, 260], ['switch', 'SW3', 540, 260], ['pc', 'PC1', 120, 420, PCIP('192.168.1.10', '255.255.255.0')], ['pc', 'PC2', 640, 420, PCIP('192.168.1.20', '255.255.255.0')]],
      links: [['SW1', G(1), 'SW2', G(1)], ['SW1', G(2), 'SW3', G(1)], ['SW2', G(2), 'SW3', G(2)], ['PC1', NIC, 'SW2', FA(1)], ['PC2', NIC, 'SW3', FA(1)]],
      pre: { SW1: 'en\nconf t\nno spanning-tree vlan 1', SW2: 'en\nconf t\nno spanning-tree vlan 1', SW3: 'en\nconf t\nno spanning-tree vlan 1' },
      checks: [
        ['Spanning Tree actif sur les trois switchs', (h) => ok(['SW1', 'SW2', 'SW3'].every((n) => h.net.stpOn(h.dev(n), 1)), 'Un switch a encore « no spanning-tree vlan 1 »')],
        ['Un seul port est bloqué', (h) => { const b = h.blocked(1); return ok(b.length === 1, b.length + ' port(s) bloqué(s)'); }],
        ['PC1 joint PC2', (h) => h.ping('PC1', '192.168.1.20')],
      ],
      hints: ['La commande se tape en configuration globale de chaque switch.', 'Un seul port suffit à casser la boucle : c’est le pont racine (BID le plus petit) qui décide.'],
      sol: { SW1: 'en\nconf t\nspanning-tree vlan 1\nend', SW2: 'en\nconf t\nspanning-tree vlan 1\nend', SW3: 'en\nconf t\nspanning-tree vlan 1\nend' },
      explain: 'Ethernet n’a pas de durée de vie (TTL) : une trame de diffusion dans une boucle tourne indéfiniment et sature le réseau. STP élit un pont racine (plus petit BID = priorité + MAC), puis bloque les ports redondants ; si un lien tombe, un port bloqué repasse en transmission.',
    },
    {
      id: 'stp-racine', lvl: 3, tags: ['Spanning Tree', 'VLAN', 'conception'], title: 'Choisir le pont racine',
      goal: 'Faire du switch de cœur le pont racine des VLAN 1 et 10.',
      brief: R(`Le cœur de réseau **SW-CORE** est relié aux switchs d’accès **SW-A** et **SW-B**, eux-mêmes reliés entre eux (triangle de trunks). Un technicien a donné une priorité basse à **SW-A**, qui est devenu pont racine : le trafic passe par un switch d’accès.
Fais de **SW-CORE** le pont racine des **VLAN 1 et 10** :
[[spanning-tree vlan 1,10 root primary]] (ou une priorité plus basse que celle de SW-A, multiple de 4096).
Le port bloqué doit alors se trouver **entre SW-A et SW-B**.`),
      devices: [['switch', 'SW-CORE', 380, 80], ['switch', 'SW-A', 220, 270], ['switch', 'SW-B', 540, 270], ['pc', 'PC-A', 140, 430, PCIP('192.168.10.11', '255.255.255.0')], ['pc', 'PC-B', 620, 430, PCIP('192.168.10.12', '255.255.255.0')]],
      links: [['SW-CORE', G(1), 'SW-A', G(1)], ['SW-CORE', G(2), 'SW-B', G(1)], ['SW-A', G(2), 'SW-B', G(2)], ['PC-A', NIC, 'SW-A', FA(1)], ['PC-B', NIC, 'SW-B', FA(1)]],
      pre: {
        'SW-CORE': 'en\nconf t\nvlan 10\nname SERVICES\nint range g0/1 - 2\nswitchport mode trunk',
        'SW-A': 'en\nconf t\nvlan 10\nname SERVICES\nint range g0/1 - 2\nswitchport mode trunk\nint fa0/1\nswitchport mode access\nswitchport access vlan 10\nexit\nspanning-tree vlan 1,10 priority 28672',
        'SW-B': 'en\nconf t\nvlan 10\nname SERVICES\nint range g0/1 - 2\nswitchport mode trunk\nint fa0/1\nswitchport mode access\nswitchport access vlan 10',
      },
      checks: [
        ['SW-CORE est pont racine du VLAN 1', (h) => ok(h.stpRoot(1) === 'SW-CORE', 'Pont racine actuel du VLAN 1 : ' + h.stpRoot(1))],
        ['SW-CORE est pont racine du VLAN 10', (h) => ok(h.stpRoot(10) === 'SW-CORE', 'Pont racine actuel du VLAN 10 : ' + h.stpRoot(10))],
        ['Le port bloqué est sur le lien SW-A ↔ SW-B', (h) => { const b = h.blocked(10); return ok(b.length === 1 && /^SW-(A|B) Gi0\/2$/.test(b[0]), 'Port(s) bloqué(s) : ' + (b.join(', ') || 'aucun')); }],
        ['PC-A joint PC-B (VLAN 10)', (h) => h.ping('PC-A', '192.168.10.12')],
      ],
      hints: ['Le pont racine est celui qui a le plus petit BID : priorité d’abord, adresse MAC ensuite.', 'SW-A est à 28672 : SW-CORE doit descendre à 24576 ou moins.', '« spanning-tree vlan 1,10 root primary » choisit automatiquement une priorité plus basse que la racine actuelle.'],
      sol: { 'SW-CORE': 'en\nconf t\nspanning-tree vlan 1,10 root primary\nend' },
      explain: 'Le pont racine doit être un switch central et puissant (cœur ou distribution), sinon le trafic peut traverser un switch d’accès. On le fixe toujours à la main : sans réglage, c’est le switch à la plus petite adresse MAC, souvent le plus ancien, qui gagne.',
    },
    {
      id: 'ospf-base', lvl: 2, tags: ['OSPF', 'routage dynamique'], title: 'OSPF zone 0 entre trois routeurs',
      goal: 'Remplacer les routes statiques par OSPF.',
      brief: R(`Trois routeurs en triangle, déjà adressés (liaisons en /30 dans 10.0.0.0/24, LAN 192.168.1.0/24 sur R1, 192.168.2.0/24 sur R2, 192.168.3.0/24 sur R3). Aucun routage n’est configuré.
Active **OSPF processus 1, zone 0** sur les trois routeurs, en annonçant **tous** leurs réseaux :
~~~cisco
router ospf 1
 network 192.168.1.0 0.0.0.255 area 0
 network 10.0.0.0 0.0.0.255 area 0
~~~
Attention au **masque générique** (wildcard) : c’est l’inverse du masque. Vérifie avec [[show ip ospf neighbor]] et [[show ip route ospf]].`),
      devices: [['router', 'R1', 200, 120], ['router', 'R2', 560, 120], ['router', 'R3', 380, 330], ['pc', 'PC1', 60, 40, PCIP('192.168.1.10', '255.255.255.0', '192.168.1.1')], ['pc', 'PC2', 700, 40, PCIP('192.168.2.10', '255.255.255.0', '192.168.2.1')], ['pc', 'PC3', 380, 480, PCIP('192.168.3.10', '255.255.255.0', '192.168.3.1')]],
      links: [['R1', G(1), 'R2', G(1)], ['R2', G(2), 'R3', G(2)], ['R3', G(1), 'R1', G(2)], ['PC1', NIC, 'R1', G(0)], ['PC2', NIC, 'R2', G(0)], ['PC3', NIC, 'R3', G(0)]],
      pre: {
        R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.1 255.255.255.252\nno shut\nint g0/2\nip add 10.0.0.9 255.255.255.252\nno shut',
        R2: 'en\nconf t\nint g0/0\nip add 192.168.2.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.2 255.255.255.252\nno shut\nint g0/2\nip add 10.0.0.5 255.255.255.252\nno shut',
        R3: 'en\nconf t\nint g0/0\nip add 192.168.3.1 255.255.255.0\nno shut\nint g0/2\nip add 10.0.0.6 255.255.255.252\nno shut\nint g0/1\nip add 10.0.0.10 255.255.255.252\nno shut',
      },
      checks: [
        ['R1 et R2 voisins OSPF', (h) => h.ospfFull('R1', 'R2')],
        ['R2 et R3 voisins OSPF', (h) => h.ospfFull('R2', 'R3')],
        ['R1 apprend 192.168.3.0/24 par OSPF', (h) => h.hasRoute('R1', '192.168.3.0/24', 'O')],
        ['PC1 joint PC2 et PC3', (h) => { const a = h.ping('PC1', '192.168.2.10'), b = h.ping('PC1', '192.168.3.10'); return ok(a.ok && b.ok, a.ok ? b.why : a.why); }],
      ],
      hints: ['Le masque générique de /24 est 0.0.0.255, celui de /30 est 0.0.0.3.', 'Une commande « network 10.0.0.0 0.0.0.255 area 0 » couvre toutes les liaisons 10.0.0.x.', 'Les deux extrémités d’une liaison doivent être dans la même aire (0).'],
      sol: {
        R1: 'en\nconf t\nrouter ospf 1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.255 area 0\nend',
        R2: 'en\nconf t\nrouter ospf 1\nnetwork 192.168.2.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.255 area 0\nend',
        R3: 'en\nconf t\nrouter ospf 1\nnetwork 192.168.3.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.255 area 0\nend',
      },
      explain: 'OSPF est un protocole à état de liens : chaque routeur découvre ses voisins (Hello), échange la carte du réseau puis calcule les plus courts chemins (algorithme de Dijkstra, coût = bande passante de référence / débit). Si un lien tombe, les routes sont recalculées sans intervention.',
    },
    {
      id: 'ospf-depannage', lvl: 3, tags: ['OSPF', 'dépannage'], title: 'Dépannage OSPF : trois voisinages cassés',
      goal: 'Trouver et corriger les trois erreurs qui empêchent OSPF de fonctionner.',
      brief: R(`Même triangle que le lab précédent, OSPF déjà configuré… mais trois erreurs ont été glissées :
- un voisinage ne monte pas entre **R1 et R2** ;
- un voisinage ne monte pas entre **R2 et R3** ;
- le **LAN de R3** (192.168.3.0/24) n’est connu de personne.
Outils : [[show ip ospf neighbor]] (le labo indique la cause), [[show ip ospf interface]], [[show ip protocols]], [[show running-config]].`),
      devices: [['router', 'R1', 200, 120], ['router', 'R2', 560, 120], ['router', 'R3', 380, 330], ['pc', 'PC1', 60, 40, PCIP('192.168.1.10', '255.255.255.0', '192.168.1.1')], ['pc', 'PC3', 380, 480, PCIP('192.168.3.10', '255.255.255.0', '192.168.3.1')]],
      links: [['R1', G(1), 'R2', G(1)], ['R2', G(2), 'R3', G(2)], ['R3', G(1), 'R1', G(2)], ['PC1', NIC, 'R1', G(0)], ['PC3', NIC, 'R3', G(0)]],
      pre: {
        R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.1 255.255.255.252\nip ospf hello-interval 5\nno shut\nint g0/2\nip add 10.0.0.9 255.255.255.252\nno shut\nrouter ospf 1\nnetwork 192.168.1.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.255 area 0',
        R2: 'en\nconf t\nint g0/0\nip add 192.168.2.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.2 255.255.255.252\nno shut\nint g0/2\nip add 10.0.0.5 255.255.255.252\nno shut\nrouter ospf 1\nnetwork 192.168.2.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.255 area 0\npassive-interface g0/2',
        R3: 'en\nconf t\nint g0/0\nip add 192.168.3.1 255.255.255.0\nno shut\nint g0/2\nip add 10.0.0.6 255.255.255.252\nno shut\nint g0/1\nip add 10.0.0.10 255.255.255.252\nno shut\nrouter ospf 1\nnetwork 192.168.3.0 0.0.0.0 area 0\nnetwork 10.0.0.0 0.0.0.255 area 0',
      },
      checks: [
        ['R1 et R2 voisins OSPF', (h) => h.ospfFull('R1', 'R2')],
        ['R2 et R3 voisins OSPF', (h) => h.ospfFull('R2', 'R3')],
        ['R1 apprend 192.168.3.0/24 par OSPF', (h) => h.hasRoute('R1', '192.168.3.0/24', 'O')],
        ['PC1 joint PC3', (h) => h.ping('PC1', '192.168.3.10')],
      ],
      hints: ['R1–R2 : les timers Hello/Dead doivent être identiques des deux côtés.', 'R2–R3 : une interface passive n’envoie plus de Hello.', 'R3 : « network 192.168.3.0 0.0.0.0 » ne correspond qu’à l’adresse 192.168.3.0, pas à l’interface 192.168.3.1.'],
      sol: {
        R1: 'en\nconf t\nint g0/1\nno ip ospf hello-interval\nend',
        R2: 'en\nconf t\nrouter ospf 1\nno passive-interface g0/2\nend',
        R3: 'en\nconf t\nrouter ospf 1\nno network 192.168.3.0 0.0.0.0 area 0\nnetwork 192.168.3.0 0.0.0.255 area 0\nend',
      },
      explain: 'Deux routeurs OSPF ne deviennent voisins que si : même sous-réseau et même masque, même aire, mêmes timers Hello/Dead, interfaces non passives, router-id différents. « passive-interface » se met sur les interfaces des LAN (vers les PC), jamais entre deux routeurs.',
    },
    {
      id: 'ospf-defaut', lvl: 3, tags: ['OSPF', 'NAT', 'Internet'], title: 'OSPF : diffuser la route par défaut vers Internet',
      goal: 'Que tout le réseau OSPF sorte vers Internet par le routeur de bordure.',
      brief: R(`**R-EDGE** est relié à Internet : il a une route par défaut ([[ip route 0.0.0.0 0.0.0.0 203.0.113.1]]) et fait le PAT. **R-IN** dessert le LAN 192.168.50.0/24. OSPF tourne déjà entre les deux, mais R-IN n’a **pas de route par défaut** : le PC n’atteint pas 8.8.8.8.
Sur **R-EDGE**, fais annoncer la route par défaut dans OSPF : [[default-information originate]].
Vérifie sur R-IN avec [[show ip route]] : une route **O*E2 0.0.0.0/0** doit apparaître.`),
      devices: [['pc', 'PC1', 60, 300, PCIP('192.168.50.10', '255.255.255.0', '192.168.50.1', { dns: '8.8.8.8' })], ['router', 'R-IN', 240, 160], ['router', 'R-EDGE', 470, 160], ['cloud', 'Internet', 680, 160]],
      links: [['PC1', NIC, 'R-IN', G(0)], ['R-IN', G(1), 'R-EDGE', G(1)], ['R-EDGE', G(0), 'Internet', 'Ethernet0']],
      setup: (net) => { net.dev('Internet').cfg.ifaces.Ethernet0 = { ip: '203.0.113.1', mask: '255.255.255.252', shutdown: false }; },
      pre: {
        'R-IN': 'en\nconf t\nint g0/0\nip add 192.168.50.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.1 255.255.255.252\nno shut\nrouter ospf 1\nnetwork 192.168.50.0 0.0.0.255 area 0\nnetwork 10.0.0.0 0.0.0.3 area 0\npassive-interface g0/0',
        'R-EDGE': 'en\nconf t\nint g0/1\nip add 10.0.0.2 255.255.255.252\nip nat inside\nno shut\nint g0/0\nip add 203.0.113.2 255.255.255.252\nip nat outside\nno shut\nexit\naccess-list 1 permit 192.168.0.0 0.0.255.255\nip nat inside source list 1 interface g0/0 overload\nip route 0.0.0.0 0.0.0.0 203.0.113.1\nrouter ospf 1\nnetwork 10.0.0.0 0.0.0.3 area 0',
      },
      checks: [
        ['R-IN reçoit une route par défaut OSPF (O*E2)', (h) => ok(h.net.routes(h.dev('R-IN')).some((r) => r.code === 'O*E2' && r.len === 0), 'R-IN n’a pas de route 0.0.0.0/0 apprise par OSPF')],
        ['R-EDGE connaît le LAN 192.168.50.0/24 par OSPF', (h) => h.hasRoute('R-EDGE', '192.168.50.0/24', 'O')],
        ['PC1 joint 8.8.8.8', (h) => h.ping('PC1', '8.8.8.8')],
      ],
      hints: ['La commande se tape dans « router ospf 1 » de R-EDGE.', '« default-information originate » ne fonctionne que si le routeur possède lui-même une route par défaut (ou avec le mot-clé « always »).'],
      sol: { 'R-EDGE': 'en\nconf t\nrouter ospf 1\ndefault-information originate\nend' },
      explain: 'Plutôt que d’écrire une route par défaut sur chaque routeur interne, le routeur de bordure l’injecte dans OSPF (route externe de type 2, « O*E2 »). Si le lien Internet tombe, la route statique disparaît et l’annonce est retirée.',
    },
    {
      id: 'wifi-ssid-vlan', lvl: 2, tags: ['Wi-Fi', 'VLAN', '802.1Q'], title: 'Wi-Fi : un SSID par VLAN',
      goal: 'Séparer le Wi-Fi du personnel et celui des invités sur deux VLAN.',
      brief: R(`Le point d’accès **AP1** ne diffuse qu’un SSID par défaut. On veut :
| SSID | Sécurité | VLAN | Réseau |
|---|---|---|---|
| **STAFF** | WPA2, clé **Ciel2026!** | 10 | 192.168.10.0/24 |
| **INVITES** | ouvert | 20 | 192.168.20.0/24 |
1. Sur AP1 (onglet **Wi-Fi**) : crée les deux SSID et associe chacun à son VLAN. L’AP étiquette alors les trames (802.1Q) sur son port filaire.
2. Sur **SW1** : le port Gi0/1 relié à l’AP doit passer en **trunk** ([[switchport mode trunk]]).
Le routeur R1 (router-on-a-stick) et les VLAN de SW1 sont déjà prêts ; les portables sont déjà configurés.`),
      devices: [['router', 'R1', 560, 80], ['switch', 'SW1', 380, 220], ['ap', 'AP1', 200, 220], ['server', 'SRV', 560, 360, PCIP('192.168.10.5', '255.255.255.0', '192.168.10.1', { services: { http: true } })], ['laptop', 'PC-STAFF', 60, 100, PCIP('192.168.10.20', '255.255.255.0', '192.168.10.1', { wifi: { ssid: 'STAFF', key: 'Ciel2026!' } })], ['laptop', 'TEL-INVITE', 60, 360, PCIP('192.168.20.20', '255.255.255.0', '192.168.20.1', { wifi: { ssid: 'INVITES', key: '' } })]],
      links: [['AP1', 'GigabitEthernet0', 'SW1', G(1)], ['R1', G(0), 'SW1', G(2)], ['SRV', NIC, 'SW1', FA(1)], ['PC-STAFF', 'Wireless0', 'AP1', 'Radio'], ['TEL-INVITE', 'Wireless0', 'AP1', 'Radio']],
      pre: {
        SW1: 'en\nconf t\nvlan 10\nname STAFF\nvlan 20\nname INVITES\nint g0/2\nswitchport mode trunk\nint fa0/1\nswitchport mode access\nswitchport access vlan 10',
        R1: 'en\nconf t\nint g0/0\nno shut\nint g0/0.10\nencapsulation dot1Q 10\nip add 192.168.10.1 255.255.255.0\nint g0/0.20\nencapsulation dot1Q 20\nip add 192.168.20.1 255.255.255.0',
      },
      checks: [
        ['AP1 diffuse STAFF (VLAN 10) et INVITES (VLAN 20)', (h) => { const s = h.net.apSsids(h.dev('AP1')); const st = s.find((x) => x.ssid === 'STAFF'), gu = s.find((x) => x.ssid === 'INVITES'); return ok(st && +st.vlan === 10 && gu && +gu.vlan === 20, 'Les SSID ou leurs VLAN ne correspondent pas au tableau'); }],
        ['STAFF est protégé par la clé WPA2', (h) => { const st = h.net.apSsids(h.dev('AP1')).find((x) => x.ssid === 'STAFF'); return ok(st && st.key === 'Ciel2026!', 'La clé du SSID STAFF doit être Ciel2026!'); }],
        ['Le portable du personnel joint le serveur (VLAN 10)', (h) => h.ping('PC-STAFF', '192.168.10.5')],
        ['Le téléphone invité joint sa passerelle (VLAN 20)', (h) => h.ping('TEL-INVITE', '192.168.20.1')],
      ],
      hints: ['Onglet Wi-Fi de l’AP : « Ajouter un SSID », puis le numéro de VLAN de chacun.', 'Dès qu’un SSID a un VLAN, l’AP envoie des trames étiquetées : le port du switch en face doit être en trunk.'],
      sol: {
        AP1: (net, d) => { d.cfg.ssids = [{ ssid: 'STAFF', key: 'Ciel2026!', vlan: 10 }, { ssid: 'INVITES', key: '', vlan: 20 }]; },
        SW1: 'en\nconf t\nint g0/1\nswitchport mode trunk\nend',
      },
      solution: R(`**AP1** (onglet Wi-Fi) : SSID **STAFF**, clé Ciel2026!, VLAN **10** · SSID **INVITES**, sans clé, VLAN **20**.
**SW1**
~~~sh
en
conf t
int g0/1
switchport mode trunk
end
~~~`),
      explain: 'Un point d’accès d’entreprise diffuse plusieurs SSID et place chacun dans un VLAN : les invités se retrouvent isolés dans leur propre réseau (filtré ensuite par une ACL ou un pare-feu). Le lien AP–switch transporte les deux VLAN, c’est donc un trunk 802.1Q.',
    },
    {
      id: 'linux-serveur', lvl: 3, tags: ['Linux', 'DHCP', 'DNS', 'Web'], title: 'Serveur Linux : DHCP, DNS et web pour le LAN',
      goal: 'Configurer un vrai Debian du schéma : isc-dhcp-server, bind9, Apache.',
      brief: R(`**SRV-LINUX** (192.168.1.20) est un serveur **Debian** : ouvre-le et utilise l’onglet **Terminal Linux** (nano, sudo, systemctl…). isc-dhcp-server, bind9 et Apache sont installés mais pas configurés.
1. **DHCP** : plage **192.168.1.100 → 192.168.1.199**, passerelle **192.168.1.1**, DNS **192.168.1.20**, domaine **ciel.lan**, interface **eth0**.
2. **DNS** : zone **ciel.lan** avec **srv** (A 192.168.1.20) et **www** (alias de srv).
3. **Web** : la page d’accueil d’Apache est déjà prête.
Puis, sur **PC1** et **PC2** (en DHCP) : « ipconfig /renew », « nslookup www.ciel.lan », « curl http://www.ciel.lan ».`),
      devices: [['pc', 'PC1', 120, 330, { dhcp: true }], ['pc', 'PC2', 120, 110, { dhcp: true }], ['switch', 'SW1', 340, 220], ['server', 'SRV-LINUX', 570, 220, PCIP('192.168.1.20', '255.255.255.0', '192.168.1.1')]],
      links: [['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)], ['SRV-LINUX', NIC, 'SW1', FA(3)]],
      setup(net) {
        const d = net.dev('SRV-LINUX'); const B = LX(); B.create(d); const t = B.sys(net, d);
        const prev = t.user; t.user = 'root'; t.c_apt(['install', '-y', 'isc-dhcp-server', 'bind9']);
        t.put('/var/www/html/index.html', '<h1>Intranet ciel.lan</h1>\n'); t.svc.apache2.enabled = true; t.unitStart('apache2'); t.user = prev; t.history = [];
        B.persist(d, t);
      },
      checks: [
        ['PC1 reçoit une adresse du serveur Linux (plage .100 à .199)', (h) => { const r = h.dhcpIn('PC1', '192.168.1.0/24'); if (!r.ok) return r; const ip = h.cfg('PC1').lease.ip; return ok(+ip.split('.')[3] >= 100 && +ip.split('.')[3] <= 199, 'PC1 a reçu ' + ip); }],
        ['Le bail donne la passerelle .1 et le DNS .20', (h) => { h.dhcpIn('PC1', '192.168.1.0/24'); const l = h.cfg('PC1').lease || {}; return ok(l.gw === '192.168.1.1' && l.dns === '192.168.1.20', 'passerelle « ' + (l.gw || '') + ' », DNS « ' + (l.dns || '') + ' »'); }],
        ['PC1 résout www.ciel.lan en 192.168.1.20', (h) => { h.dhcpIn('PC1', '192.168.1.0/24'); const r = h.net.resolve('PC1', 'www.ciel.lan'); return ok(r.ip != null && A.n2ip(r.ip) === '192.168.1.20', r.reason || 'mauvaise adresse'); }],
        ['PC1 affiche la page de http://www.ciel.lan', (h) => { h.dhcpIn('PC1', '192.168.1.0/24'); const r = h.net.session('PC1', 'www.ciel.lan', 80, { http: { method: 'GET', path: '/', host: 'www.ciel.lan' } }); const b = r.resp && r.resp.http && r.resp.http.body || ''; return ok(r.ok && /Intranet ciel\.lan/.test(b), r.reason || 'réponse : ' + b.slice(0, 60)); }],
        ['PC2 obtient aussi une adresse et la page', (h) => { const r = h.dhcpIn('PC2', '192.168.1.0/24'); if (!r.ok) return r; const s = h.net.session('PC2', 'www.ciel.lan', 80, { http: { method: 'GET', path: '/', host: 'www.ciel.lan' } }); return ok(s.ok && s.resp && s.resp.http && s.resp.http.status === 200, s.reason || 'pas de page'); }],
      ],
      hints: ['Onglet Terminal Linux du serveur : sudo nano /etc/dhcp/dhcpd.conf (bloc subnet … { range … ; option routers … ; }).', 'INTERFACESv4="eth0" dans /etc/default/isc-dhcp-server puis sudo systemctl restart isc-dhcp-server (systemctl status pour voir les erreurs).', 'Zone : déclaration dans /etc/bind/named.conf.local + fichier /etc/bind/db.ciel.lan (SOA, NS, A, CNAME), puis sudo systemctl reload named.', 'Sur les PC : ipconfig /renew après chaque correction du serveur.'],
      sol: { 'SRV-LINUX': (net, d) => linuxRun(net, d, LINUX_SOL) },
      solution: R(`Dans le **Terminal Linux** de SRV-LINUX :
~~~sh
sudo nano /etc/dhcp/dhcpd.conf
~~~
~~~
option domain-name "ciel.lan";
option domain-name-servers 192.168.1.20;
default-lease-time 3600;
authoritative;

subnet 192.168.1.0 netmask 255.255.255.0 {
  range 192.168.1.100 192.168.1.199;
  option routers 192.168.1.1;
}
~~~
Dans **/etc/default/isc-dhcp-server** : \`INTERFACESv4="eth0"\`. À la fin de **/etc/bind/named.conf.local** :
~~~
zone "ciel.lan" {
	type master;
	file "/etc/bind/db.ciel.lan";
};
~~~
Fichier **/etc/bind/db.ciel.lan** :
~~~
$TTL 3600
@	IN	SOA	ns1.ciel.lan. admin.ciel.lan. ( 2026120801 3600 600 86400 3600 )
@	IN	NS	ns1.ciel.lan.
ns1	IN	A	192.168.1.20
srv	IN	A	192.168.1.20
www	IN	CNAME	srv
~~~
~~~sh
sudo systemctl restart isc-dhcp-server
sudo systemctl reload named
~~~
Puis sur les PC : ipconfig /renew, nslookup www.ciel.lan, curl http://www.ciel.lan.`),
      explain: 'Les PC du schéma dialoguent avec les vrais services du Debian : le bail vient de dhcpd.conf, la résolution de la zone bind9, la page d’Apache. Un pare-feu ufw/nftables sur le serveur bloquerait aussi ces échanges.',
    },
  ];
  function R(s) { return s; }

  return { LABS, build, check, solve, solText, H, runScripts };
});
