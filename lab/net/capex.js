/* =====================================================================
   Exercices d'analyse de trames, auto-corrigés.
   Chaque exercice construit un petit réseau, pose une sonde, lance du
   trafic (ping, DHCP, curl, mbpoll…) puis pose des questions sur la
   capture. Les réponses attendues sont CALCULÉES à partir de la capture
   (jamais écrites en dur) : le correcteur reste juste même si le moteur évolue.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./addr.js'), require('./engine.js'), require('./cli.js'), require('./pcap.js'), require('./labs.js'));
  else root.NetCapEx = f(root.NetAddr, root.NetEngine, root.NetCLI, root.NetPcap, root.NetLabs);
})(this, function (A, E, CLI, P, LABS) {
  'use strict';
  const NIC = 'FastEthernet0', FA = (n) => 'FastEthernet0/' + n, G = (n) => 'GigabitEthernet0/' + n;

  /* ---------------- petits outils de construction ---------------- */
  function net(devs, links, cfg) {
    const n = new E.Net({ devices: [], links: [] });
    for (const [t, name, x, y] of devs) n.addDevice(t, { name, x, y });
    for (const [a, pa, b, pb] of links) n.connect(a, pa, b, pb);
    for (const name in (cfg || {})) {
      const c = cfg[name], d = n.dev(name);
      if (typeof c === 'string') { const con = new CLI.Console(n, d.id); for (const l of c.split('\n').map((x) => x.trim()).filter(Boolean)) con.exec(l); }
      else for (const k in c) { if (k === 'services') Object.assign(d.cfg.services, c.services); else d.cfg[k] = c[k]; }
    }
    n.invalidate();
    return n;
  }
  const host = (ip, mask, gw, extra) => Object.assign({ ip, mask: mask || '255.255.255.0', gw: gw || '', dhcp: false }, extra || {});
  function probe(n, a, b) {                      // sonde sur le câble entre deux équipements
    const da = n.dev(a), db = n.dev(b);
    const l = n.links.find((x) => (x.a.dev === da.id && x.b.dev === db.id) || (x.a.dev === db.id && x.b.dev === da.id));
    n.setProbe(l.id, true); return l.id;
  }
  // accès aux lignes de la capture
  const has = (r, f) => P.fieldVals(r, f) || [];
  const tcpF = (r, fl) => !!(r.frame.ip && r.frame.ip.tcp) && P.tcpFlagText(P.tcpFlagBits(r.frame.ip.tcp.flags)) === fl;
  const numbers = (rows) => rows.map((r) => r.no);

  /* ---------------- catalogue ---------------- */
  const LIST = [
    {
      id: 'arp', lvl: 1, tags: ['ARP', 'Ethernet'], title: 'Résolution ARP avant un ping',
      brief: 'PC1 (192.168.1.10) envoie un ping à PC2 (192.168.1.20), sur le même switch. La sonde est posée sur le câble de PC1. Observe ce qui se passe **avant** le premier ping.',
      build() {
        const n = net([['pc', 'PC1', 120, 260], ['switch', 'SW1', 330, 140], ['pc', 'PC2', 540, 260]], [['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)]], { PC1: host('192.168.1.10'), PC2: host('192.168.1.20') });
        probe(n, 'PC1', 'SW1'); n.ping('PC1', '192.168.1.20', 2); return n;
      },
      qs: [
        { q: 'Numéro de la trame de **requête ARP** ?', kind: 'frames', answer: (R) => [R.find((r) => r.proto === 'ARP' && has(r, 'arp.opcode')[0] === 1).no], hint: 'Colonne Protocole = ARP, Info « Who has … ? »' },
        { q: 'Adresse **MAC de PC2** (lue dans la réponse ARP) ?', kind: 'mac', answer: (R) => R.find((r) => r.proto === 'ARP' && has(r, 'arp.opcode')[0] === 2).frame.arp.sha, hint: 'Déplie la couche ARP de la réponse : « MAC de l’émetteur ».' },
        { q: 'Pourquoi la requête ARP part-elle vers ff:ff:ff:ff:ff:ff ?', kind: 'choice', options: ['Parce que PC1 ne connaît pas encore la MAC de PC2 : il demande à tout le réseau local', 'Parce que le switch l’exige pour apprendre les adresses', 'Parce que PC2 est dans un autre réseau IP', 'Parce que le ping utilise toujours la diffusion'], answer: () => 0 },
      ],
      explain: 'Avant d’envoyer un paquet IP sur Ethernet, il faut l’adresse MAC de la destination. ARP la demande en diffusion (« Who has 192.168.1.20 ? »), seul PC2 répond en unicast. Le second ping ne déclenche plus d’ARP : la réponse est en cache (arp -a).',
    },
    {
      id: 'ttl', lvl: 2, tags: ['ICMP', 'routage', 'TTL'], title: 'Compter les routeurs grâce au TTL',
      brief: 'PC1 (192.168.1.10) pingue PC2 (192.168.3.10) à travers deux routeurs. La sonde est posée sur le câble **de PC2**.',
      build() {
        const n = net([['pc', 'PC1', 60, 260], ['router', 'R1', 220, 140], ['router', 'R2', 420, 140], ['pc', 'PC2', 580, 260]],
          [['PC1', NIC, 'R1', G(0)], ['R1', G(1), 'R2', G(1)], ['R2', G(0), 'PC2', NIC]],
          { PC1: host('192.168.1.10', '', '192.168.1.1'), PC2: host('192.168.3.10', '', '192.168.3.1'),
            R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.1 255.255.255.252\nno shut\nip route 192.168.3.0 255.255.255.0 10.0.0.2',
            R2: 'en\nconf t\nint g0/0\nip add 192.168.3.1 255.255.255.0\nno shut\nint g0/1\nip add 10.0.0.2 255.255.255.252\nno shut\nip route 192.168.1.0 255.255.255.0 10.0.0.1' });
        probe(n, 'R2', 'PC2'); n.ping('PC1', '192.168.3.10', 2); return n;
      },
      qs: [
        { q: 'Valeur du **TTL** du premier « Echo (ping) request » reçu par PC2 ?', kind: 'number', answer: (R) => R.find((r) => has(r, 'icmp.type')[0] === 8).frame.ip.ttl, hint: 'Déplie la couche IPv4 : champ « Durée de vie (TTL) ».' },
        { q: 'Sachant que Windows envoie ses paquets avec un TTL de 128, combien de **routeurs** le ping a-t-il traversés ?', kind: 'number', answer: (R) => 128 - R.find((r) => has(r, 'icmp.type')[0] === 8).frame.ip.ttl },
        { q: 'Quelle **adresse MAC source** porte l’Echo request reçu par PC2 ?', kind: 'choice', options: ['Celle de PC1', 'Celle de l’interface Gi0/0 de R2', 'Celle de l’interface Gi0/1 de R1', 'ff:ff:ff:ff:ff:ff'], answer: () => 1, hint: 'Chaque routeur réécrit l’en-tête Ethernet ; l’en-tête IP, lui, garde les adresses de bout en bout.' },
      ],
      explain: 'Chaque routeur décrémente le TTL de 1 : 128 − 126 = 2 routeurs. Les adresses IP source et destination ne changent pas, mais l’en-tête Ethernet est refait à chaque saut (MAC source = interface de sortie du dernier routeur).',
    },
    {
      id: 'tcp-3way', lvl: 1, tags: ['TCP', 'HTTP'], title: 'Retrouver la poignée de main TCP',
      brief: 'PC1 ouvre la page web du serveur 192.168.1.20 avec [[curl http://192.168.1.20/]]. La sonde est sur le câble de PC1.',
      build() {
        const n = net([['pc', 'PC1', 120, 260], ['switch', 'SW1', 330, 140], ['server', 'WEB', 540, 260]], [['PC1', NIC, 'SW1', FA(1)], ['WEB', NIC, 'SW1', FA(2)]],
          { PC1: host('192.168.1.10'), WEB: host('192.168.1.20', '', '', { services: { http: true } }) });
        probe(n, 'PC1', 'SW1'); n.session('PC1', '192.168.1.20', 80, { http: { method: 'GET', path: '/', host: '192.168.1.20' } }); return n;
      },
      qs: [
        { q: 'Numéros des **3 trames** de la poignée de main, dans l’ordre (ex. : 3, 4, 5) ?', kind: 'frames', answer: (R) => { const s = R.find((r) => tcpF(r, 'SYN')), sa = R.find((r) => tcpF(r, 'SYN, ACK')); const a = R.find((r) => r.no > sa.no && tcpF(r, 'ACK')); return [s.no, sa.no, a.no]; }, hint: 'SYN, puis SYN-ACK, puis ACK.' },
        { q: 'Port **source** choisi par le client ?', kind: 'number', answer: (R) => R.find((r) => tcpF(r, 'SYN')).frame.ip.tcp.sport, hint: 'C’est un port « éphémère » (49152 et plus) tiré par le système.' },
        { q: 'Écris un **filtre d’affichage** qui ne montre que les segments ayant le drapeau SYN (SYN et SYN-ACK).', kind: 'filter', answer: (R) => numbers(R.filter((r) => has(r, 'tcp.flags.syn')[0] === 1)), hint: 'Le champ s’appelle tcp.flags.syn.' },
        { q: 'Quel code de réponse HTTP le serveur renvoie-t-il ?', kind: 'number', answer: (R) => has(R.find((r) => has(r, 'http.response.code').length), 'http.response.code')[0] },
      ],
      explain: 'TCP établit la connexion en 3 temps (SYN, SYN-ACK, ACK) avant tout échange de données. Les numéros de séquence relatifs repartent de 0 ; l’ACK du client vaut Seq du serveur + 1.',
    },
    {
      id: 'dhcp-dora', lvl: 2, tags: ['DHCP', 'UDP'], title: 'L’échange DHCP « DORA »',
      brief: 'PC1 est en DHCP. Le routeur R1 est serveur DHCP pour 192.168.10.0/24 (les 10 premières adresses sont exclues). La sonde est sur le câble de PC1 ; PC1 fait [[ipconfig /renew]].',
      build() {
        const n = net([['pc', 'PC1', 120, 260], ['switch', 'SW1', 330, 260], ['router', 'R1', 330, 90]], [['PC1', NIC, 'SW1', FA(1)], ['R1', G(0), 'SW1', G(1)]],
          { PC1: { dhcp: true },
            R1: 'en\nconf t\nint g0/0\nip add 192.168.10.1 255.255.255.0\nno shut\nip dhcp excluded-address 192.168.10.1 192.168.10.10\nip dhcp pool LAN\nnetwork 192.168.10.0 255.255.255.0\ndefault-router 192.168.10.1\ndns-server 8.8.8.8' });
        probe(n, 'PC1', 'SW1'); n.dhcp('PC1'); return n;
      },
      qs: [
        { q: 'Numéros des trames **Discover, Offer, Request, ACK**, dans cet ordre ?', kind: 'frames', answer: (R) => [1, 2, 3, 5].map((t) => R.find((r) => has(r, 'dhcp.option.dhcp')[0] === t).no), hint: 'Filtre « dhcp », puis lis l’option 53 de chaque trame.' },
        { q: 'Adresse IP **attribuée** à PC1 (champ « Votre adresse IP ») ?', kind: 'ip', answer: (R) => A.n2ip(R.find((r) => has(r, 'dhcp.option.dhcp')[0] === 5).frame.ip.udp.dhcp.yiaddr) },
        { q: 'Adresse IP **source** du Discover envoyé par PC1 ?', kind: 'ip', answer: (R) => A.n2ip(R.find((r) => has(r, 'dhcp.option.dhcp')[0] === 1).frame.ip.src), hint: 'Le client n’a pas encore d’adresse…' },
        { q: 'Port **UDP** de destination du Discover ?', kind: 'number', answer: (R) => R.find((r) => has(r, 'dhcp.option.dhcp')[0] === 1).frame.ip.udp.dport },
      ],
      explain: 'DORA : Discover (le client cherche un serveur, en diffusion, depuis 0.0.0.0), Offer (proposition), Request (le client accepte), ACK (bail confirmé). Le client utilise le port UDP 68, le serveur le port 67.',
    },
    {
      id: 'ping-gw', lvl: 2, tags: ['dépannage', 'ARP', 'passerelle'], title: 'Pourquoi le ping échoue ? (1)',
      brief: 'PC1 (192.168.1.10/24) n’arrive pas à pinguer le serveur 192.168.2.10. La sonde est sur le câble de PC1. Analyse la capture.',
      build() {
        const n = net([['pc', 'PC1', 100, 260], ['switch', 'SW1', 280, 260], ['router', 'R1', 420, 120], ['server', 'SRV', 600, 260]], [['PC1', NIC, 'SW1', FA(1)], ['R1', G(0), 'SW1', G(1)], ['R1', G(1), 'SRV', NIC]],
          { PC1: host('192.168.1.10', '', '192.168.1.254'), SRV: host('192.168.2.10', '', '192.168.2.1'),
            R1: 'en\nconf t\nint g0/0\nip add 192.168.1.1 255.255.255.0\nno shut\nint g0/1\nip add 192.168.2.1 255.255.255.0\nno shut' });
        probe(n, 'PC1', 'SW1'); n.ping('PC1', '192.168.2.10', 3); return n;
      },
      qs: [
        { q: 'Quelle adresse IP PC1 cherche-t-il à joindre **en ARP** ?', kind: 'ip', answer: (R) => A.n2ip(R.find((r) => r.proto === 'ARP').frame.arp.tpa) },
        { q: 'D’après la capture, quelle est la cause de la panne ?', kind: 'choice', options: ['La passerelle par défaut de PC1 (192.168.1.254) n’existe pas : la requête ARP reste sans réponse', 'Le serveur 192.168.2.10 est éteint', 'Une ACL du routeur bloque l’ICMP', 'Le câble de PC1 est débranché'], answer: () => 0, hint: 'Y a-t-il un seul paquet ICMP dans la capture ?' },
        { q: 'Combien de trames ICMP apparaissent dans la capture ?', kind: 'number', answer: (R) => R.filter((r) => r.proto === 'ICMP').length },
      ],
      explain: 'Pour joindre un autre réseau, PC1 envoie à sa passerelle : il doit d’abord trouver sa MAC en ARP. Ici la passerelle configurée (.254) n’existe pas, l’ARP reste sans réponse et aucun paquet ICMP ne part. La bonne passerelle est 192.168.1.1.',
    },
    {
      id: 'ping-vlan', lvl: 3, tags: ['dépannage', 'VLAN', 'ARP'], title: 'Pourquoi le ping échoue ? (2)',
      brief: 'PC1 (192.168.5.10) et PC2 (192.168.5.20) sont dans le même réseau IP, sur le même switch, mais ne se pinguent pas. Deux sondes : une sur le câble de PC1, une sur celui de PC2.',
      build() {
        const n = net([['pc', 'PC1', 120, 260], ['switch', 'SW1', 330, 140], ['pc', 'PC2', 540, 260]], [['PC1', NIC, 'SW1', FA(1)], ['PC2', NIC, 'SW1', FA(2)]],
          { PC1: host('192.168.5.10'), PC2: host('192.168.5.20'), SW1: 'en\nconf t\nvlan 10\nvlan 20\nint fa0/1\nswitchport mode access\nswitchport access vlan 10\nint fa0/2\nswitchport mode access\nswitchport access vlan 20' });
        probe(n, 'PC1', 'SW1'); probe(n, 'PC2', 'SW1'); n.ping('PC1', '192.168.5.20', 2); return n;
      },
      qs: [
        { q: 'Combien de trames ont été capturées **sur le câble de PC2** ?', kind: 'number', answer: (R, n) => R.filter((r) => r.link === n.links.find((l) => l.a.dev === n.dev('PC2').id || l.b.dev === n.dev('PC2').id).id).length, hint: 'Ajoute une colonne mentale « câble » : la liste indique de quel câble vient chaque trame.' },
        { q: 'Cause la plus probable ?', kind: 'choice', options: ['Les deux ports du switch sont dans des VLAN différents : la diffusion ARP de PC1 n’atteint pas PC2', 'PC2 a un pare-feu qui bloque le ping', 'Le masque de PC1 est faux', 'Il manque une route sur le switch'], answer: () => 0 },
      ],
      explain: 'Un VLAN est un domaine de diffusion : la requête ARP de PC1 (VLAN 10) n’est jamais recopiée vers le port de PC2 (VLAN 20). La sonde de PC2 ne voit rien. Il faut mettre les deux ports dans le même VLAN (ou router entre VLAN avec des réseaux IP différents).',
    },
    {
      id: 'dns-http', lvl: 2, tags: ['DNS', 'HTTP', 'UDP', 'TCP'], title: 'Du nom de domaine à la page web',
      brief: 'PC1 tape [[curl http://intranet.lab/]]. Le serveur 192.168.1.53 est le DNS du réseau ; le site est hébergé par le serveur web. La sonde est sur le câble de PC1.',
      build() {
        const n = net([['pc', 'PC1', 100, 260], ['switch', 'SW1', 320, 140], ['server', 'DNS', 540, 80], ['server', 'WEB', 540, 300]], [['PC1', NIC, 'SW1', FA(1)], ['DNS', NIC, 'SW1', FA(2)], ['WEB', NIC, 'SW1', FA(3)]],
          { PC1: host('192.168.1.10', '', '', { dns: '192.168.1.53' }), DNS: host('192.168.1.53', '', '', { services: { dns: true }, dnsRecords: [{ name: 'intranet.lab', ip: '192.168.1.80' }] }), WEB: host('192.168.1.80', '', '', { services: { http: true } }) });
        probe(n, 'PC1', 'SW1');
        const r = n.resolve('PC1', 'intranet.lab'); n.session('PC1', A.n2ip(r.ip), 80, { http: { method: 'GET', path: '/', host: 'intranet.lab' } }); return n;
      },
      qs: [
        { q: 'Adresse IP renvoyée par le DNS pour intranet.lab ?', kind: 'ip', answer: (R) => R.find((r) => r.proto === 'DNS' && r.frame.ip.udp.sport === 53).frame.ip.udp.dns.a },
        { q: 'Protocole de **transport** utilisé par la requête DNS ?', kind: 'choice', options: ['UDP, port 53', 'TCP, port 53', 'UDP, port 67', 'TCP, port 80'], answer: () => 0 },
        { q: 'Numéro de la trame contenant la requête **GET** ?', kind: 'frames', answer: (R) => [R.find((r) => has(r, 'http.request.method').length).no] },
        { q: 'Écris un filtre qui n’affiche que le trafic **DNS et HTTP**.', kind: 'filter', answer: (R) => numbers(R.filter((r) => r.proto === 'DNS' || r.proto === 'HTTP')), hint: 'Deux protocoles reliés par « || » (ou « or »).' },
      ],
      explain: 'Le navigateur résout d’abord le nom (DNS sur UDP 53), puis ouvre une connexion TCP vers l’adresse obtenue (port 80) et envoie la requête HTTP GET.',
    },
    {
      id: 'modbus', lvl: 2, tags: ['Modbus TCP', 'OT'], title: 'Lire une trame Modbus TCP',
      brief: 'La supervision (PC SCADA) interroge l’automate 192.168.50.20 avec [[mbpoll -a 1 -r 1 -c 3 192.168.50.20]] (3 registres de maintien à partir du registre 1). La sonde est sur le câble de la supervision.',
      build() {
        const n = net([['pc', 'SCADA', 120, 260], ['switch', 'SW-OT', 330, 140], ['server', 'API', 540, 260]], [['SCADA', NIC, 'SW-OT', FA(1)], ['API', NIC, 'SW-OT', FA(2)]],
          { SCADA: host('192.168.50.10'), API: host('192.168.50.20', '', '', { services: { modbus: true }, modbus: { unit: 1, hr: [230, 1015, 475, 0, 12, 0, 0, 0, 0, 0], ir: [0, 0, 0, 0], coils: [0, 0, 0, 0] } }) });
        probe(n, 'SCADA', 'SW-OT'); n.session('SCADA', '192.168.50.20', 502, { modbus: { tid: 1, unit: 1, fc: 3, addr: 0, qty: 3 } }); return n;
      },
      qs: [
        { q: 'Port TCP utilisé par Modbus TCP ?', kind: 'number', answer: (R) => R.find((r) => r.proto === 'Modbus/TCP').frame.ip.tcp.dport },
        { q: 'Code fonction de la requête ?', kind: 'number', answer: (R) => has(R.find((r) => r.proto === 'Modbus/TCP'), 'modbus.func_code')[0] },
        { q: 'Valeur du **2e registre** renvoyé par l’automate ?', kind: 'number', answer: (R) => R.find((r) => r.proto === 'Modbus/TCP' && r.frame.ip.tcp.data.modbus.reply).frame.ip.tcp.data.modbus.values[1] },
        { q: 'Que vaut le champ « Longueur » de l’en-tête MBAP de la **réponse** ?', kind: 'number', answer: (R) => { const m = R.find((r) => r.proto === 'Modbus/TCP' && r.frame.ip.tcp.data.modbus.reply).frame.ip.tcp.data.modbus; return E.modbusADU(m, true).length - 6; }, hint: 'Longueur = identifiant d’unité (1) + code fonction (1) + nombre d’octets (1) + données (2 par registre).' },
      ],
      explain: 'Modbus TCP encapsule la trame Modbus dans TCP (port 502) avec un en-tête MBAP de 7 octets : identifiant de transaction, protocole (0), longueur, unité. La fonction 3 lit des registres de maintien ; chaque registre fait 2 octets.',
    },
    {
      id: 'vlan-trunk', lvl: 2, tags: ['VLAN', '802.1Q', 'routage inter-VLAN'], title: 'Étiquettes 802.1Q sur un trunk',
      brief: 'Routage inter-VLAN « router-on-a-stick » : PC1 (VLAN 10) pingue PC2 (VLAN 20). La sonde est sur le **trunk** entre le switch et le routeur.',
      build() {
        const lab = LABS.LABS.find((l) => l.id === 'inter-vlan');
        const n = LABS.build(lab); LABS.solve(lab, n); n.clearCapture();
        const pcs = n.devices.filter((d) => d.type === 'pc');
        const trunk = n.links.find((l) => n.dev(l.a.dev).type === 'router' || n.dev(l.b.dev).type === 'router');
        n.setProbe(trunk.id, true); n.ping(pcs[0].name, pcs[1].cfg.ip, 1); return n;
      },
      qs: [
        { q: 'Numéro de VLAN (VLAN ID) de la première requête ICMP vue sur le trunk ?', kind: 'number', answer: (R) => R.find((r) => has(r, 'icmp.type')[0] === 8).frame.vlan },
        { q: 'Combien de fois la **même** requête ICMP traverse-t-elle le trunk ?', kind: 'number', answer: (R) => R.filter((r) => has(r, 'icmp.type')[0] === 8).length, hint: 'Elle monte vers le routeur dans un VLAN, puis redescend dans l’autre.' },
        { q: 'Écris un filtre qui n’affiche que les trames du **VLAN 20**.', kind: 'filter', answer: (R) => numbers(R.filter((r) => r.frame.vlan === 20)) },
        { q: 'Combien d’octets l’étiquette 802.1Q ajoute-t-elle à la trame ?', kind: 'number', answer: () => 4 },
      ],
      explain: 'Sur un trunk, chaque trame porte une étiquette 802.1Q de 4 octets (TPID 0x8100 + VLAN ID). Le routeur reçoit la requête dans le VLAN 10 (sous-interface .10) et la renvoie dans le VLAN 20 : elle traverse donc deux fois le même câble.',
    },
    {
      id: 'pat', lvl: 3, tags: ['NAT', 'PAT', 'Internet'], title: 'Ce que voit Internet derrière le NAT',
      brief: 'Le réseau du lab « Accès Internet avec PAT » est configuré. Un PC du LAN pingue 8.8.8.8. La sonde est posée sur le câble **entre le routeur et Internet**.',
      build() {
        const lab = LABS.LABS.find((l) => l.id === 'pat');
        const n = LABS.build(lab); LABS.solve(lab, n); n.clearCapture();
        const pc = n.devices.find((d) => d.type === 'pc');
        const wan = n.links.find((l) => n.dev(l.a.dev).type === 'cloud' || n.dev(l.b.dev).type === 'cloud');
        n.setProbe(wan.id, true); n.ping(pc.name, '8.8.8.8', 1);
        return n;
      },
      qs: [
        { q: 'Adresse IP **source** de la requête ICMP vue côté Internet ?', kind: 'ip', answer: (R) => A.n2ip(R.find((r) => has(r, 'icmp.type')[0] === 8).frame.ip.src) },
        { q: 'Pourquoi n’est-ce pas l’adresse privée du PC ?', kind: 'choice', options: ['Le routeur a traduit l’adresse source (PAT) : les adresses privées ne sont pas routables sur Internet', 'Le PC a deux adresses IP', 'Internet remplace toujours l’adresse source', 'Le DNS a changé l’adresse'], answer: () => 0 },
        { q: 'Adresse IP **destination** de la réponse (Echo reply) envoyée par Internet ?', kind: 'ip', answer: (R) => A.n2ip(R.find((r) => has(r, 'icmp.type')[0] === 0).frame.ip.dst), hint: 'Internet répond à l’adresse qu’il a vue : c’est le routeur qui retraduira vers le PC.' },
      ],
      explain: 'Le PAT (NAT overload) remplace l’adresse privée par l’adresse publique de l’interface outside, et le port (ou l’identifiant ICMP) par une valeur unique dans sa table de traduction : c’est ainsi que tout un LAN partage une seule adresse publique.',
    },
    {
      id: 'rst', lvl: 2, tags: ['TCP', 'dépannage'], title: 'Connexion refusée : le segment RST',
      brief: 'PC1 essaie [[curl http://192.168.1.20:8080/]]. Le serveur web n’écoute que sur le port 80. La sonde est sur le câble de PC1.',
      build() {
        const n = net([['pc', 'PC1', 120, 260], ['switch', 'SW1', 330, 140], ['server', 'WEB', 540, 260]], [['PC1', NIC, 'SW1', FA(1)], ['WEB', NIC, 'SW1', FA(2)]],
          { PC1: host('192.168.1.10'), WEB: host('192.168.1.20', '', '', { services: { http: true } }) });
        probe(n, 'PC1', 'SW1'); n.session('PC1', '192.168.1.20', 8080, { http: { method: 'GET', path: '/' } }); return n;
      },
      qs: [
        { q: 'Numéro de la trame par laquelle le serveur **refuse** la connexion ?', kind: 'frames', answer: (R) => [R.find((r) => has(r, 'tcp.flags.reset')[0] === 1).no] },
        { q: 'Que signifie cette réponse ?', kind: 'choice', options: ['Le serveur est joignable mais aucun service n’écoute sur ce port', 'Un pare-feu a silencieusement jeté le paquet', 'Le serveur est éteint', 'Le DNS ne connaît pas le serveur'], answer: () => 0, hint: 'Un pare-feu qui « jette » ne répond rien : on observerait des SYN répétés sans réponse.' },
        { q: 'Écris un filtre qui n’affiche que les segments TCP vers ou depuis le port **8080**.', kind: 'filter', answer: (R) => numbers(R.filter((r) => has(r, 'tcp.port').indexOf(8080) >= 0)) },
      ],
      explain: 'Un RST en réponse à un SYN signifie « port fermé » : la machine existe et répond, mais aucun service n’écoute. À l’inverse, l’absence totale de réponse fait plutôt penser à un filtrage (pare-feu, ACL).',
    },
    {
      id: 'filtres', lvl: 2, tags: ['filtres', 'Wireshark'], title: 'Écrire des filtres d’affichage',
      brief: 'Capture « bruyante » prise sur le câble de PC1 : ARP, ping, DNS, HTTP et Modbus. Écris les filtres demandés (la correction compare exactement les trames affichées).',
      build() {
        const n = net([['pc', 'PC1', 100, 260], ['switch', 'SW1', 320, 140], ['server', 'SRV', 540, 80], ['server', 'API', 540, 300]], [['PC1', NIC, 'SW1', FA(1)], ['SRV', NIC, 'SW1', FA(2)], ['API', NIC, 'SW1', FA(3)]],
          { PC1: host('192.168.1.10', '', '', { dns: '192.168.1.20' }), SRV: host('192.168.1.20', '', '', { services: { dns: true, http: true }, dnsRecords: [{ name: 'web.lab', ip: '192.168.1.20' }] }), API: host('192.168.1.30', '', '', { services: { modbus: true } }) });
        probe(n, 'PC1', 'SW1');
        n.ping('PC1', '192.168.1.30', 2); n.resolve('PC1', 'web.lab');
        n.session('PC1', '192.168.1.20', 80, { http: { method: 'GET', path: '/', host: 'web.lab' } });
        n.session('PC1', '192.168.1.30', 502, { modbus: { tid: 1, unit: 1, fc: 4, addr: 0, qty: 2 } }); return n;
      },
      qs: [
        { q: 'Tout le trafic échangé avec **192.168.1.30**.', kind: 'filter', answer: (R) => numbers(R.filter((r) => has(r, 'ip.addr').indexOf(A.ip2n('192.168.1.30')) >= 0)), hint: 'ip.addr==…' },
        { q: 'Tout **sauf** ARP et ICMP.', kind: 'filter', answer: (R) => numbers(R.filter((r) => r.proto !== 'ARP' && r.proto !== 'ICMP')), hint: '!(… || …)' },
        { q: 'Seulement les segments TCP du port **80** qui transportent des données (longueur > 0).', kind: 'filter', answer: (R) => numbers(R.filter((r) => has(r, 'tcp.port').indexOf(80) >= 0 && (r.frame.ip.tcp.len || 0) > 0)), hint: 'tcp.port==80 && tcp.len>0' },
      ],
      explain: 'Un filtre d’affichage combine des champs (ip.addr, tcp.port, vlan.id…) et des protocoles (arp, dns…) avec && (et), || (ou) et ! (non). Il ne supprime rien : il masque seulement les trames qui ne correspondent pas.',
    },
  ];

  /* ---------------- préparation et correction ---------------- */
  function prepare(ex) {
    const n = ex.build();
    const rows = P.analyze(n.captured());
    return { net: n, rows, expected: ex.qs.map((q) => q.answer(rows, n)) };
  }
  const normMac = (s) => String(s || '').toLowerCase().replace(/[^0-9a-f]/g, '');
  function grade(q, given, expected, rows) {
    const g = String(given == null ? '' : given).trim();
    if (!g && q.kind !== 'choice') return { ok: false, why: 'Pas de réponse.' };
    switch (q.kind) {
      case 'frames': {
        const nums = g.split(/[\s,;]+/).filter(Boolean).map(Number);
        if (nums.some(isNaN)) return { ok: false, why: 'Écris des numéros de trames séparés par des virgules.' };
        const ok = nums.length === expected.length && nums.every((x, i) => x === expected[i]);
        return { ok, why: ok ? '' : expected.length > 1 ? 'Attendu ' + expected.length + ' numéros dans l’ordre.' : 'Ce n’est pas la bonne trame.' };
      }
      case 'number': { const v = Number(g.replace(',', '.')); return { ok: v === Number(expected), why: isNaN(v) ? 'Réponse numérique attendue.' : '' }; }
      case 'ip': return { ok: A.ip2n(g) !== null && A.ip2n(g) === A.ip2n(String(expected)), why: A.ip2n(g) === null ? 'Adresse IPv4 attendue (ex. 192.168.1.1).' : '' };
      case 'mac': return { ok: normMac(g).length === 12 && normMac(g) === normMac(expected), why: normMac(g).length !== 12 ? 'Adresse MAC attendue (ex. 00:60:12:ab:cd:01).' : '' };
      case 'choice': return { ok: +given === expected, why: '' };
      case 'text': return { ok: expected.some((e) => e.toLowerCase() === g.toLowerCase()), why: '' };
      case 'filter': {
        const c = P.check(g); if (!c.ok) return { ok: false, why: 'Filtre invalide : ' + c.error };
        const got = P.filter(rows, g).map((r) => r.no);
        const ok = got.length === expected.length && got.every((x, i) => x === expected[i]);
        if (ok) return { ok: true, why: '' };
        const extra = got.filter((x) => expected.indexOf(x) < 0).length, miss = expected.filter((x) => got.indexOf(x) < 0).length;
        return { ok: false, why: 'Ton filtre affiche ' + got.length + ' trame(s)' + (extra ? ', dont ' + extra + ' en trop' : '') + (miss ? ', il en manque ' + miss : '') + '.' };
      }
    }
    return { ok: false, why: 'Type de question inconnu' };
  }
  // réponse modèle (pour la correction affichée et les tests)
  function model(q, expected) {
    if (q.kind === 'frames') return expected.join(', ');
    if (q.kind === 'choice') return q.options[expected];
    if (q.kind === 'text') return expected[0];
    if (q.kind === 'mac') return String(expected).match(/../g).join(':');
    if (q.kind === 'filter') return MODEL_FILTER[q.q] || '(voir la correction)';
    return String(expected);
  }
  const MODEL_FILTER = {};
  // filtres modèles (vérifiés par les tests : ils sélectionnent exactement les trames attendues)
  [['tcp-3way', 2, 'tcp.flags.syn==1'], ['dns-http', 3, 'dns || http'], ['vlan-trunk', 2, 'vlan.id==20'], ['rst', 2, 'tcp.port==8080'],
    ['filtres', 0, 'ip.addr==192.168.1.30'], ['filtres', 1, '!(arp || icmp)'], ['filtres', 2, 'tcp.port==80 && tcp.len>0']]
    .forEach(([id, i, f]) => { const ex = LIST.find((e) => e.id === id); ex.qs[i].model = f; MODEL_FILTER[ex.qs[i].q] = f; });

  return { LIST, prepare, grade, model };
});
