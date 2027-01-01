/* =====================================================================
   Console « façon Cisco IOS » pour les switchs, routeurs et pare-feu du labo.
   Sous-ensemble pédagogique des commandes IOS : chaque commande acceptée
   modifie la configuration réelle lue par le moteur (engine.js).
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./addr.js'), require('./engine.js'));
  else root.NetCLI = f(root.NetAddr, root.NetEngine);
})(this, function (A, E) {
  'use strict';
  const { ifName, shortIf } = E;
  const SUFFIX = { user: '>', priv: '#', config: '(config)#', if: '(config-if)#', subif: '(config-subif)#', range: '(config-if-range)#',
    vlan: '(config-vlan)#', line: '(config-line)#', std: '(config-std-nacl)#', ext: '(config-ext-nacl)#', dhcp: '(dhcp-config)#', ospf: '(config-router)#' };
  const HELP = {
    enable: 'Activer les commandes privilégiées', disable: 'Quitter le mode privilégié', exit: 'Quitter le mode courant', end: 'Revenir au mode privilégié',
    configure: 'Entrer en mode configuration', terminal: 'Configurer depuis le terminal', show: 'Afficher des informations', ping: 'Envoyer des echo ICMP',
    traceroute: 'Tracer la route vers une destination', copy: 'Copier un fichier de configuration', write: 'Enregistrer la configuration', reload: 'Redémarrer l’équipement',
    erase: 'Effacer un fichier', clear: 'Remettre à zéro une table', hostname: 'Nom de l’équipement', interface: 'Sélectionner une interface', vlan: 'Configurer un VLAN',
    name: 'Nom du VLAN', no: 'Annuler une commande', ip: 'Commandes IP', switchport: 'Configuration des ports de switch', shutdown: 'Désactiver l’interface',
    description: 'Description de l’interface', 'access-list': 'Liste de contrôle d’accès numérotée', username: 'Créer un compte local', line: 'Configurer une ligne (console / vty)',
    password: 'Mot de passe de la ligne', login: 'Activer l’authentification', transport: 'Protocoles autorisés', 'running-config': 'Configuration en cours (RAM)',
    'startup-config': 'Configuration de démarrage (NVRAM)', encapsulation: 'Encapsulation 802.1Q', do: 'Lancer une commande EXEC', service: 'Services', crypto: 'Chiffrement',
    banner: 'Message d’accueil', permit: 'Autoriser', deny: 'Refuser', remark: 'Commentaire', network: 'Réseau du pool', 'default-router': 'Passerelle donnée aux clients',
    'dns-server': 'Serveur DNS donné aux clients', mode: 'Mode du port', access: 'Port d’accès (un VLAN)', trunk: 'Port trunk 802.1Q (plusieurs VLAN)', allowed: 'VLAN autorisés',
    native: 'VLAN natif', address: 'Adresse IP', route: 'Route statique', nat: 'Traduction d’adresses', 'access-group': 'Appliquer une ACL', 'helper-address': 'Relais DHCP',
    dhcp: 'Serveur DHCP', 'default-gateway': 'Passerelle du switch', 'domain-name': 'Nom de domaine', 'access-class': 'Filtrer les accès vty', secret: 'Mot de passe chiffré (MD5)',
    'spanning-tree': 'Protocole Spanning Tree', ipv6: 'Commandes IPv6', 'unicast-routing': 'Activer le routage IPv6', ospf: 'Protocole OSPF', router: 'Protocole de routage', area: 'Aire OSPF',
    'passive-interface': 'Ne pas envoyer de Hello OSPF', 'router-id': 'Identifiant du routeur OSPF', 'default-information': 'Annoncer la route par défaut', priority: 'Priorité du pont', root: 'Devenir pont racine', 'link-local': 'Adresse lien-local (FE80::)',
  };

  /* ---------- types de paramètres ---------- */
  const isIp = (t) => A.ip2n(t) !== null;
  const PARAM = {
    IP: { ok: isIp, help: 'A.B.C.D' }, MASK: { ok: isIp, help: 'A.B.C.D  Masque' }, WILD: { ok: isIp, help: 'A.B.C.D  Masque générique (wildcard)' },
    WORD: { ok: (t) => /^\S+$/.test(t), help: 'WORD' }, LINE: { ok: () => true, help: 'LINE', rest: true },
    IF: { ok: (t) => !!ifName(t), help: 'Interface (ex : g0/1, fa0/5, g0/0.10)' },
    VLIST: { ok: (t) => /^\d+(-\d+)?(,\d+(-\d+)?)*$/.test(t), help: 'Liste de VLAN (ex : 10,20,30-35)' },
    NUM: { ok: (t) => /^\d+$/.test(t), help: '<0-4294967295>' },
    VID: { ok: (t) => /^\d+$/.test(t) && +t >= 1 && +t <= 4094, help: '<1-4094>  Numéro de VLAN' },
    IPN: { ok: (t) => isIp(t) || !!ifName(t), help: 'A.B.C.D  Prochain saut, ou interface de sortie' },
    IP6: { ok: (t) => !!A.ip6parse(t), help: 'X:X:X:X::X  Adresse IPv6' },
    IP6NET: { ok: (t) => !!A.ip6cidr(t), help: 'X:X:X:X::X/<0-128>  Préfixe IPv6' },
    IP6N: { ok: (t) => !!A.ip6parse(t) || !!ifName(t), help: 'X:X:X:X::X  Prochain saut IPv6, ou interface de sortie' },
  };

  /* ---------- table des commandes : [modes, motif, fonction, types d'équipement] ---------- */
  // modes : U user, P priv, C config, I interface, S sous-interface, R range, V vlan, L line, N acl nommée, D dhcp
  const CMDS = [];
  const add = (modes, pat, fn, dev) => CMDS.push({ modes, pat: pat.split(' '), fn, dev });
  const SW = ['switch'], RT = ['router', 'firewall'];

  /* ----- EXEC ----- */
  add('U', 'enable', (c) => { const sec = c.d.cfg.sec; if (sec.enableSecret || sec.enablePassword) { c.awaiting = { kind: 'enable', tries: 0 }; return 'Password: '; } c.mode = 'priv'; });
  add('P', 'disable', (c) => { c.mode = 'user'; });
  add('UP', 'exit', (c) => { c.mode = 'user'; return '\n' + c.d.cfg.hostname + ' con0 is now available\n\nPress RETURN to get started.'; });
  add('UP', 'logout', (c) => { c.mode = 'user'; return ''; });
  add('P', 'configure terminal', (c) => { c.mode = 'config'; return 'Enter configuration commands, one per line.  End with CNTL/Z.'; });
  add('P', 'configure', () => 'Configuring from terminal, memory, or network [terminal]? \n% Tapez plutôt « configure terminal » (conf t).');
  add('UP', 'show version', (c) => showVersion(c));
  add('P', 'show running-config', (c) => 'Building configuration...\n\n' + runningConfig(c.net, c.d));
  add('P', 'show startup-config', (c) => c.d.cfg.startup ? runningConfig(c.net, Object.assign({}, c.d, { cfg: c.d.cfg.startup }), true) : 'startup-config is not present');
  add('UP', 'show ip interface brief', (c) => showIpIntBrief(c.net, c.d));
  add('UP', 'show interfaces', (c) => showInterfaces(c.net, c.d, null));
  add('UP', 'show interfaces <IF>', (c, a) => showInterfaces(c.net, c.d, a[0]));
  add('UP', 'show interfaces status', (c) => showIntStatus(c.net, c.d), SW);
  add('UP', 'show interfaces trunk', (c) => showTrunk(c.net, c.d), SW);
  add('UP', 'show vlan brief', (c) => showVlan(c.net, c.d), SW);
  add('UP', 'show vlan', (c) => showVlan(c.net, c.d), SW);
  add('UP', 'show mac address-table', (c) => showMac(c.net, c.d), SW);
  add('UP', 'show ip route', (c) => showRoute(c.net, c.d), RT);
  add('UP', 'show arp', (c) => showArp(c.net, c.d));
  add('UP', 'show ip arp', (c) => showArp(c.net, c.d));
  add('UP', 'show access-lists', (c) => showAcl(c.d), RT);
  add('UP', 'show ip access-lists', (c) => showAcl(c.d), RT);
  add('UP', 'show ip nat translations', (c) => showNat(c.net, c.d), RT);
  add('UP', 'show ip dhcp binding', (c) => showBinding(c.net, c.d), RT);
  add('UP', 'show ip dhcp pool', (c) => showPool(c.d), RT);
  add('UP', 'show cdp neighbors', (c) => showCdp(c.net, c.d));
  add('UP', 'show history', (c) => c.history.slice(-20).map((h) => '  ' + h).join('\n'));
  add('UP', 'show users', () => '    Line       User       Host(s)              Idle       Location\n*  0 con 0                idle                 00:00:00');
  add('UP', 'ping <WORD>', (c, a) => doPing(c, a[0]));
  add('UP', 'traceroute <WORD>', (c, a) => doTrace(c, a[0]));
  add('P', 'copy running-config startup-config', (c) => { saveStartup(c.d); return 'Destination filename [startup-config]? \nBuilding configuration...\n[OK]'; });
  add('P', 'write memory', (c) => { saveStartup(c.d); return 'Building configuration...\n[OK]'; });
  add('P', 'write', (c) => { saveStartup(c.d); return 'Building configuration...\n[OK]'; });
  add('P', 'erase startup-config', (c) => { c.d.cfg.startup = null; return 'Erasing the nvram filesystem will remove all configuration files! Continue? [confirm]\n[OK]\nErase of nvram: complete'; });
  add('P', 'reload', (c) => doReload(c));
  add('P', 'clear mac address-table dynamic', (c) => { c.net.clearDynamic(c.d.id); return ''; }, SW);
  add('P', 'clear mac address-table', (c) => { c.net.clearDynamic(c.d.id); return ''; }, SW);
  add('P', 'clear ip nat translation *', (c) => { c.net.rt[c.d.id].nat = []; return ''; }, RT);
  add('P', 'clear arp-cache', (c) => { c.net.rt[c.d.id].arp = {}; return ''; });

  /* ----- CONFIG global ----- */
  add('C', 'hostname <WORD>', (c, a) => { c.d.cfg.hostname = a[0]; c.d.name = a[0]; });
  add('C', 'enable secret <LINE>', (c, a) => { c.d.cfg.sec.enableSecret = a[0].replace(/^[05] /, ''); });
  add('C', 'enable password <LINE>', (c, a) => { c.d.cfg.sec.enablePassword = a[0].replace(/^[07] /, ''); });
  add('C', 'no enable secret', (c) => { c.d.cfg.sec.enableSecret = null; });
  add('C', 'no enable password', (c) => { c.d.cfg.sec.enablePassword = null; });
  add('C', 'interface <IF>', (c, a) => enterIf(c, a[0]));
  add('C', 'interface range <LINE>', (c, a) => enterRange(c, a[0]), SW);
  add('C', 'no interface <IF>', (c, a) => { const n = ifName(a[0]); if (!/\./.test(n)) return '% Impossible de supprimer une interface physique'; delete c.d.cfg.ifaces[n]; });
  add('C', 'vlan <VLIST>', (c, a) => { const vs = vlist(a[0]); if (!vs) return '% Invalid input'; for (const v of vs) { if (v < 1 || v > 4094) return '% Bad VLAN list'; if (!c.d.cfg.vlans[v]) c.d.cfg.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); } c.ctx.vlans = vs; c.mode = 'vlan'; }, SW);
  add('C', 'no vlan <VLIST>', (c, a) => { for (const v of vlist(a[0]) || []) { if (v === 1) return '%Default VLAN 1 may not be deleted.'; delete c.d.cfg.vlans[v]; } }, SW);
  add('C', 'ip default-gateway <IP>', (c, a) => { c.d.cfg.defaultGw = a[0]; }, SW);
  add('C', 'no ip default-gateway', (c) => { c.d.cfg.defaultGw = ''; }, SW);
  add('C', 'ip routing', () => '', ['router', 'firewall', 'switch']);
  add('C', 'ip route <IP> <MASK> <IPN>', (c, a) => addRoute(c, a));
  add('C', 'ip route <IP> <MASK> <IPN> <NUM>', (c, a) => addRoute(c, a));
  add('C', 'no ip route <IP> <MASK> <IPN>', (c, a) => { const r = c.d.cfg.routes; const i = r.findIndex((x) => x.net === a[0] && x.mask === a[1] && (x.via === a[2] || x.iface === ifName(a[2]))); if (i < 0) return '%No matching route to delete'; r.splice(i, 1); }, RT);
  add('C', 'no ip route <IP> <MASK>', (c, a) => { c.d.cfg.routes = c.d.cfg.routes.filter((x) => !(x.net === a[0] && x.mask === a[1])); }, RT);
  add('C', 'ip domain-name <WORD>', (c, a) => { c.d.cfg.sec.domain = a[0]; });
  add('C', 'ip domain name <WORD>', (c, a) => { c.d.cfg.sec.domain = a[0]; });
  add('C', 'crypto key generate rsa', (c) => cryptoKey(c, 1024));
  add('C', 'crypto key generate rsa general-keys modulus <NUM>', (c, a) => cryptoKey(c, +a[0]));
  add('C', 'crypto key generate rsa modulus <NUM>', (c, a) => cryptoKey(c, +a[0]));
  add('C', 'ip ssh version <NUM>', (c, a) => { if (!c.d.cfg.sec.rsa) return 'Please create RSA keys to enable SSH (and of atleast 768 bits for SSH v2).'; c.d.cfg.sec.sshv = +a[0]; });
  add('C', 'username <WORD> secret <LINE>', (c, a) => { c.d.cfg.sec.users[a[0]] = { secret: a[1].replace(/^[05] /, ''), enc: 'secret' }; });
  add('C', 'username <WORD> password <LINE>', (c, a) => { c.d.cfg.sec.users[a[0]] = { secret: a[1].replace(/^[07] /, ''), enc: 'password' }; });
  add('C', 'username <WORD> privilege <NUM> secret <LINE>', (c, a) => { c.d.cfg.sec.users[a[0]] = { secret: a[2], enc: 'secret', priv: +a[1] }; });
  add('C', 'no username <WORD>', (c, a) => { delete c.d.cfg.sec.users[a[0]]; });
  add('C', 'line vty <NUM> <NUM>', (c, a) => { c.ctx.line = 'vty'; c.ctx.lineRange = [+a[0], +a[1]]; c.mode = 'line'; });
  add('C', 'line console <NUM>', (c) => { c.ctx.line = 'con'; c.mode = 'line'; });
  add('C', 'service password-encryption', (c) => { c.d.cfg.sec.pwdEnc = true; });
  add('C', 'no service password-encryption', (c) => { c.d.cfg.sec.pwdEnc = false; });
  add('C', 'banner motd <LINE>', (c, a) => { c.d.cfg.sec.banner = a[0].replace(/^(.)(.*)\1$/, '$2'); });
  add('C', 'no ip domain-lookup', () => '');
  add('C', 'access-list <NUM> <LINE>', (c, a) => numberedAcl(c, a[0], a[1]), RT);
  add('C', 'no access-list <NUM>', (c, a) => { delete c.d.cfg.acls[a[0]]; }, RT);
  add('C', 'ip access-list standard <WORD>', (c, a) => namedAcl(c, 'standard', a[0]), RT);
  add('C', 'ip access-list extended <WORD>', (c, a) => namedAcl(c, 'extended', a[0]), RT);
  add('C', 'no ip access-list standard <WORD>', (c, a) => { delete c.d.cfg.acls[a[0]]; }, RT);
  add('C', 'no ip access-list extended <WORD>', (c, a) => { delete c.d.cfg.acls[a[0]]; }, RT);
  // redirection de port : « static tcp <ip interne> <port> <ip publique | interface X> <port> »
  const portNat = (proto) => (c, a) => {
    const byIf = a.length === 5 || !/^\d+\./.test(a[2]), lport = +a[1], gport = +a[a.length - 1];
    if (!(lport > 0 && lport < 65536 && gport > 0 && gport < 65536)) return '% Invalid port number';
    const r = { inside: a[0], proto, lport, gport }; if (byIf) { r.iface = ifName(a[a.length - 2]); r.outside = ''; } else r.outside = a[2];
    const same = (s) => s.proto === proto && s.gport === gport && (s.iface || s.outside) === (r.iface || r.outside);
    c.d.cfg.nat.statics = c.d.cfg.nat.statics.filter((s) => !same(s)); c.d.cfg.nat.statics.push(r); c.net.invalidate();
  };
  const noPortNat = (proto) => (c, a) => { c.d.cfg.nat.statics = c.d.cfg.nat.statics.filter((s) => !(s.proto === proto && s.inside === a[0] && s.lport === +a[1] && s.gport === +a[a.length - 1])); c.net.invalidate(); };
  for (const pr of ['tcp', 'udp']) {
    add('C', 'ip nat inside source static ' + pr + ' <IP> <NUM> <IP> <NUM>', portNat(pr), RT);
    add('C', 'ip nat inside source static ' + pr + ' <IP> <NUM> interface <IF> <NUM>', portNat(pr), RT);
    add('C', 'no ip nat inside source static ' + pr + ' <IP> <NUM> <IP> <NUM>', noPortNat(pr), RT);
    add('C', 'no ip nat inside source static ' + pr + ' <IP> <NUM> interface <IF> <NUM>', noPortNat(pr), RT);
  }
  add('C', 'ip nat inside source static <IP> <IP>', (c, a) => { c.d.cfg.nat.statics = c.d.cfg.nat.statics.filter((s) => s.proto || s.inside !== a[0]); c.d.cfg.nat.statics.push({ inside: a[0], outside: a[1] }); }, RT);
  add('C', 'no ip nat inside source static <IP> <IP>', (c, a) => { c.d.cfg.nat.statics = c.d.cfg.nat.statics.filter((s) => s.proto || s.inside !== a[0]); }, RT);
  add('C', 'ip nat inside source list <WORD> interface <IF> overload', (c, a) => natRule(c, { acl: a[0], iface: ifName(a[1]), overload: true }), RT);
  add('C', 'ip nat inside source list <WORD> interface <IF>', (c, a) => natRule(c, { acl: a[0], iface: ifName(a[1]), overload: true }), RT);
  add('C', 'ip nat inside source list <WORD> pool <WORD> overload', (c, a) => natRule(c, { acl: a[0], pool: a[1], overload: true }), RT);
  add('C', 'ip nat inside source list <WORD> pool <WORD>', (c, a) => natRule(c, { acl: a[0], pool: a[1], overload: false }), RT);
  add('C', 'no ip nat inside source list <WORD> <LINE>', (c, a) => { c.d.cfg.nat.rules = c.d.cfg.nat.rules.filter((r) => r.acl !== a[0]); }, RT);
  add('C', 'ip nat pool <WORD> <IP> <IP> netmask <MASK>', (c, a) => { c.d.cfg.nat.pools[a[0]] = { start: a[1], end: a[2], mask: a[3] }; }, RT);
  add('C', 'ip dhcp excluded-address <IP>', (c, a) => { c.d.cfg.dhcp.excluded.push([a[0], a[0]]); }, RT);
  add('C', 'ip dhcp excluded-address <IP> <IP>', (c, a) => { c.d.cfg.dhcp.excluded.push([a[0], a[1]]); }, RT);
  add('C', 'no ip dhcp excluded-address <IP> <IP>', (c, a) => { c.d.cfg.dhcp.excluded = c.d.cfg.dhcp.excluded.filter((x) => !(x[0] === a[0] && x[1] === a[1])); }, RT);
  add('C', 'ip dhcp pool <WORD>', (c, a) => { c.d.cfg.dhcp.pools[a[0]] = c.d.cfg.dhcp.pools[a[0]] || { network: '', mask: '', gw: '', dns: '' }; c.ctx.pool = a[0]; c.mode = 'dhcp'; }, RT);
  add('C', 'no ip dhcp pool <WORD>', (c, a) => { delete c.d.cfg.dhcp.pools[a[0]]; }, RT);
  add('C', 'cdp run', () => '');

  /* ----- INTERFACE ----- */
  const IFM = 'ISR';
  add(IFM, 'description <LINE>', (c, a) => eachIf(c, (i) => { i.desc = a[0]; }));
  add(IFM, 'no description', (c) => eachIf(c, (i) => { i.desc = ''; }));
  add(IFM, 'shutdown', (c) => eachIf(c, (i, n) => { i.shutdown = true; return logLink(c, n, false); }));
  add(IFM, 'no shutdown', (c) => eachIf(c, (i, n) => { i.shutdown = false; return logLink(c, n, true); }));
  add('IS', 'ip address <IP> <MASK>', (c, a) => setIfIp(c, a[0], a[1]));
  add('IS', 'ip address dhcp', () => '% Le labo ne gère pas « ip address dhcp » sur un routeur : utilisez une adresse statique.');
  add('IS', 'no ip address', (c) => eachIf(c, (i) => { i.ip = null; i.mask = null; }));
  add('IR', 'switchport mode access', (c) => eachIf(c, (i) => { i.mode = 'access'; i.explicit = true; }), SW);
  add('IR', 'switchport mode trunk', (c) => eachIf(c, (i) => { i.mode = 'trunk'; }), SW);
  add('IR', 'switchport mode dynamic <WORD>', (c) => eachIf(c, (i) => { i.mode = 'access'; }), SW);
  add('IR', 'switchport access vlan <VID>', (c, a) => { const v = +a[0]; let msg = ''; if (!c.d.cfg.vlans[v]) { c.d.cfg.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); msg = '% Access VLAN does not exist. Creating vlan ' + v; } eachIf(c, (i) => { i.access = v; }); return msg; }, SW);
  add('IR', 'no switchport access vlan', (c) => eachIf(c, (i) => { i.access = 1; }), SW);
  add('IR', 'switchport trunk allowed vlan <VLIST>', (c, a) => eachIf(c, (i) => { i.allowed = vlist(a[0]); }), SW);
  add('IR', 'switchport trunk allowed vlan all', (c) => eachIf(c, (i) => { i.allowed = null; }), SW);
  add('IR', 'switchport trunk allowed vlan add <VLIST>', (c, a) => eachIf(c, (i) => { if (i.allowed) i.allowed = [...new Set(i.allowed.concat(vlist(a[0])))].sort((x, y) => x - y); }), SW);
  add('IR', 'switchport trunk allowed vlan remove <VLIST>', (c, a) => eachIf(c, (i) => { const rm = vlist(a[0]); i.allowed = (i.allowed || range(1, 4094)).filter((v) => rm.indexOf(v) < 0); }), SW);
  add('IR', 'switchport trunk allowed vlan none', (c) => eachIf(c, (i) => { i.allowed = []; }), SW);
  add('IR', 'switchport trunk native vlan <VID>', (c, a) => eachIf(c, (i) => { i.native = +a[0]; }), SW);
  add('IR', 'switchport trunk encapsulation dot1q', () => '', SW);
  add('IR', 'switchport nonegotiate', () => '', SW);
  add('IR', 'switchport port-security', () => '% Port-security n’est pas simulé dans ce labo (commande acceptée sans effet).', SW);
  add('IR', 'speed <WORD>', () => '');
  add('IR', 'duplex <WORD>', () => '');
  add('S', 'encapsulation dot1Q <VID>', (c, a) => { cur(c).vlan = +a[0]; }, RT);
  add('S', 'encapsulation dot1q <VID>', (c, a) => { cur(c).vlan = +a[0]; }, RT);
  add('IS', 'ip nat inside', (c) => { cur(c).nat = 'inside'; }, RT);
  add('IS', 'ip nat outside', (c) => { cur(c).nat = 'outside'; }, RT);
  add('IS', 'no ip nat inside', (c) => { cur(c).nat = null; }, RT);
  add('IS', 'no ip nat outside', (c) => { cur(c).nat = null; }, RT);
  add('IS', 'ip access-group <WORD> in', (c, a) => { cur(c).aclIn = a[0]; }, RT);
  add('IS', 'ip access-group <WORD> out', (c, a) => { cur(c).aclOut = a[0]; }, RT);
  add('IS', 'no ip access-group <WORD> in', (c) => { cur(c).aclIn = null; }, RT);
  add('IS', 'no ip access-group <WORD> out', (c) => { cur(c).aclOut = null; }, RT);
  add('IS', 'ip helper-address <IP>', (c, a) => { const i = cur(c); if (i.helpers.indexOf(a[0]) < 0) i.helpers.push(a[0]); }, RT);
  add('IS', 'no ip helper-address <IP>', (c, a) => { const i = cur(c); i.helpers = i.helpers.filter((h) => h !== a[0]); }, RT);
  add('ISR', 'interface <IF>', (c, a) => enterIf(c, a[0]));

  /* ----- VLAN ----- */
  add('V', 'name <WORD>', (c, a) => { for (const v of c.ctx.vlans) c.d.cfg.vlans[v] = a[0]; }, SW);
  add('V', 'vlan <VLIST>', (c, a) => { const vs = vlist(a[0]); for (const v of vs) if (!c.d.cfg.vlans[v]) c.d.cfg.vlans[v] = 'VLAN' + String(v).padStart(4, '0'); c.ctx.vlans = vs; }, SW);

  /* ----- LINE ----- */
  add('L', 'password <LINE>', (c, a) => { line(c).password = a[0].replace(/^[07] /, ''); });
  add('L', 'login', (c) => { line(c).login = 'password'; });
  add('L', 'login local', (c) => { line(c).login = 'local'; });
  add('L', 'no login', (c) => { line(c).login = null; });
  add('L', 'transport input <LINE>', (c, a) => {
    if (c.ctx.line !== 'vty') return '% Commande valable sur les lignes vty';
    const w = a[0].toLowerCase().split(/\s+/);
    if (w.some((x) => ['ssh', 'telnet', 'all', 'none'].indexOf(x) < 0)) return '% Invalid input detected (ssh, telnet, all, none)';
    c.d.cfg.sec.vty.transport = w.indexOf('all') >= 0 || (w.indexOf('ssh') >= 0 && w.indexOf('telnet') >= 0) ? 'all' : w[0];
  });
  add('L', 'access-class <WORD> in', (c, a) => { c.d.cfg.sec.vty.acl = a[0]; });
  add('L', 'exec-timeout <NUM> <NUM>', () => '');
  add('L', 'logging synchronous', () => '');

  /* ----- ACL nommée ----- */
  add('N', 'permit <LINE>', (c, a) => aclLine(c, c.ctx.acl, 'permit ' + a[0]));
  add('N', 'deny <LINE>', (c, a) => aclLine(c, c.ctx.acl, 'deny ' + a[0]));
  add('N', 'remark <LINE>', (c, a) => { c.d.cfg.acls[c.ctx.acl].rules.push({ remark: a[0] }); });
  add('N', 'no <NUM>', (c, a) => { const r = c.d.cfg.acls[c.ctx.acl].rules; const i = Math.round(+a[0] / 10) - 1; if (r[i]) r.splice(i, 1); });

  /* ----- DHCP ----- */
  add('D', 'network <IP> <MASK>', (c, a) => { pool(c).network = a[0]; pool(c).mask = a[1]; });
  add('D', 'default-router <IP>', (c, a) => { pool(c).gw = a[0]; });
  add('D', 'dns-server <IP>', (c, a) => { pool(c).dns = a[0]; });
  add('D', 'domain-name <WORD>', () => '');
  add('D', 'lease <LINE>', () => '');


  /* ----- Spanning Tree (switchs) ----- */
  function stpCfg(c) { return c.d.cfg.stp || (c.d.cfg.stp = { mode: 'pvst', off: [], prio: {} }); }
  add('C', 'spanning-tree vlan <VLIST> priority <NUM>', (c, a) => {
    const p = +a[1]; if (p % 4096 || p > 61440) return '% Bridge Priority must be in increments of 4096.\n% Allowed values are:\n  0     4096  8192  12288 16384 20480 24576 28672\n  32768 36864 40960 45056 49152 53248 57344 61440';
    const s = stpCfg(c); for (const v of vlist(a[0]) || []) s.prio[v] = p;
  }, SW);
  add('C', 'no spanning-tree vlan <VLIST> priority', (c, a) => { const s = stpCfg(c); for (const v of vlist(a[0]) || []) delete s.prio[v]; }, SW);
  add('C', 'spanning-tree vlan <VLIST> root primary', (c, a) => {
    const s = stpCfg(c); const out = [];
    for (const v of vlist(a[0]) || []) {
      c.net.invalidate();
      const st = c.net.stp(v); const rid = st.root[c.d.id]; const root = rid && c.net.dev(rid);
      const rp = root && root !== c.d ? c.net.stpPrio(root, v) : 32768;
      s.prio[v] = root === c.d ? Math.min(24576, c.net.stpPrio(c.d, v)) : rp > 24576 ? 24576 : Math.max(0, rp - 4096);
      out.push('VLAN ' + v + ' : priorité ' + s.prio[v]);
    }
    c.net.invalidate();
    return '↳ Labo : ' + out.join(', ');
  }, SW);
  add('C', 'spanning-tree vlan <VLIST> root secondary', (c, a) => { const s = stpCfg(c); for (const v of vlist(a[0]) || []) s.prio[v] = 28672; }, SW);
  add('C', 'spanning-tree vlan <VLIST>', (c, a) => { const s = stpCfg(c); const vs = vlist(a[0]) || []; s.off = (s.off || []).filter((v) => vs.indexOf(v) < 0); }, SW);
  add('C', 'no spanning-tree vlan <VLIST>', (c, a) => { const s = stpCfg(c); for (const v of vlist(a[0]) || []) if (s.off.indexOf(v) < 0) s.off.push(v); return '↳ Labo : attention, sans Spanning Tree une boucle provoque une tempête de diffusion.'; }, SW);
  add('C', 'spanning-tree mode <WORD>', (c, a) => { const m = a[0].toLowerCase(); if (['pvst', 'rapid-pvst', 'mst'].indexOf(m) < 0) return '% Invalid input detected (pvst, rapid-pvst)'; stpCfg(c).mode = m; return m === 'mst' ? '↳ Labo : MST est accepté mais simulé comme PVST.' : ''; }, SW);
  add('IR', 'spanning-tree portfast', (c) => { eachIf(c, (i) => { i.portfast = true; }); return '%Warning: portfast should only be enabled on ports connected to a single\n host. Connecting hubs, concentrators, switches, bridges, etc... to this\n interface  when portfast is enabled, can cause temporary bridging loops.\n Use with CAUTION'; }, SW);
  add('IR', 'spanning-tree bpduguard enable', (c) => { eachIf(c, (i) => { i.bpduguard = true; }); return '↳ Labo : enregistré. Sur un vrai commutateur, le port se couperait s’il recevait un BPDU ; ici la coupure n’est pas simulée.'; }, SW);
  add('IR', 'spanning-tree bpduguard disable', (c) => eachIf(c, (i) => { i.bpduguard = false; }), SW);
  add('IR', 'no spanning-tree bpduguard', (c) => eachIf(c, (i) => { i.bpduguard = false; }), SW);
  add('IR', 'no spanning-tree portfast', (c) => eachIf(c, (i) => { i.portfast = false; }), SW);
  add('IR', 'spanning-tree cost <NUM>', (c, a) => eachIf(c, (i) => { i.stpCost = +a[0]; }), SW);
  add('IR', 'no spanning-tree cost', (c) => eachIf(c, (i) => { delete i.stpCost; }), SW);
  add('IR', 'spanning-tree port-priority <NUM>', (c, a) => { if (+a[0] % 16 || +a[0] > 240) return '% Port Priority in increments of 16 is required'; return eachIf(c, (i) => { i.stpPrio = +a[0]; }); }, SW);
  add('UP', 'show spanning-tree', (c) => showStp(c.net, c.d, null), SW);
  add('UP', 'show spanning-tree vlan <VID>', (c, a) => showStp(c.net, c.d, +a[0]), SW);
  add('UP', 'show spanning-tree root', (c) => showStpRoot(c.net, c.d), SW);

  /* ----- IPv6 (routeurs) ----- */
  add('C', 'ipv6 unicast-routing', (c) => { c.d.cfg.ipv6routing = true; }, RT);
  add('C', 'no ipv6 unicast-routing', (c) => { c.d.cfg.ipv6routing = false; }, RT);
  add('C', 'ipv6 route <IP6NET> <IP6N>', (c, a) => addRoute6(c, a[0], a[1], null), RT);
  add('C', 'ipv6 route <IP6NET> <IF> <IP6>', (c, a) => addRoute6(c, a[0], a[2], a[1]), RT);
  add('C', 'no ipv6 route <IP6NET> <IP6N>', (c, a) => { const p = A.ip6cidr(a[0]); c.d.cfg.routes6 = (c.d.cfg.routes6 || []).filter((r) => !(sameNet6(r.net, p) && (A.ip6parse(r.via || '') === A.ip6parse(a[1]) || r.iface === ifName(a[1])))); }, RT);
  add('C', 'no ipv6 route <IP6NET>', (c, a) => { const p = A.ip6cidr(a[0]); c.d.cfg.routes6 = (c.d.cfg.routes6 || []).filter((r) => !sameNet6(r.net, p)); }, RT);
  add('IS', 'ipv6 address <IP6NET>', (c, a) => { const i = cur(c); const p = A.ip6cidr(a[0]); if (A.ip6linkLocal(p.ip)) return '% Utilisez « ipv6 address ' + A.ip6fmt(p.ip) + ' link-local » pour une adresse lien-local'; i.ip6 = (i.ip6 || []).filter((x) => !sameNet6(x, p)); i.ip6.push(A.ip6fmt(p.ip) + '/' + p.len); }, RT);
  add('IS', 'ipv6 address <IP6NET> eui-64', (c, a) => { const i = cur(c); const p = A.ip6cidr(a[0]); if (p.len !== 64) return '% EUI-64 nécessite un préfixe /64'; const ip = A.ip6eui64(A.ip6net(p.ip, 64), c.net.macOfPort(c.d, c.ctx.ifaces[0].split('.')[0])); i.ip6 = (i.ip6 || []).filter((x) => !sameNet6(x, p)); i.ip6.push(A.ip6fmt(ip) + '/64'); return '↳ Labo : adresse calculée ' + A.ip6fmt(ip) + ' (préfixe + identifiant EUI-64 tiré de la MAC)'; }, RT);
  add('IS', 'ipv6 address <IP6> link-local', (c, a) => { if (!A.ip6linkLocal(A.ip6parse(a[0]))) return '% Une adresse lien-local commence par FE80::/10'; cur(c).ll6 = A.ip6fmt(A.ip6parse(a[0])); }, RT);
  add('IS', 'ipv6 enable', (c) => { cur(c).ip6en = true; }, RT);
  add('IS', 'no ipv6 address', (c) => { const i = cur(c); i.ip6 = []; delete i.ll6; }, RT);
  add('IS', 'no ipv6 address <IP6NET>', (c, a) => { const i = cur(c); const p = A.ip6cidr(a[0]); i.ip6 = (i.ip6 || []).filter((x) => !sameNet6(x, p)); }, RT);
  add('UP', 'show ipv6 interface brief', (c) => showIpv6Brief(c.net, c.d), RT);
  add('UP', 'show ipv6 route', (c) => showIpv6Route(c.net, c.d), RT);
  add('UP', 'show ipv6 neighbors', (c) => showIpv6Nbr(c.net, c.d), RT);
  add('UP', 'ping ipv6 <WORD>', (c, a) => doPing(c, a[0]));

  /* ----- OSPF zone unique ----- */
  add('C', 'router ospf <NUM>', (c, a) => { const o = c.d.cfg.ospf; if (o && o.pid !== +a[0]) return '% Le labo gère un seul processus OSPF par routeur (déjà : router ospf ' + o.pid + ')'; c.d.cfg.ospf = o || { pid: +a[0], nets: [], passive: [], rid: null, defOrig: null }; c.mode = 'ospf'; }, RT);
  add('C', 'no router ospf <NUM>', (c) => { c.d.cfg.ospf = null; }, RT);
  add('O', 'network <IP> <WILD> area <WORD>', (c, a) => {
    if (!/^\d+$/.test(a[2]) && !isIp(a[2])) return '% Invalid input detected (numéro d’aire)';
    const area = isIp(a[2]) ? String(A.ip2n(a[2])) : String(+a[2]); const o = c.d.cfg.ospf;
    o.nets = o.nets.filter((n) => !(n.net === a[0] && n.wild === a[1])); o.nets.push({ net: a[0], wild: a[1], area });
    if (/^255\.255\./.test(a[1]) && a[1] !== '255.255.255.255') return '↳ Labo : attention, « ' + a[1] + ' » ressemble à un masque de sous-réseau ; OSPF attend un masque générique (wildcard), ex. 0.0.0.255.';
  }, RT);
  add('O', 'no network <IP> <WILD> area <WORD>', (c, a) => { const o = c.d.cfg.ospf; o.nets = o.nets.filter((n) => !(n.net === a[0] && n.wild === a[1])); }, RT);
  add('O', 'router-id <IP>', (c, a) => { c.d.cfg.ospf.rid = a[0]; return 'Reload or use "clear ip ospf process" command, for this to take effect\n↳ Labo : pris en compte immédiatement.'; }, RT);
  add('O', 'no router-id', (c) => { c.d.cfg.ospf.rid = null; }, RT);
  add('O', 'passive-interface default', (c) => { const o = c.d.cfg.ospf; o.passiveDefault = true; o.active = []; }, RT);
  add('O', 'no passive-interface default', (c) => { const o = c.d.cfg.ospf; o.passiveDefault = false; }, RT);
  add('O', 'passive-interface <IF>', (c, a) => { const o = c.d.cfg.ospf, n = ifName(a[0]); if (o.passiveDefault) o.active = (o.active || []).filter((x) => x !== n); else if (o.passive.indexOf(n) < 0) o.passive.push(n); }, RT);
  add('O', 'no passive-interface <IF>', (c, a) => { const o = c.d.cfg.ospf, n = ifName(a[0]); if (o.passiveDefault) { o.active = o.active || []; if (o.active.indexOf(n) < 0) o.active.push(n); } else o.passive = o.passive.filter((x) => x !== n); }, RT);
  add('O', 'default-information originate', (c) => { c.d.cfg.ospf.defOrig = true; }, RT);
  add('O', 'default-information originate always', (c) => { c.d.cfg.ospf.defOrig = 'always'; }, RT);
  add('O', 'no default-information originate', (c) => { c.d.cfg.ospf.defOrig = null; }, RT);
  add('O', 'auto-cost reference-bandwidth <NUM>', (c, a) => { c.d.cfg.ospf.refBw = +a[0]; return '% OSPF: Reference bandwidth is changed.\n        Please ensure reference bandwidth is consistent across all routers.'; }, RT);
  add('O', 'log-adjacency-changes', () => '', RT);
  add('IS', 'ip ospf cost <NUM>', (c, a) => { cur(c).ospfCost = +a[0]; }, RT);
  add('IS', 'no ip ospf cost', (c) => { delete cur(c).ospfCost; }, RT);
  add('IS', 'ip ospf hello-interval <NUM>', (c, a) => { cur(c).ospfHello = +a[0]; }, RT);
  add('IS', 'no ip ospf hello-interval', (c) => { delete cur(c).ospfHello; }, RT);
  add('IS', 'ip ospf dead-interval <NUM>', (c, a) => { cur(c).ospfDead = +a[0]; }, RT);
  add('IS', 'no ip ospf dead-interval', (c) => { delete cur(c).ospfDead; }, RT);
  add('IS', 'ip ospf <NUM> area <WORD>', (c, a) => { if (!c.d.cfg.ospf) c.d.cfg.ospf = { pid: +a[0], nets: [], passive: [], rid: null, defOrig: null }; cur(c).ospfArea = isIp(a[1]) ? String(A.ip2n(a[1])) : String(+a[1]); }, RT);
  add('IS', 'no ip ospf <NUM> area <WORD>', (c) => { delete cur(c).ospfArea; }, RT);
  add('UP', 'show ip ospf neighbor', (c) => showOspfNbr(c.net, c.d), RT);
  add('UP', 'show ip ospf interface brief', (c) => showOspfIf(c.net, c.d), RT);
  add('UP', 'show ip ospf interface', (c) => showOspfIf(c.net, c.d, true), RT);
  add('UP', 'show ip protocols', (c) => showProtocols(c.net, c.d), RT);
  add('UP', 'show ip route ospf', (c) => showRoute(c.net, c.d, 'O'), RT);
  add('P', 'clear ip ospf process', () => 'Reset ALL OSPF processes? [no]: yes', RT);

  /* ----- communs à tous les modes de configuration ----- */
  add('CISRVLNDO', 'end', (c) => { c.mode = 'priv'; c.ctx = {}; });
  add('CISRVLNDO', 'exit', (c) => { c.mode = { config: 'priv', if: 'config', subif: 'config', range: 'config', vlan: 'config', line: 'config', std: 'config', ext: 'config', dhcp: 'config', ospf: 'config' }[c.mode] || 'priv'; if (c.mode === 'priv') c.ctx = {}; });
  add('CISRVLNDO', 'do <LINE>', (c, a) => { const m = c.mode; c.mode = 'priv'; const out = c.execOne(a[0], true); c.mode = m; return out; });

  /* ===================== utilitaires de commande ===================== */
  function range(a, b) { const r = []; for (let i = a; i <= b; i++) r.push(i); return r; }
  function vlist(s) {
    const out = [];
    for (const p of String(s).split(',')) {
      const m = p.match(/^(\d+)(?:-(\d+))?$/); if (!m) return null;
      const a = +m[1], b = m[2] ? +m[2] : a; if (b < a || b - a > 4094) return null;
      for (let v = a; v <= b; v++) out.push(v);
    }
    return [...new Set(out)].sort((x, y) => x - y);
  }
  function vstr(list) {
    if (!list) return '1-4094'; if (!list.length) return 'none';
    const out = []; let s = list[0], p = list[0];
    for (let i = 1; i <= list.length; i++) {
      if (list[i] === p + 1) { p = list[i]; continue; }
      out.push(s === p ? '' + s : s + '-' + p); s = p = list[i];
    }
    return out.join(',');
  }
  function cur(c) { return c.net.ifc(c.d, c.ctx.ifaces[0]); }
  function eachIf(c, fn) { const out = []; for (const n of c.ctx.ifaces) { const r = fn(c.net.ifc(c.d, n), n); if (r) out.push(r); } return out.join('\n'); }
  function line(c) { return c.ctx.line === 'vty' ? c.d.cfg.sec.vty : c.d.cfg.sec.con; }
  function pool(c) { return c.d.cfg.dhcp.pools[c.ctx.pool]; }
  function enterIf(c, raw) {
    const n = ifName(raw);
    const phys = n.split('.')[0];
    const T = E.TYPES[c.d.type];
    if (/^Vlan\d+$/.test(n)) {
      if (c.d.type !== 'switch') return '% Invalid input detected';
      const v = n.slice(4); c.d.cfg.svi[v] = c.d.cfg.svi[v] || { ip: '', mask: '', shutdown: v !== '1' ? false : true };
      c.ctx = { ifaces: [n], svi: v }; c.mode = 'if'; return '';
    }
    if (T.ports.indexOf(phys) < 0) return '% Invalid input detected : ' + c.d.name + ' n’a pas d’interface ' + phys + '\n  (interfaces : ' + T.ports.map(shortIf).slice(0, 6).join(', ') + (T.ports.length > 6 ? '…' : '') + ')';
    if (/\./.test(n) && c.d.type === 'switch') return '% Invalid input detected';
    c.ctx = { ifaces: [n] }; c.mode = /\./.test(n) ? 'subif' : 'if';
    c.net.ifc(c.d, n);
    return '';
  }
  function enterRange(c, txt) {
    // "fa0/1 - 10", "fa0/1-10", "fa0/1 - 10 , fa0/20 - 24", "g0/1 - 2"
    const out = [];
    for (const part of txt.split(',')) {
      const m = part.trim().match(/^([a-zA-Z]+)\s*(\d+)\/(\d+)\s*(?:-\s*(\d+))?$/);
      if (!m) return '% Invalid input detected';
      const base = ifName(m[1] + m[2] + '/' + m[3]); if (!base) return '% Invalid input detected';
      const pre = base.replace(/\d+$/, ''); const a = +m[3], b = m[4] ? +m[4] : a;
      for (let i = a; i <= b; i++) { const n = pre + i; if (E.TYPES[c.d.type].ports.indexOf(n) < 0) return '% Command rejected: ' + shortIf(n) + ' n’existe pas'; out.push(n); }
    }
    c.ctx = { ifaces: out }; c.mode = 'range'; return '';
  }
  function setIfIp(c, ip, mask) {
    const n = c.ctx.ifaces[0];
    if (A.mask2len(A.ip2n(mask)) < 0) return '% Bad mask ' + mask + ' for address ' + ip;
    const len = A.maskStr2len(mask), ipn = A.ip2n(ip);
    if (len < 31 && (ipn === A.net(ipn, len) || ipn === A.bcast(ipn, len))) return '% Bad mask /' + len + ' for address ' + ip + ' (adresse de réseau ou de diffusion)';
    if (c.ctx.svi) { const s = c.d.cfg.svi[c.ctx.svi]; s.ip = ip; s.mask = mask; return ''; }
    if (/\./.test(n) && !c.net.ifc(c.d, n).vlan) return '% Configuring IP routing on a LAN subinterface is only allowed if that\nsubinterface is already configured as part of an IEEE 802.10, IEEE 802.1Q,\nor ISL vLAN.\n↳ Labo : tapez d’abord « encapsulation dot1Q <numéro de VLAN> ».';
    // chevauchement avec une autre interface du routeur
    for (const o of c.net.l3ifaces(c.d)) {
      if (o.name === n) continue;
      if (A.same(o.ip, ipn, Math.min(o.len, len))) return '% ' + A.n2ip(A.net(ipn, len)) + ' overlaps with ' + shortIf(o.name);
    }
    const i = c.net.ifc(c.d, n); i.ip = ip; i.mask = mask; return '';
  }
  function logLink(c, n, up) {
    if (c.ctx.svi) { c.d.cfg.svi[c.ctx.svi].shutdown = !up; return up ? '%LINK-5-CHANGED: Interface Vlan' + c.ctx.svi + ', changed state to up' : ''; }
    const st = c.net.portState(c.d, n.split('.')[0]);
    if (!up) return '%LINK-5-CHANGED: Interface ' + n + ', changed state to administratively down';
    if (st.up) return '%LINK-5-CHANGED: Interface ' + n + ', changed state to up\n%LINEPROTO-5-UPDOWN: Line protocol on Interface ' + n + ', changed state to up';
    return '%LINK-5-CHANGED: Interface ' + n + ', changed state to down';
  }
  function addRoute(c, a) {
    if (E.TYPES[c.d.type].kind !== 'router') return '% Sur un switch 2960, utilisez « ip default-gateway »';
    const net = A.ip2n(a[0]), len = A.maskStr2len(a[1]);
    if (len < 0) return '%Inconsistent address and mask';
    if (A.net(net, len) !== net) return '%Inconsistent address and mask';
    const r = { net: a[0], mask: a[1], ad: a[3] ? +a[3] : 1 };
    if (isIp(a[2])) r.via = a[2]; else r.iface = ifName(a[2]);
    c.d.cfg.routes = c.d.cfg.routes.filter((x) => !(x.net === r.net && x.mask === r.mask && x.via === r.via && x.iface === r.iface));
    c.d.cfg.routes.push(r);
  }
  function natRule(c, r) { c.d.cfg.nat.rules = c.d.cfg.nat.rules.filter((x) => x.acl !== r.acl); c.d.cfg.nat.rules.push(r); }
  function cryptoKey(c, bits) {
    if (!c.d.cfg.sec.domain) return '% Please define a domain-name first.';
    if (c.d.cfg.hostname === 'Switch' || c.d.cfg.hostname === 'Router') return '% Please define a hostname other than ' + c.d.cfg.hostname + '.';
    c.d.cfg.sec.rsa = bits || 1024;
    return 'The name for the keys will be: ' + c.d.cfg.hostname + '.' + c.d.cfg.sec.domain + '\n% The key modulus size is ' + c.d.cfg.sec.rsa + ' bits\n% Generating ' + c.d.cfg.sec.rsa + ' bit RSA keys, keys will be non-exportable...[OK]\n*Mar 1 00:10:00.000: %SSH-5-ENABLED: SSH 1.99 has been enabled';
  }
  function saveStartup(d) { const c = E.clone(d.cfg); delete c.startup; d.cfg.startup = c; }
  function doReload(c) {
    const st = c.d.cfg.startup;
    const fresh = st ? E.clone(st) : E.defCfg(c.d.type, c.d.type === 'switch' ? 'Switch' : 'Router');
    fresh.startup = st ? E.clone(st) : null;
    c.d.cfg = fresh; c.d.name = fresh.hostname || c.d.name; c.mode = 'user'; c.ctx = {};
    c.net.invalidate();
    return 'Proceed with reload? [confirm]\n\nSystem Bootstrap, Version 15.0\n...\nPress RETURN to get started!' + (st ? '' : '\n↳ Labo : aucune startup-config → l’équipement redémarre avec la configuration d’usine (pensez à « copy running-config startup-config »).');
  }

  /* ---------- ACL ---------- */
  function namedAcl(c, type, name) {
    const a = c.d.cfg.acls[name];
    if (a && a.type !== type) return '% A named ' + a.type + ' IP access list with this name already exists';
    if (!a) c.d.cfg.acls[name] = { type, rules: [], named: true };
    c.ctx.acl = name; c.mode = type === 'standard' ? 'std' : 'ext';
  }
  function numberedAcl(c, num, rest) {
    const n = +num;
    const type = (n >= 1 && n <= 99) || (n >= 1300 && n <= 1999) ? 'standard' : (n >= 100 && n <= 199) || (n >= 2000 && n <= 2699) ? 'extended' : null;
    if (!type) return '% Invalid input detected : numéro d’ACL 1-99 (standard) ou 100-199 (étendue)';
    if (!c.d.cfg.acls[num]) c.d.cfg.acls[num] = { type, rules: [] };
    if (/^remark /i.test(rest)) { c.d.cfg.acls[num].rules.push({ remark: rest.slice(7) }); return ''; }
    return aclLine(c, num, rest);
  }
  function aclLine(c, name, txt) {
    const acl = c.d.cfg.acls[name];
    const r = parseAclRule(acl.type, txt);
    if (r.error) return r.error;
    acl.rules.push(r);
    return '';
  }
  // spec d'adresse : any | host A | A W | A (standard : hôte)
  function takeAddr(t, i, standard) {
    if (t[i] === 'any') return { spec: { any: true }, i: i + 1 };
    if (t[i] === 'host') { if (!isIp(t[i + 1])) return { err: i + 1 }; return { spec: { ip: t[i + 1], wild: '0.0.0.0' }, i: i + 2 }; }
    if (isIp(t[i])) {
      if (isIp(t[i + 1])) return { spec: { ip: t[i], wild: t[i + 1] }, i: i + 2 };
      if (standard) return { spec: { ip: t[i], wild: '0.0.0.0' }, i: i + 1 };
      return { err: i + 1 };
    }
    return { err: i };
  }
  function portVal(x) { if (/^\d+$/.test(x)) return +x; return E.PORTS[String(x).toLowerCase()]; }
  function takePort(t, i) {
    const op = t[i];
    if (['eq', 'neq', 'gt', 'lt', 'range'].indexOf(op) < 0) return { i };
    const n = op === 'range' ? 2 : 1; const ports = [];
    for (let k = 1; k <= n; k++) { const v = portVal(t[i + k]); if (v == null) return { err: i + k }; ports.push(v); }
    return { cond: { op, ports }, i: i + 1 + n };
  }
  function parseAclRule(type, txt) {
    const t = txt.trim().split(/\s+/).map((x) => x.toLowerCase());
    const bad = (i) => ({ error: '% Invalid input detected at \'^\' marker.', pos: i });
    const action = t[0]; if (action !== 'permit' && action !== 'deny') return bad(0);
    if (type === 'standard') {
      const a = takeAddr(t, 1, true); if (a.err != null) return bad(a.err);
      if (a.i < t.length && t[a.i] !== 'log') return bad(a.i);
      return { action, src: a.spec };
    }
    const proto = t[1]; if (['ip', 'tcp', 'udp', 'icmp'].indexOf(proto) < 0) return t[1] ? bad(1) : { error: '% Incomplete command.' };
    const s = takeAddr(t, 2); if (s.err != null) return t[s.err] == null ? { error: '% Incomplete command.' } : bad(s.err);
    let i = s.i, sport, dport;
    if (proto === 'tcp' || proto === 'udp') { const p = takePort(t, i); if (p.err != null) return bad(p.err); sport = p.cond; i = p.i; }
    const dd = takeAddr(t, i); if (dd.err != null) return t[dd.err] == null ? { error: '% Incomplete command.' } : bad(dd.err);
    i = dd.i;
    if (proto === 'tcp' || proto === 'udp') { const p = takePort(t, i); if (p.err != null) return bad(p.err); dport = p.cond; i = p.i; }
    const r = { action, proto, src: s.spec, dst: dd.spec };
    if (sport) r.sport = sport; if (dport) r.dport = dport;
    while (i < t.length) {
      if (t[i] === 'established' && proto === 'tcp') r.established = true;
      else if (proto === 'icmp' && ['echo', 'echo-reply'].indexOf(t[i]) >= 0) r.icmpType = t[i] === 'echo' ? 'echo-request' : 'echo-reply';
      else if (t[i] !== 'log') return bad(i);
      i++;
    }
    return r;
  }

  /* ===================== commandes de diagnostic ===================== */
  function doPing(c, host) {
    const net = c.net;
    if (/:/.test(host)) {
      const r = net.ping6(c.d.name, host, 5); if (!r.sent) return '% Unrecognized host or address : ' + host;
      c.lastSim = r.sims[r.sims.length - 1];
      const line = r.replies.map((x) => (x ? '!' : '.')).join('');
      return 'Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ' + r.dst.toUpperCase() + ', timeout is 2 seconds:\n' + line + '\nSuccess rate is ' + (r.received * 20) + ' percent (' + r.received + '/5)' + (r.received ? ', round-trip min/avg/max = 0/1/2 ms' : '') + (!r.received && r.reason ? '\n↳ Labo : ' + r.reason : '');
    }
    const r = net.resolve(c.d.name, host);
    if (r.ip === null) return 'Translating "' + host + '"...domain server (255.255.255.255)\n% Unrecognized host or address, or protocol not running.';
    let line = '', ok = 0, reason = '';
    for (let i = 1; i <= 5; i++) { const e = net.echo(c.d.name, r.ip, { seq: i }); line += e.ok ? '!' : '.'; if (e.ok) ok++; else if (!reason) reason = e.reason; c.lastSim = e.sim; }
    let out = 'Type escape sequence to abort.\nSending 5, 100-byte ICMP Echos to ' + A.n2ip(r.ip) + ', timeout is 2 seconds:\n' + line + '\nSuccess rate is ' + (ok * 20) + ' percent (' + ok + '/5)' + (ok ? ', round-trip min/avg/max = 0/1/2 ms' : '');
    if (!ok && reason) out += '\n↳ Labo : ' + reason;
    return out;
  }
  function doTrace(c, host) {
    const t = c.net.tracert(c.d.name, host, 15);
    if (!t.hops.length) return '% ' + (t.reason || 'Unrecognized host');
    let out = 'Type escape sequence to abort.\nTracing the route to ' + t.dst + '\nVRF info: (vrf in name/id, vrf out name/id)\n';
    for (const h of t.hops) out += '  ' + h.ttl + ' ' + (h.ip != null ? A.n2ip(h.ip) + ' 0 msec 0 msec 1 msec' : '*  *  *') + '\n';
    if (!t.ok && t.reason) out += '↳ Labo : ' + t.reason;
    return out.replace(/\n$/, '');
  }

  /* ===================== IPv6, Spanning Tree, OSPF : utilitaires et affichages ===================== */
  function sameNet6(x, p) { const q = typeof x === 'string' ? A.ip6cidr(x) : x; return !!(q && p && q.len === p.len && A.ip6net(q.ip, q.len) === A.ip6net(p.ip, p.len)); }
  function addRoute6(c, net, via, iface) {
    const p = A.ip6cidr(net); const r = { net: A.ip6fmt(A.ip6net(p.ip, p.len)) + '/' + p.len };
    if (iface) { r.iface = ifName(iface); r.via = A.ip6fmt(A.ip6parse(via)); }
    else if (A.ip6parse(via)) { r.via = A.ip6fmt(A.ip6parse(via)); if (A.ip6linkLocal(A.ip6parse(via))) return '% Interface has to be specified for a link-local nexthop'; }
    else r.iface = ifName(via);
    c.d.cfg.routes6 = (c.d.cfg.routes6 || []).filter((x) => !(sameNet6(x.net, p) && x.via === r.via && x.iface === r.iface));
    c.d.cfg.routes6.push(r);
    if (!c.d.cfg.ipv6routing) return '↳ Labo : la route est enregistrée, mais le routeur ne transmettra rien tant que « ipv6 unicast-routing » n’est pas activé.';
  }
  function stpVlans(net, d) { return Object.keys(d.cfg.vlans).map(Number).sort((a, b) => a - b).filter((v) => E.TYPES[d.type].ports.some((p) => net.stp(v).roles[d.id + '|' + p])); }
  function bidText(net, d, v) { const p = net.stpPrio(d, v); return { prio: p + v, base: p, mac: E.macDot(E.macOf(d.id, 0)) }; }
  function showStp(net, d, only) {
    if (only && (!d.cfg.vlans[only] || !net.stpOn(d, only))) return 'Spanning tree instance(s) for vlan ' + only + ' does not exist.' + (d.cfg.vlans[only] ? '\n↳ Labo : le Spanning Tree est désactivé pour ce VLAN (no spanning-tree vlan ' + only + ').' : '');
    const vs = only ? [only] : stpVlans(net, d).filter((v) => net.stpOn(d, v));
    if (!vs.length) return 'No spanning tree instance exists.' + ((d.cfg.stp && d.cfg.stp.off && d.cfg.stp.off.length) ? '\n↳ Labo : le Spanning Tree est désactivé (no spanning-tree vlan …).' : '');
    const out = [];
    for (const v of vs) {
      const st = net.stp(v), root = net.dev(st.root[d.id]), me = bidText(net, d, v), rb = bidText(net, root, v);
      let o = 'VLAN' + String(v).padStart(4, '0') + '\n  Spanning tree enabled protocol ' + ((d.cfg.stp && d.cfg.stp.mode === 'rapid-pvst') ? 'rstp' : 'ieee') + '\n';
      o += '  Root ID    Priority    ' + rb.prio + '\n             Address     ' + rb.mac + '\n';
      if (root === d) o += '             This bridge is the root\n';
      else { const rp = st.rootPort[d.id]; o += '             Cost        ' + st.cost[d.id] + '\n             Port        ' + (E.TYPES[d.type].ports.indexOf(rp) + 1) + ' (' + rp + ')\n'; }
      o += '             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec\n\n';
      o += '  Bridge ID  Priority    ' + me.prio + '  (priority ' + me.base + ' sys-id-ext ' + v + ')\n             Address     ' + me.mac + '\n             Hello Time   2 sec  Max Age 20 sec  Forward Delay 15 sec\n             Aging Time  300 sec\n\n';
      o += pad('Interface', 20) + 'Role Sts Cost      Prio.Nbr Type\n' + '------------------- ---- --- --------- -------- --------------------------------\n';
      for (const p of E.TYPES[d.type].ports) {
        const r = st.roles[d.id + '|' + p]; if (!r) continue;
        const ci = d.cfg.ifaces[p] || {};
        o += pad(shortIf(p), 20) + pad(r.role, 5) + pad(r.state, 4) + pad(net.stpPortCost(d, p), 10) + pad(((ci.stpPrio != null ? ci.stpPrio : 128) + '.' + (E.TYPES[d.type].ports.indexOf(p) + 1)), 9) + 'P2p' + (ci.portfast ? ' Edge' : '') + '\n';
      }
      out.push(o.replace(/\n$/, ''));
    }
    return out.join('\n\n');
  }
  function showStpRoot(net, d) {
    let o = pad('', 23) + pad('Root    Hello Max Fwd', 22) + '\nVlan                   Root ID          Cost    Time  Age Dly  Root Port\n---------------- -------------------- --------- ----- --- ---  ------------\n';
    for (const v of stpVlans(net, d)) { if (!net.stpOn(d, v)) continue; const st = net.stp(v), r = net.dev(st.root[d.id]), b = bidText(net, r, v); o += pad('VLAN' + String(v).padStart(4, '0'), 17) + pad(b.prio + ' ' + b.mac, 21) + pad(st.cost[d.id], 10) + '  2   20  15  ' + (st.rootPort[d.id] ? shortIf(st.rootPort[d.id]) : '') + '\n'; }
    return o.replace(/\n$/, '');
  }
  function showIpv6Brief(net, d) {
    const out = [];
    for (const n of E.TYPES[d.type].ports.concat(Object.keys(d.cfg.ifaces || {}).filter((x) => /\./.test(x))).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
      const s = ifStatus(net, d, n)[0]; const i6 = net.l3if6(d).find((x) => x.name === n); const ci = (d.cfg.ifaces || {})[n] || {};
      out.push(pad(n, 27) + '[' + (s === 'up' ? 'up/up' : s === 'administratively down' ? 'administratively down/down' : 'down/down') + ']');
      if (i6) { out.push('    ' + A.ip6fmt(i6.ll).toUpperCase()); for (const a of i6.addrs) out.push('    ' + A.ip6fmt(a.ip).toUpperCase()); }
      else if (ci.ip6 && ci.ip6.length) for (const a of ci.ip6) out.push('    ' + a.toUpperCase().replace(/\/\d+$/, ''));
      else out.push('    unassigned');
    }
    return out.join('\n');
  }
  function showIpv6Route(net, d) {
    const r = net.routes6(d);
    let o = 'IPv6 Routing Table - default - ' + (r.length + 1) + ' entries\nCodes: C - Connected, L - Local, S - Static, O - OSPF Intra\n\n';
    for (const x of r) o += pad(x.code, 3) + A.ip6fmt(x.net).toUpperCase() + '/' + x.len + ' [' + x.ad + '/0]\n     via ' + (x.via ? A.ip6fmt(x.via).toUpperCase() : x.iface + (x.code === 'L' ? ', receive' : ', directly connected')) + '\n';
    o += 'L   FF00::/8 [0/0]\n     via Null0, receive';
    if (!d.cfg.ipv6routing) o += '\n↳ Labo : « ipv6 unicast-routing » n’est pas activé : le routeur répond en IPv6 mais ne transmet pas les paquets.';
    for (const x of (d.cfg.routes6 || [])) if (!r.some((y) => y.code === 'S' && sameNet6(x.net, { ip: y.net, len: y.len }))) o += '\n↳ Labo : la route ' + x.net + ' via ' + (x.via || x.iface) + ' n’est pas installée (prochain saut hors des réseaux IPv6 connectés ?).';
    return o;
  }
  function showIpv6Nbr(net, d) {
    let o = pad('IPv6 Address', 42) + 'Age Link-layer Addr State Interface\n';
    for (const e of net.nd6Table(d)) o += pad(A.ip6fmt(e.ip).toUpperCase(), 42) + pad('0', 4) + pad(E.macDot(e.mac), 15) + pad('REACH', 6) + shortIf(e.iface) + '\n';
    return o.replace(/\n$/, '');
  }
  function showOspfNbr(net, d) {
    if (!d.cfg.ospf) return '';
    const L = net.ospf().nbrs[d.id] || [];
    let o = '\n' + pad('Neighbor ID', 17) + pad('Pri', 5) + pad('State', 17) + pad('Dead Time', 12) + pad('Address', 17) + 'Interface\n';
    for (const n of L.filter((x) => x.state === 'FULL')) o += pad(A.n2ip(n.rid), 17) + pad('1', 5) + pad('FULL/DR', 17) + pad('00:00:3' + (n.rid % 10), 12) + pad(A.n2ip(n.ip), 17) + n.iface + '\n';
    for (const n of L.filter((x) => x.state !== 'FULL')) o += '↳ Labo : pas de voisinage avec ' + net.dev(n.dev).name + ' sur ' + shortIf(n.iface) + ' — ' + n.why + '\n';
    if (!L.length) o += '↳ Labo : aucun voisin détecté. Vérifie les commandes « network … area … » (masque générique !) de chaque côté et que les interfaces sont actives.\n';
    return o.replace(/\n$/, '');
  }
  function showOspfIf(net, d, full) {
    if (!d.cfg.ospf) return '% OSPF: No router process';
    const IF = net.ospfIfs(d); const nb = net.ospf().nbrs[d.id] || [];
    if (!full) {
      let o = pad('Interface', 10) + pad('PID', 5) + pad('Area', 16) + pad('IP Address/Mask', 20) + pad('Cost', 6) + pad('State', 6) + 'Nbrs F/C\n';
      for (const x of IF) { const k = nb.filter((n) => n.iface === x.i.name); o += pad(shortIf(x.i.name), 10) + pad(d.cfg.ospf.pid, 5) + pad(x.area, 16) + pad(A.n2ip(x.i.ip) + '/' + x.i.len, 20) + pad(x.cost, 6) + pad(x.passive ? 'DOWN' : 'DR', 6) + k.filter((n) => n.state === 'FULL').length + '/' + k.length + '\n'; }
      return IF.length ? o.replace(/\n$/, '') : '↳ Labo : aucune interface ne correspond aux commandes « network ».';
    }
    return IF.map((x) => x.i.name + ' is up, line protocol is up\n  Internet Address ' + A.n2ip(x.i.ip) + '/' + x.i.len + ', Area ' + x.area + '\n  Process ID ' + d.cfg.ospf.pid + ', Router ID ' + A.n2ip(net.ospfRid(d)) + ', Network Type BROADCAST, Cost: ' + x.cost + '\n' + (x.passive ? '  No Hellos (Passive interface)' : '  Timer intervals configured, Hello ' + x.hello + ', Dead ' + x.dead + ', Wait ' + x.dead + ', Retransmit 5') + '\n  Neighbor Count is ' + nb.filter((n) => n.iface === x.i.name && n.state === 'FULL').length).join('\n') || '↳ Labo : aucune interface ne correspond aux commandes « network ».';
  }
  function showProtocols(net, d) {
    const o = d.cfg.ospf;
    if (!o) return '*** IP Routing is NSF aware ***\n\n↳ Labo : aucun protocole de routage dynamique configuré.';
    let s = '*** IP Routing is NSF aware ***\n\nRouting Protocol is "ospf ' + o.pid + '"\n  Router ID ' + A.n2ip(net.ospfRid(d)) + '\n  Number of areas in this router is 1. 1 normal 0 stub 0 nssa\n  Routing for Networks:\n';
    for (const n of o.nets) s += '    ' + n.net + ' ' + n.wild + ' area ' + n.area + '\n';
    const pas = net.ospfIfs(d).filter((x) => x.passive); if (pas.length) s += '  Passive Interface(s):\n' + pas.map((x) => '    ' + x.i.name).join('\n') + '\n';
    s += '  Distance: (default is 110)';
    return s;
  }

  /* ===================== affichages « show » ===================== */
  function pad(s, n) { s = String(s); return s.length >= n ? s + ' ' : s + ' '.repeat(n - s.length); }
  function showVersion(c) {
    const sw = c.d.type === 'switch';
    return (sw ? 'Cisco IOS Software, C2960 Software (C2960-LANBASEK9-M), Version 15.0(2)SE4' : 'Cisco IOS XE Software, Version 16.09.04') +
      '\n(Simulation pédagogique du labo Révision E4 — sous-ensemble des commandes IOS)\n\n' + c.d.cfg.hostname + ' uptime is 1 hour, 2 minutes\n' +
      (sw ? '24 FastEthernet interfaces\n2 Gigabit Ethernet interfaces' : E.TYPES[c.d.type].ports.length + ' Gigabit Ethernet interfaces');
  }
  function fakeHash(s) { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return '$1$' + (h.toString(36) + 'mERr').slice(0, 4) + '$' + (h * 2654435761 >>> 0).toString(36) + (h ^ 0x5bd1e995).toString(36).slice(0, 10); }
  function type7(s) { return Array.from(String(s)).map((ch, i) => ((ch.charCodeAt(0) ^ 'dsfd;kfoA,.iyewrkldJKD'.charCodeAt(i % 22)) & 255).toString(16).padStart(2, '0')).join('').toUpperCase().replace(/^/, '08'); }
  function pw(sec, p) { return sec.pwdEnc ? '7 ' + type7(p) : p; }
  function runningConfig(net, d, isStartup) {
    const c = d.cfg, sec = c.sec, L = [];
    const sw = d.type === 'switch';
    L.push('!', 'version ' + (sw ? '15.0' : '16.9'), (sec.pwdEnc ? '' : 'no ') + 'service password-encryption', '!', 'hostname ' + c.hostname, '!');
    if (sec.enableSecret) L.push('enable secret 5 ' + fakeHash(sec.enableSecret));
    if (sec.enablePassword) L.push('enable password ' + pw(sec, sec.enablePassword));
    if (sec.enableSecret || sec.enablePassword) L.push('!');
    for (const u in sec.users) { const x = sec.users[u]; L.push('username ' + u + (x.priv ? ' privilege ' + x.priv : '') + (x.enc === 'secret' ? ' secret 5 ' + fakeHash(x.secret) : ' password ' + pw(sec, x.secret))); }
    if (Object.keys(sec.users).length) L.push('!');
    if (!sw) {
      for (const [a, b] of c.dhcp.excluded) L.push('ip dhcp excluded-address ' + a + (b !== a ? ' ' + b : ''));
      for (const p in c.dhcp.pools) { const x = c.dhcp.pools[p]; L.push('!', 'ip dhcp pool ' + p); if (x.network) L.push(' network ' + x.network + ' ' + x.mask); if (x.gw) L.push(' default-router ' + x.gw); if (x.dns) L.push(' dns-server ' + x.dns); }
      if (c.dhcp.excluded.length || Object.keys(c.dhcp.pools).length) L.push('!');
    }
    if (sec.domain) L.push('ip domain-name ' + sec.domain);
    if (sec.rsa) L.push('crypto key generate rsa general-keys modulus ' + sec.rsa);
    if (sec.domain || sec.rsa) L.push('!');
    if (sw) {
      const st = c.stp || {}; L.push('spanning-tree mode ' + (st.mode || 'pvst'));
      for (const v of (st.off || [])) L.push('no spanning-tree vlan ' + v);
      for (const v in (st.prio || {})) L.push('spanning-tree vlan ' + v + ' priority ' + st.prio[v]);
      L.push('!');
    } else if (c.ipv6routing) L.push('ipv6 unicast-routing', '!');
    const ports = E.TYPES[d.type].ports;
    const names = Object.keys(c.ifaces || {}).filter((n) => /\./.test(n));
    const all = []; for (const p of ports) { all.push(p); for (const n of names.filter((x) => x.split('.')[0] === p).sort()) all.push(n); }
    for (const n of all) {
      const i = sw ? (c.ifaces[n] || { mode: 'access', access: 1, shutdown: false }) : (c.ifaces[n] || { shutdown: true });
      L.push('interface ' + n);
      if (i.desc) L.push(' description ' + i.desc);
      if (sw) {
        if (i.mode === 'trunk') { if (i.native && i.native !== 1) L.push(' switchport trunk native vlan ' + i.native); if (i.allowed) L.push(' switchport trunk allowed vlan ' + vstr(i.allowed)); L.push(' switchport mode trunk'); }
        else { if (i.access && +i.access !== 1) L.push(' switchport access vlan ' + i.access); if (i.mode === 'access' && i.explicit) L.push(' switchport mode access'); }
        if (i.stpCost) L.push(' spanning-tree cost ' + i.stpCost);
        if (i.stpPrio != null) L.push(' spanning-tree port-priority ' + i.stpPrio);
        if (i.portfast) L.push(' spanning-tree portfast');
        if (i.bpduguard) L.push(' spanning-tree bpduguard enable');
      } else {
        if (i.vlan) L.push(' encapsulation dot1Q ' + i.vlan);
        L.push(i.ip ? ' ip address ' + i.ip + ' ' + i.mask : ' no ip address');
        if (i.ospfArea != null) L.push(' ip ospf ' + ((c.ospf && c.ospf.pid) || 1) + ' area ' + i.ospfArea);
        if (i.ospfCost) L.push(' ip ospf cost ' + i.ospfCost);
        if (i.ospfHello) L.push(' ip ospf hello-interval ' + i.ospfHello);
        if (i.ospfDead) L.push(' ip ospf dead-interval ' + i.ospfDead);
        if (i.ll6) L.push(' ipv6 address ' + i.ll6.toUpperCase() + ' link-local');
        for (const a of (i.ip6 || [])) L.push(' ipv6 address ' + a.toUpperCase());
        if (i.ip6en) L.push(' ipv6 enable');
        for (const h of (i.helpers || [])) L.push(' ip helper-address ' + h);
        if (i.aclIn) L.push(' ip access-group ' + i.aclIn + ' in');
        if (i.aclOut) L.push(' ip access-group ' + i.aclOut + ' out');
        if (i.nat) L.push(' ip nat ' + i.nat);
      }
      if (i.shutdown) L.push(' shutdown');
      L.push('!');
    }
    if (sw) {
      const svis = Object.keys(c.svi || {}); if (svis.indexOf('1') < 0) svis.unshift('1');
      for (const v of svis) { const s = c.svi[v] || { shutdown: true }; L.push('interface Vlan' + v, s.ip ? ' ip address ' + s.ip + ' ' + s.mask : ' no ip address'); if (s.shutdown) L.push(' shutdown'); L.push('!'); }
      if (c.defaultGw) L.push('ip default-gateway ' + c.defaultGw, '!');
    } else {
      for (const st of c.nat.statics) L.push('ip nat inside source static ' + (st.proto ? st.proto + ' ' + st.inside + ' ' + st.lport + ' ' + (st.iface ? 'interface ' + st.iface : st.outside) + ' ' + st.gport : st.inside + ' ' + st.outside));
      for (const p in c.nat.pools) { const x = c.nat.pools[p]; L.push('ip nat pool ' + p + ' ' + x.start + ' ' + x.end + ' netmask ' + x.mask); }
      for (const r of c.nat.rules) L.push('ip nat inside source list ' + r.acl + (r.iface ? ' interface ' + r.iface : ' pool ' + r.pool) + (r.overload ? ' overload' : ''));
      if (c.ospf) {
        const o = c.ospf; L.push('router ospf ' + o.pid);
        if (o.rid) L.push(' router-id ' + o.rid);
        if (o.refBw) L.push(' auto-cost reference-bandwidth ' + o.refBw);
        if (o.passiveDefault) { L.push(' passive-interface default'); for (const x of (o.active || [])) L.push(' no passive-interface ' + x); }
        else for (const x of (o.passive || [])) L.push(' passive-interface ' + x);
        for (const n of o.nets) L.push(' network ' + n.net + ' ' + n.wild + ' area ' + n.area);
        if (o.defOrig) L.push(' default-information originate' + (o.defOrig === 'always' ? ' always' : ''));
        L.push('!');
      }
      for (const r of c.routes) L.push('ip route ' + r.net + ' ' + r.mask + ' ' + (r.via || r.iface) + (r.ad && r.ad !== 1 ? ' ' + r.ad : ''));
      for (const r of (c.routes6 || [])) L.push('ipv6 route ' + r.net.toUpperCase() + ' ' + (r.iface ? r.iface + (r.via ? ' ' + r.via.toUpperCase() : '') : r.via.toUpperCase()));
      L.push('!');
      for (const name in c.acls) {
        const a = c.acls[name];
        if (a.named) { L.push('ip access-list ' + a.type + ' ' + name); for (const r of a.rules) L.push(' ' + (r.remark ? 'remark ' + r.remark : E.aclRuleText(a, r))); }
        else for (const r of a.rules) L.push('access-list ' + name + ' ' + (r.remark ? 'remark ' + r.remark : E.aclRuleText(a, r)));
        L.push('!');
      }
    }
    if (sec.banner) L.push('banner motd ^C' + sec.banner + '^C', '!');
    L.push('line con 0'); if (sec.con.password) L.push(' password ' + pw(sec, sec.con.password)); if (sec.con.login) L.push(' login');
    L.push('!', 'line vty 0 4');
    if (sec.vty.acl) L.push(' access-class ' + sec.vty.acl + ' in');
    if (sec.vty.password) L.push(' password ' + pw(sec, sec.vty.password));
    if (sec.vty.login) L.push(sec.vty.login === 'local' ? ' login local' : ' login');
    if (sec.vty.transport && sec.vty.transport !== 'all') L.push(' transport input ' + sec.vty.transport);
    L.push('!', 'end');
    const body = L.join('\n');
    return (isStartup ? 'Using ' + body.length + ' bytes\n' : 'Current configuration : ' + body.length + ' bytes\n') + body;
  }
  function ifStatus(net, d, n) {
    const phys = n.split('.')[0];
    const ci = (d.cfg.ifaces || {})[n];
    const admin = d.type === 'switch' ? !(ci && ci.shutdown) : !(ci ? ci.shutdown : true) && net.adminUp(d, phys);
    if (!admin) return ['administratively down', 'down'];
    const st = net.portState(d, phys);
    return st.up ? ['up', 'up'] : ['down', 'down'];
  }
  function showIpIntBrief(net, d) {
    let o = pad('Interface', 27) + pad('IP-Address', 16) + 'OK? Method ' + pad('Status', 22) + 'Protocol\n';
    const list = E.TYPES[d.type].ports.slice();
    for (const n of Object.keys(d.cfg.ifaces || {}).filter((x) => /\./.test(x))) list.push(n);
    list.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
    for (const n of list) {
      const ci = (d.cfg.ifaces || {})[n] || {};
      const [s, p] = ifStatus(net, d, n);
      o += pad(n, 27) + pad(ci.ip || 'unassigned', 16) + 'YES ' + pad(ci.ip ? 'manual' : 'unset', 7) + pad(s, 22) + p + '\n';
    }
    if (d.type === 'switch') {
      const svis = Object.keys(d.cfg.svi || {}); if (svis.indexOf('1') < 0) svis.unshift('1');
      for (const v of svis) { const s = d.cfg.svi[v] || { shutdown: true }; const st = s.shutdown ? ['administratively down', 'down'] : ['up', 'up']; o += pad('Vlan' + v, 27) + pad(s.ip || 'unassigned', 16) + 'YES ' + pad(s.ip ? 'manual' : 'unset', 7) + pad(st[0], 22) + st[1] + '\n'; }
    }
    return o.replace(/\n$/, '');
  }
  function showInterfaces(net, d, raw) {
    const list = raw ? [ifName(raw)] : E.TYPES[d.type].ports;
    const out = [];
    for (const n of list) {
      if (!n || (E.TYPES[d.type].ports.indexOf(n.split('.')[0]) < 0)) return '% Invalid input detected';
      const [s, p] = ifStatus(net, d, n); const ci = (d.cfg.ifaces || {})[n] || {};
      out.push(n + ' is ' + s + ', line protocol is ' + p + (s === 'down' && !net.linkAt(d.id, n) ? ' (notconnect)' : '') +
        '\n  Hardware is ' + (/Gigabit/.test(n) ? 'Gigabit Ethernet' : 'Fast Ethernet') + ', address is ' + E.macDot(net.macOfPort(d, n.split('.')[0])) +
        (ci.desc ? '\n  Description: ' + ci.desc : '') + (ci.ip ? '\n  Internet address is ' + ci.ip + '/' + A.maskStr2len(ci.mask) : '') +
        '\n  MTU 1500 bytes, BW ' + (/Gigabit/.test(n) ? '1000000' : '100000') + ' Kbit/sec' + (ci.vlan ? '\n  Encapsulation 802.1Q Virtual LAN, Vlan ID ' + ci.vlan : '\n  Encapsulation ARPA'));
    }
    return out.join('\n');
  }
  function showIntStatus(net, d) {
    let o = pad('Port', 10) + pad('Name', 19) + pad('Status', 13) + pad('Vlan', 11) + 'Duplex  Speed Type\n';
    for (const n of E.TYPES[d.type].ports) {
      const ci = d.cfg.ifaces[n] || { mode: 'access', access: 1 };
      const st = ci.shutdown ? 'disabled' : net.portState(d, n).up ? 'connected' : 'notconnect';
      const vl = ci.mode === 'trunk' ? 'trunk' : String(ci.access || 1);
      const up = st === 'connected';
      o += pad(shortIf(n), 10) + pad((ci.desc || '').slice(0, 17), 19) + pad(st, 13) + pad(vl, 11) + pad(up ? 'a-full' : '  auto', 8) + pad(up ? (/Gi/.test(n) ? 'a-1000' : 'a-100') : '  auto', 6) + (/Gi/.test(n) ? '10/100/1000BaseTX' : '10/100BaseTX') + '\n';
    }
    return o.replace(/\n$/, '');
  }
  function showTrunk(net, d) {
    const tr = E.TYPES[d.type].ports.filter((n) => (d.cfg.ifaces[n] || {}).mode === 'trunk' && net.portState(d, n).up);
    if (!tr.length) return '';
    const vl = Object.keys(d.cfg.vlans).map(Number).sort((a, b) => a - b);
    let o = pad('Port', 12) + pad('Mode', 13) + pad('Encapsulation', 15) + pad('Status', 14) + 'Native vlan\n';
    for (const n of tr) o += pad(shortIf(n), 12) + pad('on', 13) + pad('802.1q', 15) + pad('trunking', 14) + (d.cfg.ifaces[n].native || 1) + '\n';
    o += '\n' + pad('Port', 12) + 'Vlans allowed on trunk\n';
    for (const n of tr) o += pad(shortIf(n), 12) + vstr(d.cfg.ifaces[n].allowed) + '\n';
    o += '\n' + pad('Port', 12) + 'Vlans allowed and active in management domain\n';
    for (const n of tr) { const al = d.cfg.ifaces[n].allowed; o += pad(shortIf(n), 12) + (vstr(vl.filter((v) => !al || al.indexOf(v) >= 0)) || 'none') + '\n'; }
    return o.replace(/\n$/, '');
  }
  function showVlan(net, d) {
    let o = pad('VLAN', 5) + pad('Name', 33) + pad('Status', 10) + 'Ports\n' + '---- -------------------------------- --------- -------------------------------\n';
    const vl = Object.keys(d.cfg.vlans).map(Number).sort((a, b) => a - b);
    for (const v of vl) {
      const ports = E.TYPES[d.type].ports.filter((n) => { const ci = d.cfg.ifaces[n] || { mode: 'access', access: 1 }; return ci.mode !== 'trunk' && +(ci.access || 1) === v; }).map(shortIf);
      const lines = []; for (let i = 0; i < ports.length; i += 4) lines.push(ports.slice(i, i + 4).join(', '));
      o += pad(v, 5) + pad(d.cfg.vlans[v], 33) + pad('active', 10) + (lines[0] || '') + '\n';
      for (const l of lines.slice(1)) o += ' '.repeat(48) + l + '\n';
    }
    o += pad('1002', 5) + pad('fddi-default', 33) + 'act/unsup\n' + pad('1003', 5) + pad('token-ring-default', 33) + 'act/unsup\n' + pad('1004', 5) + pad('fddinet-default', 33) + 'act/unsup\n' + pad('1005', 5) + pad('trnet-default', 33) + 'act/unsup';
    return o;
  }
  function showMac(net, d) {
    const t = net.macTable(d);
    let o = '          Mac Address Table\n-------------------------------------------\n\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n';
    for (const e of t) o += pad('  ' + e.vlan, 8) + pad(E.macDot(e.mac), 18) + pad('DYNAMIC', 12) + shortIf(e.port) + '\n';
    o += 'Total Mac Addresses for this criterion: ' + t.length;
    if (!t.length) o += '\n↳ Labo : la table se remplit quand des trames circulent (faites un ping entre deux PC).';
    return o;
  }
  function showRoute(net, d, only) {
    const r = net.routes(d).filter((x) => !only || x.code[0] === only);
    const def = r.find((x) => x.len === 0);
    let o = 'Codes: L - local, C - connected, S - static, R - RIP, M - mobile, B - BGP\n       D - EIGRP, EX - EIGRP external, O - OSPF, IA - OSPF inter area\n       * - candidate default\n\n';
    o += def ? 'Gateway of last resort is ' + (def.via != null ? A.n2ip(def.via) : 'directly connected') + ' to network 0.0.0.0\n\n' : 'Gateway of last resort is not set\n\n';
    r.sort((a, b) => (a.net - b.net) || (a.len - b.len));
    for (const x of r) {
      const dest = A.n2ip(x.net) + '/' + x.len;
      if (x.code === 'C' || x.code === 'L') o += pad(x.code, 9) + dest + ' is directly connected, ' + x.iface + '\n';
      else o += pad(x.code, 6) + dest + ' [' + x.ad + '/' + (x.metric || 0) + ']' + (x.via != null ? ' via ' + A.n2ip(x.via) + (x.code[0] === 'O' ? ', 00:01:12, ' + x.iface : '') : ' is directly connected, ' + x.iface) + '\n';
    }
    const ignored = (d.cfg.routes || []).filter((x) => !r.some((y) => y.code[0] === 'S' && A.n2ip(y.net) === x.net && y.via === A.ip2n(x.via || '')) && x.via);
    for (const x of ignored) o += '↳ Labo : la route ' + x.net + ' ' + x.mask + ' via ' + x.via + ' n’est pas installée (prochain saut hors des réseaux connectés ou interface down).\n';
    return o.replace(/\n$/, '');
  }
  function showArp(net, d) {
    let o = 'Protocol  Address          Age (min)  Hardware Addr   Type   Interface\n';
    for (const i of net.l3ifaces(d)) o += 'Internet  ' + pad(A.n2ip(i.ip), 17) + pad('-', 11) + pad(E.macDot(i.mac), 16) + pad('ARPA', 7) + i.name + '\n';
    for (const e of net.arpTable(d)) o += 'Internet  ' + pad(A.n2ip(e.ip), 17) + pad('0', 11) + pad(E.macDot(e.mac), 16) + pad('ARPA', 7) + e.iface + '\n';
    return o.replace(/\n$/, '');
  }
  function showAcl(d) {
    const out = [];
    for (const name in d.cfg.acls) {
      const a = d.cfg.acls[name];
      out.push((a.type === 'standard' ? 'Standard' : 'Extended') + ' IP access list ' + name);
      let k = 10;
      for (const r of a.rules) { if (r.remark) continue; out.push('    ' + k + ' ' + E.aclRuleText(a, r).replace(/^(permit|deny) host /, '$1 ') + (r.hits ? ' (' + r.hits + ' match' + (r.hits > 1 ? 'es' : '') + ')' : '')); k += 10; }
    }
    return out.join('\n');
  }
  function showNat(net, d) {
    const t = net.natTable(d);
    let o = pad('Pro', 5) + pad('Inside global', 22) + pad('Inside local', 22) + pad('Outside local', 22) + 'Outside global\n';
    for (const e of t) {
      if (e.static) o += pad('---', 5) + pad(A.n2ip(e.ig), 22) + pad(A.n2ip(e.il), 22) + pad('---', 22) + '---\n';
      else o += pad(e.proto, 5) + pad(A.n2ip(e.ig) + ':' + e.gp, 22) + pad(A.n2ip(e.il) + ':' + e.lp, 22) + pad(A.n2ip(e.ol) + ':' + e.lp, 22) + A.n2ip(e.ol) + ':' + e.gp + '\n';
    }
    for (const st of d.cfg.nat.statics) if (st.proto) { const g = net._staticGlobal(d, st); o += pad(st.proto, 5) + pad((g === null ? '?' : A.n2ip(g)) + ':' + st.gport, 22) + pad(st.inside + ':' + st.lport, 22) + pad('---', 22) + '---\n'; }
    for (const st of d.cfg.nat.statics) if (!st.proto && !t.some((e) => e.static && A.n2ip(e.il) === st.inside)) o += pad('---', 5) + pad(st.outside, 22) + pad(st.inside, 22) + pad('---', 22) + '---\n';
    return o.replace(/\n$/, '');
  }
  function showBinding(net, d) {
    let o = 'Bindings from all pools not associated with VRF:\nIP address          Client-ID/              Lease expiration        Type\n                    Hardware address\n';
    const L = net.rt[d.id].leases;
    for (const mac in L) o += pad(A.n2ip(L[mac]), 20) + pad(E.macDot(mac), 24) + pad('--', 24) + 'Automatic\n';
    return o.replace(/\n$/, '');
  }
  function showPool(d) {
    const out = [];
    for (const p in d.cfg.dhcp.pools) { const x = d.cfg.dhcp.pools[p]; out.push('Pool ' + p + ' :\n Network : ' + (x.network || '-') + ' ' + (x.mask || '') + '\n Default router : ' + (x.gw || '-') + '\n DNS server : ' + (x.dns || '-')); }
    return out.join('\n') || '% Aucun pool DHCP';
  }
  function showCdp(net, d) {
    let o = 'Capability Codes: R - Router, T - Trans Bridge, B - Source Route Bridge\n                  S - Switch, H - Host, I - IGMP, r - Repeater, P - Phone\n\n' + pad('Device ID', 16) + pad('Local Intrfce', 16) + pad('Holdtme', 11) + pad('Capability', 13) + pad('Platform', 12) + 'Port ID\n';
    for (const p of E.TYPES[d.type].ports) {
      const ln = net.linkAt(d.id, p); if (!ln || !net.portState(d, p).up) continue;
      const n = net.dev(ln.peer.dev); if (!E.TYPES[n.type].cli) continue;
      o += pad(n.cfg.hostname, 16) + pad(shortIf(p), 16) + pad('150', 11) + pad(n.type === 'switch' ? 'S I' : 'R B S I', 13) + pad(n.type === 'switch' ? '2960' : 'ISR4321', 12) + shortIf(ln.peer.port) + '\n';
    }
    return o.replace(/\n$/, '');
  }

  /* ===================== interpréteur ===================== */
  const MODECH = { user: 'U', priv: 'P', config: 'C', if: 'I', subif: 'S', range: 'R', vlan: 'V', line: 'L', std: 'N', ext: 'N', dhcp: 'D', ospf: 'O' };
  function tokenize(line) {
    const t = line.trim().split(/\s+/).filter(Boolean);
    // « gi 0/1 » → « gi0/1 » (et « vlan 10 » après « interface »)
    const out = [];
    for (let i = 0; i < t.length; i++) {
      const w = t[i], nx = t[i + 1];
      if (nx && /^\d+(\/\d+)*(\.\d+)?$/.test(nx) && /^[a-zA-Z]+$/.test(w)) {
        const lw = w.toLowerCase(); const prev = (out[out.length - 1] || '').toLowerCase();
        const isPhys = ['fastethernet', 'gigabitethernet', 'ethernet'].some((k) => k.startsWith(lw)) && lw.length >= 1 && !['e', 'en', 'end'].includes(lw);
        const isVlanIf = 'vlan'.startsWith(lw) && lw.length >= 1 && 'interface'.startsWith(prev) && prev.length >= 2;
        if ((isPhys && /\//.test(nx)) || isVlanIf) { out.push(w + nx); i++; continue; }
      }
      out.push(w);
    }
    return out;
  }
  // correspondance d'une ligne avec la table ; renvoie {cmd, args} ou {error, pos}
  function match(cands, toks) {
    let live = cands.map((c) => ({ c, args: [] }));
    for (let i = 0; i < toks.length; i++) {
      const tk = toks[i], lt = tk.toLowerCase();
      const next = [];
      const lits = new Set();
      let exact = null;
      for (const L of live) {
        const p = L.c.pat[i];
        if (p == null) continue;
        if (p[0] === '<') {
          const ty = PARAM[p.slice(1, -1)];
          if (ty.rest) { next.push({ c: L.c, args: L.args.concat([toks.slice(i).join(' ')]), done: true }); continue; }
          if (ty.ok(tk)) next.push({ c: L.c, args: L.args.concat([tk]) });
        } else if (p.toLowerCase().startsWith(lt)) {
          lits.add(p.toLowerCase()); if (p.toLowerCase() === lt) exact = lt;
          next.push({ c: L.c, args: L.args, lit: p.toLowerCase() });
        }
      }
      if (!next.length) return { error: 'invalid', pos: i };
      // ambiguïté entre mots-clés
      let kept = next;
      if (lits.size > 1) {
        if (exact) kept = next.filter((n) => !n.lit || n.lit === exact);
        else if (!next.some((n) => !n.lit)) return { error: 'ambiguous', pos: i, word: tk };
        else kept = next.filter((n) => !n.lit);
      }
      const done = kept.find((n) => n.done);
      if (done) return { cmd: done.c, args: done.args };
      live = kept;
    }
    const full = live.filter((L) => L.c.pat.length === toks.length);
    if (full.length) {
      // préférer la commande ayant le plus de mots-clés exacts
      return { cmd: full[0].c, args: full[0].args };
    }
    const rest = live.filter((L) => L.c.pat[toks.length] && PARAM[(L.c.pat[toks.length] || '').slice(1, -1)] && PARAM[L.c.pat[toks.length].slice(1, -1)].rest && L.c.pat.length === toks.length + 1);
    if (rest.length && false) return { cmd: rest[0].c, args: rest[0].args.concat(['']) };
    return { error: 'incomplete' };
  }

  class Console {
    constructor(net, devId, onChange) {
      this.net = net; this.devId = devId; this.mode = 'user'; this.ctx = {}; this.history = []; this.awaiting = null; this.onChange = onChange || (() => {});
    }
    get d() { return this.net.dev(this.devId); }
    prompt() { return this.d.cfg.hostname + SUFFIX[this.mode]; }
    cands() {
      const m = MODECH[this.mode]; const t = this.d.type;
      return CMDS.filter((c) => c.modes.indexOf(m) >= 0 && (!c.dev || c.dev.indexOf(t) >= 0) && !(t === 'firewall' && false));
    }
    banner() { const b = this.d.cfg.sec.banner; return (b ? b + '\n\n' : '') + '\nPress RETURN to get started.\n'; }
    // exécute une ligne saisie ; renvoie le texte à afficher
    exec(line) {
      if (this.awaiting) return this._answer(line);
      const raw = String(line || '');
      if (!raw.trim()) return '';
      if (/^\s*!/.test(raw)) return '';
      this.history.push(raw.trim()); if (this.history.length > 100) this.history.shift();
      const out = this.execOne(raw, false);
      this.onChange(this);
      return out;
    }
    execOne(raw, viaDo) {
      // filtre de sortie IOS : « show … | include X », « | exclude X », « | begin X »
      const pipe = raw.match(/^(.*?)\s+\|\s*(i|in|inc|incl|include|e|ex|exc|exclude|b|be|beg|begin)\s+(.+)$/i);
      if (pipe) {
        const out = this.execOne(pipe[1], viaDo); const kind = pipe[2][0].toLowerCase(); let re;
        try { re = new RegExp(pipe[3].trim(), 'i'); } catch (e) { return '% Invalid regular expression'; }
        const lines = out.split('\n');
        if (kind === 'i') return lines.filter((l) => re.test(l)).join('\n');
        if (kind === 'e') return lines.filter((l) => !re.test(l)).join('\n');
        const k = lines.findIndex((l) => re.test(l)); return k < 0 ? '' : lines.slice(k).join('\n');
      }
      const toks = tokenize(raw);
      if (!toks.length) return '';
      // « no » devant une commande qui n'a pas de forme « no » : accepter silencieusement les formes connues
      let r = match(this.cands(), toks);
      // comme IOS : depuis un sous-mode, une commande globale fait remonter en (config)
      if (r.error && ['if', 'subif', 'range', 'vlan', 'line', 'std', 'ext', 'dhcp', 'ospf'].indexOf(this.mode) >= 0) {
        const t = this.d.type;
        const g = match(CMDS.filter((c) => c.modes.indexOf('C') >= 0 && (!c.dev || c.dev.indexOf(t) >= 0)), toks);
        if (!g.error) { this.mode = 'config'; this.ctx = {}; r = g; }
      }
      if (r.error) return this._err(r, raw, toks, viaDo);
      try {
        const wasCfg = 'UP'.indexOf(MODECH[this.mode]) < 0;
        const out = r.cmd.fn(this, r.args);
        if ((wasCfg && r.cmd.pat[0] !== 'do') || r.cmd.pat[0] === 'reload') this.net.invalidate();
        return out == null ? '' : String(out);
      } catch (e) { return '% Erreur interne du simulateur : ' + e.message; }
    }
    _err(r, raw, toks, viaDo) {
      if (r.error === 'incomplete') return '% Incomplete command.';
      if (r.error === 'ambiguous') return '% Ambiguous command:  "' + raw.trim() + '"';
      // position du caret sous le mot fautif
      let pos = 0; const s = raw;
      let idx = 0; let k = 0;
      for (const t of s.trim().split(/\s+/)) {
        const at = s.indexOf(t, idx);
        if (k === r.pos) { pos = at; break; }
        idx = at + t.length; k++;
      }
      if (this.mode === 'user' || this.mode === 'priv') {
        if (toks.length === 1 && r.pos === 0) return 'Translating "' + toks[0] + '"...domain server (255.255.255.255)\n% Unknown command or computer name, or unable to find computer address';
      }
      const caret = ' '.repeat((viaDo ? 0 : this.prompt().length) + pos) + '^';
      return caret + '\n% Invalid input detected at \'^\' marker.';
    }
    _answer(line) {
      const a = this.awaiting;
      if (a.kind === 'enable') {
        const sec = this.d.cfg.sec;
        const ok = sec.enableSecret ? line === sec.enableSecret : line === sec.enablePassword;
        if (ok) { this.awaiting = null; this.mode = 'priv'; return ''; }
        a.tries++;
        if (a.tries >= 3) { this.awaiting = null; return '% Bad secrets'; }
        return 'Password: ';
      }
      this.awaiting = null; return '';
    }
    // aide « ? »
    help(line) {
      const endsSpace = /\s$/.test(line) || line === '';
      const toks = tokenize(line);
      const cands = this.cands();
      const done = endsSpace ? toks : toks.slice(0, -1);
      const partial = endsSpace ? '' : (toks[toks.length - 1] || '').toLowerCase();
      const opts = new Map();
      for (const c of cands) {
        if (c.pat.length < done.length) continue;
        let ok = true;
        for (let i = 0; i < done.length; i++) {
          const p = c.pat[i];
          if (p[0] === '<') { const ty = PARAM[p.slice(1, -1)]; if (ty.rest) { ok = 'rest'; break; } if (!ty.ok(done[i])) { ok = false; break; } }
          else if (!p.toLowerCase().startsWith(done[i].toLowerCase())) { ok = false; break; }
        }
        if (!ok || ok === 'rest') continue;
        const p = c.pat[done.length];
        if (p == null) { opts.set('<cr>', ''); continue; }
        if (p[0] === '<') { const ty = PARAM[p.slice(1, -1)]; if (!partial) opts.set(ty.help, ''); }
        else if (p.toLowerCase().startsWith(partial)) opts.set(p, HELP[p] || '');
      }
      if (!opts.size) return '% Unrecognized command';
      const keys = [...opts.keys()].sort((a, b) => (a === '<cr>') - (b === '<cr>') || a.localeCompare(b));
      if (!endsSpace) return keys.filter((k) => k !== '<cr>').join('  ');
      return keys.map((k) => '  ' + pad(k, 22) + (opts.get(k) || '')).join('\n');
    }
    // complétion Tab : renvoie la ligne complétée (ou la même)
    complete(line) {
      if (/\s$/.test(line) || !line.trim()) return line;
      const toks = line.trim().split(/\s+/);
      const last = toks[toks.length - 1].toLowerCase();
      const before = toks.slice(0, -1);
      const words = new Set();
      for (const c of this.cands()) {
        let ok = true;
        for (let i = 0; i < before.length; i++) {
          const p = c.pat[i]; if (p == null) { ok = false; break; }
          if (p[0] === '<') { if (!PARAM[p.slice(1, -1)].ok(before[i])) { ok = false; break; } }
          else if (!p.toLowerCase().startsWith(before[i].toLowerCase())) { ok = false; break; }
        }
        const p = ok && c.pat[before.length];
        if (p && p[0] !== '<' && p.toLowerCase().startsWith(last)) words.add(p);
      }
      if (words.size !== 1) return line;
      const w = [...words][0];
      return line.replace(/\S+$/, w) + ' ';
    }
  }

  return { Console, runningConfig, parseAclRule, vlist, vstr, tokenize, CMDS, SUFFIX };
});
