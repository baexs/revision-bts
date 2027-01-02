/* Les schémas à manipuler : six mécanismes réseau, étape par étape.
   Fonctions pures, testées sous Node : ici on calcule qui parle à qui, ce que contient la trame et ce que retiennent
   les appareils. L'affichage est dans schemas.js, à la racine.

   Un schéma : { titre, t, chap, intro, vue: 'plan' | 'echelle', options, postes(o), liens, etapes(o) }
   Une étape : { t titre, d texte, de, vers (un poste ou plusieurs), par (postes traversés), m nom du message, ko message arrêté,
                 p couches de la trame, tab tableaux tenus par les appareils, q question posée avant de la découvrir }
   Une couche : { n nom, o octets, c [[champ, valeur, modifié ?]] } */
(function (racine, fabrique) { if (typeof module === 'object' && module.exports) module.exports = fabrique(); else racine.Schemas = fabrique(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DIFF = 'FF:FF:FF:FF:FF:FF';
  const nb = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u202f');
  const eth = (dst, src, type, x) => ({ n: 'Ethernet', o: 14, c: [['MAC destination', dst, x && x.d], ['MAC source', src, x && x.s], ['Type', type]] });
  const ip = (src, dst, plus, x) => ({ n: 'IP', o: 20, c: [['IP source', src, x && x.s], ['IP destination', dst, x && x.d]].concat(plus || []) });

  /* ---------- 1. encapsulation ---------- */
  const E = { pc: '00:1B:44:11:3A:0A', rA: '00:1B:44:11:3A:FE', rB: '00:1B:44:11:3B:FE', srv: '00:1B:44:11:3B:05' };
  function encapsulation(o) {
    const tcp = o.proto !== 'dns', n = Math.max(1, Math.min(1460, Math.round(+o.taille) || 1)), h4 = tcp ? 20 : 8;
    const paquet = 20 + h4 + n, bourre = Math.max(0, 46 - paquet), trame = 14 + paquet + bourre + 4;
    const don = { n: tcp ? 'Données HTTP' : 'Données DNS', o: n, c: [['Message', tcp ? 'GET /index.html' : 'Adresse de intranet.local ?']] };
    const l4 = { n: tcp ? 'TCP' : 'UDP', o: h4, c: [['Port source', '51544'], ['Port destination', tcp ? '80' : '53']] };
    const l3 = (ttl, x) => ip('192.168.10.25', '192.168.20.5', [['TTL', String(ttl), x], ['Protocole', tcp ? '6 (TCP)' : '17 (UDP)']]);
    const fin = (bourre ? [{ n: 'Bourrage', o: bourre, c: [['Rôle', 'atteindre les 46 octets minimum']] }] : []).concat([{ n: 'FCS', o: 4, c: [['Rôle', 'détecter une erreur']] }]);
    const f1 = [eth(E.rA, E.pc, '0x0800 (IPv4)'), l3(128), l4, don].concat(fin), f2 = [eth(E.srv, E.rB, '0x0800 (IPv4)', { s: 1, d: 1 }), l3(127, 1), l4, don].concat(fin);
    return [
      { t: 'L’application écrit son message', ici: 'pc', p: [don], d: 'Couche 7. Le PC veut ' + (tcp ? 'une page web' : 'l’adresse d’un nom') + '. Pour l’instant, il n’y a que **' + nb(n) + ' octet' + (n > 1 ? 's' : '') + '** de données.' },
      { t: 'La couche transport ajoute les ports', ici: 'pc', p: [l4, don], d: 'Couche 4. L’en-tête ' + (tcp ? '**TCP** ajoute 20 octets. L’ensemble s’appelle un **segment**.' : '**UDP** ajoute 8 octets. L’ensemble s’appelle un **datagramme**.') + ' Le port destination désigne l’application visée sur le serveur.' },
      { t: 'La couche réseau ajoute les adresses IP', ici: 'pc', p: [l3(128), l4, don], d: 'Couche 3. 20 octets de plus : c’est un **paquet** de ' + nb(paquet) + ' octets. Les adresses IP désignent le départ et l’arrivée du voyage.' },
      { t: 'La couche liaison fabrique la trame', ici: 'pc', p: f1, q: { t: 'Le serveur est dans un autre réseau. Quelle adresse MAC de destination le PC écrit-il ?', c: ['Celle du serveur', 'Celle du routeur', DIFF], b: 1, e: 'Une MAC ne sert que sur le réseau local. Pour sortir, on s’adresse à la passerelle.' },
        d: 'Couche 2. Ethernet ajoute 14 octets devant et 4 derrière : la **trame** fait **' + nb(trame) + ' octets**.' + (bourre ? ' Le paquet est trop petit : Ethernet exige 46 octets, il en ajoute donc ' + bourre + ' de bourrage.' : '') + ' La MAC destination est celle du **routeur**.' },
      { t: 'La trame part vers le routeur', de: 'pc', vers: 'r', m: 'Trame', p: f1, d: 'Sur le câble, il ne circule que des bits. Tes ' + nb(n) + ' octet' + (n > 1 ? 's' : '') + ' de données représentent **' + String((n / trame * 100).toFixed(n / trame < 0.1 ? 1 : 0)).replace('.', ',') + ' %** de la trame.' },
      { t: 'Le routeur change l’enveloppe', ici: 'r', p: f2, q: { t: 'Le routeur va réexpédier le paquet. Qu’est-ce qui change ?', c: ['Les adresses IP', 'Les adresses MAC et le TTL', 'Les ports'], b: 1, e: 'Le routeur ouvre la trame, lit l’IP de destination, puis refait une trame pour le réseau suivant.' },
        d: 'Il jette l’ancien en-tête Ethernet et en écrit un nouveau : **les MAC changent, les IP restent**. Il retire 1 au TTL (128 devient 127) et recalcule la somme de contrôle IP.' },
      { t: 'La nouvelle trame part vers le serveur', de: 'r', vers: 'srv', m: 'Trame', p: f2, d: 'Même paquet, autre enveloppe. À chaque routeur traversé, ce serait la même chose.' },
      { t: 'Le serveur ouvre les enveloppes', ici: 'srv', p: [don], d: 'Il lit dans l’ordre inverse : la MAC (c’est bien moi), l’IP (c’est bien moi), le port ' + (tcp ? '80 (le serveur web)' : '53 (le serveur DNS)') + ', puis le message. C’est la **désencapsulation**.' },
    ];
  }

  /* ---------- 2. TCP ---------- */
  function tcp(o) {
    const X = 1000, Y = 7000, L = +o.octets || 500, ferme = o.cas === 'ferme', port = ferme ? '8080' : '443', L2 = [];
    const seg = (cli, drap, seq, ack, len) => [{ n: 'TCP', o: 20, c: [['Port source', cli ? '51544' : port], ['Port destination', cli ? port : '51544'], ['Drapeaux', drap], ['Seq', nb(seq)], ['Ack', ack == null ? 'absent' : nb(ack)]] }].concat(len ? [{ n: 'Données', o: len, c: [['Longueur', nb(len) + ' octets']] }] : []);
    const et = (a, b) => [{ n: 'État de chaque côté', h: ['Client', 'Serveur'], l: [[a, b]] }];
    const cs = (t, m, s, a, l, d, e, x) => L2.push(Object.assign({ t, m, de: 'cli', vers: 'srv', p: seg(1, m, s, a, l), d, tab: e }, x));
    const sc = (t, m, s, a, d, e, x) => L2.push(Object.assign({ t, m, de: 'srv', vers: 'cli', p: seg(0, m, s, a), d, tab: e }, x));
    L2.push({ t: 'Avant de se parler', d: ferme ? 'Le client veut joindre le port 8080, mais **aucun programme n’écoute** derrière ce port.' : 'Le serveur écoute sur le port 443. Le client tire un port au hasard, 51544, et un **numéro de départ**, ici 1 000. Wireshark affiche souvent des numéros relatifs qui commencent à 0.', tab: et('CLOSED', ferme ? 'CLOSED' : 'LISTEN') });
    cs('Le client demande la connexion', 'SYN', X, null, 0, 'Celui qui envoie le premier **SYN** est toujours le **client**. Son numéro de séquence part de 1 000.', et('SYN-SENT', ferme ? 'CLOSED' : 'SYN-RECEIVED'));
    if (ferme) {
      sc('Le serveur refuse', 'RST, ACK', 0, X + 1, 'Le port est fermé : la machine répond **RST**. La connexion est refusée tout de suite. Si un pare-feu avait jeté le SYN, il n’y aurait eu **aucune réponse**.', et('CLOSED', 'CLOSED'),
        { q: { t: 'Le port est fermé, mais la machine est allumée. Que reçoit le client ?', c: ['Rien du tout', 'Un RST', 'Un SYN, ACK'], b: 1, e: 'La machine répond quand même, pour dire non.' } });
      return L2;
    }
    sc('Le serveur accepte', 'SYN, ACK', Y, X + 1, '**Ack = 1 000 + 1 = 1 001** : « j’ai tout reçu jusqu’à 1 000, j’attends 1 001 ». Un SYN compte pour 1. Le serveur donne aussi son propre numéro de départ, 7 000.', et('ESTABLISHED', 'SYN-RECEIVED'),
      { q: { t: 'Le serveur a reçu un SYN avec Seq = 1 000. Quel Ack renvoie-t-il ?', c: ['1 000', '1 001', '7 001'], b: 1, e: 'L’Ack annonce le prochain numéro attendu. Un SYN compte pour 1.' } });
    cs('La connexion est ouverte', 'ACK', X + 1, Y + 1, 0, 'SYN, puis SYN-ACK, puis ACK avec des numéros cohérents : c’est ce qu’il faut citer pour **prouver que la connexion est établie**.', et('ESTABLISHED', 'ESTABLISHED'));
    const perdu = o.cas === 'perte';
    cs('Le client envoie ' + nb(L) + ' octets', 'PSH, ACK', X + 1, Y + 1, L, perdu ? 'Le segment **se perd en route**. Personne ne prévient le client : il attend l’accusé de réception.' : 'Le numéro de séquence est celui du **premier octet** envoyé : 1 001.', et('ESTABLISHED', 'ESTABLISHED'), perdu ? { ko: 1 } : null);
    if (perdu) {
      L2.push({ t: 'Aucun accusé ne revient', d: 'Le client a lancé un minuteur en envoyant le segment. Le délai est écoulé sans réponse : il considère que le segment est **perdu**.', tab: et('ESTABLISHED', 'ESTABLISHED') });
      cs('Le client renvoie le même segment', 'PSH, ACK', X + 1, Y + 1, L, 'Mêmes octets, **même numéro de séquence** : Wireshark affiche « TCP Retransmission ». UDP, lui, n’aurait rien renvoyé.', et('ESTABLISHED', 'ESTABLISHED'),
        { q: { t: 'Le client renvoie les données. Avec quel numéro de séquence ?', c: ['1 001, le même', nb(X + 1 + L), '1 002'], b: 0, e: 'Ce sont les mêmes octets, ils gardent donc leur numéro.' } });
    }
    sc('Le serveur accuse réception', 'ACK', Y + 1, X + 1 + L, '**Ack = 1 001 + ' + nb(L) + ' = ' + nb(X + 1 + L) + '** : tout est arrivé, j’attends l’octet ' + nb(X + 1 + L) + '.', et('ESTABLISHED', 'ESTABLISHED'),
      { q: { t: 'Le serveur a reçu ' + nb(L) + ' octets à partir de Seq = 1 001. Quel Ack renvoie-t-il ?', c: ['1 002', nb(X + L), nb(X + 1 + L)], b: 2, e: 'Ack = Seq reçu + nombre d’octets de données.' } });
    cs('Le client a fini', 'FIN, ACK', X + 1 + L, Y + 1, 0, '**FIN** : « je n’ai plus rien à envoyer ». Comme le SYN, il compte pour 1.', et('FIN-WAIT-1', 'CLOSE-WAIT'));
    sc('Le serveur a fini aussi', 'FIN, ACK', Y + 1, X + 2 + L, 'Il accuse réception du FIN et envoie le sien dans le même segment. Tu verras parfois deux segments séparés, ACK puis FIN.', et('TIME-WAIT', 'LAST-ACK'));
    cs('La connexion est fermée', 'ACK', X + 2 + L, Y + 2, 0, 'Dernier accusé de réception. Le client garde la connexion en mémoire un court moment (TIME-WAIT), au cas où cet ACK se perdrait.', et('TIME-WAIT', 'CLOSED'));
    return L2;
  }

  /* ---------- 3. DHCP ---------- */
  function dhcp(o) {
    const cas = o.cas || 'un', L = [], loin = cas === 'sans' || cas === 'relais', srv = loin ? '192.168.50.2' : '192.168.10.2', B = '255.255.255.255';
    const msg = (type, src, dst, ps, pd, plus) => [ip(src, dst), { n: 'UDP', o: 8, c: [['Port source', String(ps)], ['Port destination', String(pd)]] }, { n: 'DHCP', c: [['Message', type]].concat(plus || []) }];
    const bail = [['Adresse proposée', '192.168.10.51'], ['Masque', '255.255.255.0'], ['Passerelle', '192.168.10.254'], ['DNS', srv], ['Bail', '8 heures']];
    const cl = (a, s) => [{ n: 'Configuration du PC', h: ['Adresse IP', 'État'], l: [[a, s]] }];
    const vide = cl('0.0.0.0', 'en attente'), sansIP = '0.0.0.0', deux = cas === 'deux';
    L.push({ t: 'Le PC vient de démarrer', d: 'Il n’a pas d’adresse IP et ne connaît aucun serveur. Il ne connaît que sa propre adresse MAC.' + (cas === 'sans' ? ' Le serveur DHCP est dans un autre réseau, derrière un routeur.' : cas === 'relais' ? ' Le serveur est derrière un routeur, qui fait **relais DHCP** ([[ip helper-address ' + srv + ']]).' : ''), tab: cl('aucune', 'au démarrage') });
    L.push({ t: 'Discover : « Y a-t-il un serveur ? »', m: 'Discover', de: 'cli', vers: loin ? ['r'] : deux ? ['sa', 'sb'] : ['sa'], tous: 1, ko: cas === 'sans' ? 'r' : 0, p: msg('Discover', sansIP, B, 68, 67, [['MAC du client', '00:1B:44:11:3A:51']]), tab: vide,
      q: { t: 'Le PC n’a pas encore d’adresse. Quelle IP source écrit-il ?', c: ['127.0.0.1', '0.0.0.0', '169.254.0.1'], b: 1, e: '0.0.0.0 veut dire « je n’ai pas encore d’adresse ».' },
      d: 'De **0.0.0.0** vers **255.255.255.255** : tout le monde le reçoit. Port 68 pour le client, 67 pour le serveur.' + (cas === 'sans' ? ' Mais **un routeur ne laisse pas passer un broadcast** : le serveur ne reçoit rien.' : '') });
    if (cas === 'sans') {
      L.push({ t: 'Le PC réessaie, sans réponse', m: 'Discover', de: 'cli', vers: ['r'], tous: 1, ko: 'r', p: msg('Discover', sansIP, B, 68, 67, [['MAC du client', '00:1B:44:11:3A:51']]), tab: vide, d: 'Il recommence plusieurs fois. Le serveur ne saura jamais qu’un client l’appelait.' });
      L.push({ t: 'Le PC se donne une adresse tout seul', d: 'Sous Windows, il prend une adresse en **169.254.x.x** (APIPA). Dans un sujet, cette adresse veut dire : **aucun serveur DHCP n’a répondu**. Le remède ici : un relais DHCP sur le routeur.', tab: cl('169.254.37.12', 'APIPA, pas d’accès au réseau'),
        q: { t: 'Aucun serveur n’a répondu. Quelle adresse aura un PC sous Windows ?', c: ['192.168.1.1', '0.0.0.0 pour toujours', 'Une adresse en 169.254.x.x'], b: 2, e: 'C’est l’adressage automatique, APIPA.' } });
      return L;
    }
    if (cas === 'relais') {
      const gi = ['Relais (giaddr)', '192.168.10.254', 1], vr = (type, plus) => msg(type, '192.168.10.254', srv, 67, 67, [gi].concat(plus || [])), rv = (type, plus) => msg(type, srv, '192.168.10.254', 67, 67, [gi].concat(plus || [])), rc = (type, plus) => msg(type, '192.168.10.254', B, 67, 68, plus);
      L.push({ t: 'Le relais transmet au serveur', m: 'Discover', de: 'r', vers: 'sa', p: vr('Discover'), tab: vide, d: 'Le routeur reprend la demande et l’envoie **directement** au serveur (unicast). Il y écrit l’adresse de son interface côté client : le champ **giaddr**.',
        q: { t: 'Le serveur gère plusieurs réseaux. Comment saura-t-il dans lequel choisir l’adresse ?', c: ['Grâce à l’adresse du relais, écrite dans la demande', 'Grâce à l’adresse MAC du PC', 'Il choisit au hasard'], b: 0, e: 'Le champ giaddr contient 192.168.10.254 : il faut donc une adresse en 192.168.10.x.' } });
      L.push({ t: 'Offer : le serveur propose', m: 'Offer', de: 'sa', vers: 'r', p: rv('Offer', bail), tab: vide, d: 'giaddr vaut 192.168.10.254 : le serveur choisit une adresse dans l’étendue **192.168.10.0/24** et répond au relais.' });
      L.push({ t: 'Le relais rend l’offre au PC', m: 'Offer', de: 'r', vers: 'cli', p: rc('Offer', bail), tab: vide, d: 'Le PC ne sait pas qu’il y a un relais. Pour lui, tout se passe comme si le serveur était sur place.' });
      L.push({ t: 'Request : « Je prends cette adresse »', m: 'Request', de: 'cli', vers: ['r'], tous: 1, p: msg('Request', sansIP, B, 68, 67, [['Adresse demandée', '192.168.10.51'], ['Serveur choisi', srv]]), tab: vide, d: 'Toujours en broadcast, car le PC n’a pas encore le droit d’utiliser l’adresse.' });
      L.push({ t: 'Le relais transmet la demande', m: 'Request', de: 'r', vers: 'sa', p: vr('Request', [['Adresse demandée', '192.168.10.51']]), tab: vide, d: 'Même chemin qu’à l’aller.' });
      L.push({ t: 'Ack : le serveur confirme', m: 'Ack', de: 'sa', vers: 'r', p: rv('Ack', bail), tab: vide, d: 'Le serveur note le bail dans sa base.' });
      L.push({ t: 'Le PC est configuré', m: 'Ack', de: 'r', vers: 'cli', p: rc('Ack', bail), tab: cl('192.168.10.51', 'bail de 8 heures'), d: 'Un seul serveur DHCP peut ainsi servir tous les réseaux, tous les VLAN, à condition d’avoir un relais sur chacun.' });
      return L;
    }
    L.push({ t: 'Offer : « Je te propose celle-ci »', m: 'Offer', de: 'sa', vers: 'cli', p: msg('Offer', srv, B, 67, 68, bail), tab: vide, d: 'Le serveur propose une adresse de son étendue, avec le masque, la passerelle, le DNS et la durée du bail. Selon le client, la réponse part en broadcast ou directement vers lui.' });
    if (deux) L.push({ t: 'Un deuxième serveur propose aussi', m: 'Offer', de: 'sb', vers: 'cli', p: msg('Offer', '192.168.10.3', B, 67, 68, [['Adresse proposée', '192.168.10.120']].concat(bail.slice(1))), tab: vide, d: 'Le PC a maintenant deux offres. En général, il garde **la première reçue**.' });
    L.push({ t: 'Request : « Je prends cette adresse »', m: 'Request', de: 'cli', vers: deux ? ['sa', 'sb'] : ['sa'], tous: 1, p: msg('Request', sansIP, B, 68, 67, [['Adresse demandée', '192.168.10.51'], ['Serveur choisi', srv]]), tab: vide, d: 'Encore en **broadcast**' + (deux ? '. Le serveur B lit « serveur choisi : 192.168.10.2 » : il retire son offre et garde 192.168.10.120 pour un autre.' : ' : s’il y avait un autre serveur, il comprendrait que son offre n’est pas retenue.'),
      q: { t: 'Le PC connaît maintenant le serveur. Pourquoi répond-il encore à tout le monde ?', c: ['Il a oublié son adresse', 'Pour prévenir tous les serveurs de son choix', 'Parce que UDP l’impose'], b: 1, e: 'Les serveurs non retenus reprennent ainsi leur adresse.' } });
    L.push({ t: 'Ack : le PC est configuré', m: 'Ack', de: 'sa', vers: 'cli', p: msg('Ack', srv, B, 67, 68, bail), tab: cl('192.168.10.51', 'bail de 8 heures'), d: 'Discover, Offer, Request, Ack : **D.O.R.A.** Le PC peut enfin utiliser l’adresse.' });
    L.push({ t: 'À la moitié du bail, il renouvelle', m: 'Request', de: 'cli', vers: 'sa', p: msg('Request', '192.168.10.51', srv, 68, 67), tab: cl('192.168.10.51', '4 heures écoulées'), d: 'Après 4 heures, le PC écrit **directement** au serveur : il a une adresse et il sait à qui parler. Le serveur confirme par un Ack et le bail repart pour 8 heures.',
      q: { t: 'Le bail dure 8 heures. Quand le PC demande-t-il à le prolonger ?', c: ['À la fin, après 8 heures', 'À la moitié, après 4 heures', 'À chaque page web'], b: 1, e: 'À 50 % du bail. Il lui reste du temps si le serveur est en panne.' } });
    return L;
  }

  /* ---------- 4. ARP ---------- */
  const M = { a: '00:1B:44:11:3A:0A', b: '00:1B:44:11:3A:0B', c: '00:1B:44:11:3A:0C', r: '00:1B:44:11:3A:FE' }, PORT = { a: '1', b: '2', c: '3', r: '24' };
  function arp(o) {
    const net = o.cible === 'internet', x = net ? 'r' : 'c', ipx = net ? '192.168.1.254' : '192.168.1.30', fin = net ? '203.0.113.80' : ipx, nom = net ? 'le routeur' : 'le PC C', plein = o.cache === 'plein';
    const tab = (arpOk, cam) => [{ n: 'Table ARP du PC A', h: ['IP', 'MAC'], l: arpOk ? [[ipx, M[x]]] : [], v: 'vide' }, { n: 'Table MAC du switch', h: ['MAC', 'Port'], l: cam.map((k) => [M[k], PORT[k]]), v: 'vide' }];
    const q1 = { n: 'ARP', o: 28, c: [['Question', 'Qui a ' + ipx + ' ?'], ['IP émetteur', '192.168.1.10'], ['MAC émetteur', M.a], ['MAC cherchée', '00:00:00:00:00:00']] }, r1 = { n: 'ARP', o: 28, c: [['Réponse', ipx + ' est chez moi'], ['IP émetteur', ipx], ['MAC émetteur', M[x], 1]] };
    const dem = [eth(DIFF, M.a, '0x0806 (ARP)'), q1], rep = [eth(M.a, M[x], '0x0806 (ARP)'), r1], data = [eth(M[x], M.a, '0x0800 (IPv4)', { d: 1 }), ip('192.168.1.10', fin), { n: 'Données', c: [['Contenu', 'le message']] }];
    const fini = { t: net ? 'Le message part vers le routeur' : 'Le message part enfin', m: 'Message', de: 'a', vers: x, par: ['sw'], p: data, tab: tab(1, ['a', x]), d: net ? 'Regarde bien : la **MAC** est celle du routeur, l’**IP** est celle du site. Le routeur enverra ensuite le paquet plus loin, avec une nouvelle trame.' : 'Le PC A connaît la MAC. Le switch connaît le port : il n’envoie la trame **qu’au PC C**.' };
    if (net) fini.q = { t: 'Dans cette trame, quelle est l’adresse IP de destination ?', c: ['Celle du routeur, 192.168.1.254', 'Celle du site, 203.0.113.80', '255.255.255.255'], b: 1, e: 'L’IP désigne l’arrivée finale. Seule la MAC désigne l’étape suivante.' };
    const debut = { t: 'Le PC A veut écrire à ' + fin, ici: 'a', tab: tab(plein, plein ? ['a', x] : []), d: (net ? 'Avec le masque /24, 203.0.113.80 est **dans un autre réseau** : le message passera par la passerelle, 192.168.1.254.' : 'Avec le masque /24, 192.168.1.30 est **dans son réseau** : il peut lui écrire directement.') + (plein ? ' Il regarde sa table ARP : **la réponse y est déjà**, inutile de redemander.' : ' Il lui faut une adresse MAC, et sa table ARP est vide.') };
    if (plein) return [debut, fini];
    return [debut,
      { t: 'Il crie la question à tout le monde', m: 'ARP ?', de: 'a', vers: 'sw', p: dem, tab: tab(0, ['a']), d: 'La trame vise **FF:FF:FF:FF:FF:FF** : c’est un broadcast. Au passage, le switch lit la MAC **source** et retient que le PC A est sur le port 1.',
        q: { t: 'De quelle machine le PC A cherche-t-il la MAC ?', c: net ? ['Du site, 203.0.113.80', 'Du routeur, 192.168.1.254', 'Du switch'] : ['Du routeur', 'Du PC C', 'Du switch'], b: 1, e: net ? 'La destination est dans un autre réseau : on passe par la passerelle.' : 'Ils sont dans le même réseau : pas besoin de passerelle.' } },
      { t: 'Le switch la recopie partout', m: 'ARP ?', de: 'sw', vers: ['b', 'c', 'r'], p: dem, tab: tab(0, ['a']), d: 'Sur tous les ports, sauf celui d’arrivée. Chacun compare l’IP demandée avec la sienne. Seul **' + nom + '** se reconnaît, les autres ignorent la question.' },
      { t: (net ? 'Le routeur' : 'Le PC C') + ' répond', m: 'ARP !', de: x, vers: 'sw', p: rep, tab: tab(0, ['a', x]), d: 'La réponse part en **unicast**, vers la MAC du PC A. Le switch apprend au passage que cette machine est sur le port ' + PORT[x] + '.',
        q: { t: 'La réponse ARP est envoyée…', c: ['à tout le monde', 'seulement au PC A', 'au switch'], b: 1, e: 'Il connaît la MAC de A : elle était dans la question.' } },
      { t: 'Le PC A note la réponse', m: 'ARP !', de: 'sw', vers: 'a', p: rep, tab: tab(1, ['a', x]), d: 'Le switch sait que A est sur le port 1 : il n’envoie la réponse que là. Le PC A l’écrit dans sa **table ARP** ([[arp -a]] pour la voir).' },
      fini];
  }

  /* ---------- 5. NAT et PAT ---------- */
  function nat(o) {
    const PUB = '203.0.113.5', WEB = '198.51.100.20', EXT = '198.51.100.77', P1 = '192.168.1.10', P2 = '192.168.1.11', S = '192.168.1.50';
    const pq = (s, ps, d, pd, x) => { x = x || {}; return [ip(s, d, null, { s: x.s, d: x.d }), { n: 'TCP', o: 20, c: [['Port source', String(ps), x.ps], ['Port destination', String(pd), x.pd]] }]; };
    const T = (l, n) => [{ n: n || 'Table de traduction du routeur', h: ['Côté privé', 'Côté public'], l, v: 'vide' }], l1 = [P1 + ':51000', PUB + ':51000'], l2 = [P2 + ':51000', PUB + ':51001'];
    if (o.cas === 'frappe') return [
      { t: 'Personne n’a rien demandé', d: 'La table du routeur est **vide** : aucun PC n’a ouvert de connexion.', tab: T([]) },
      { t: 'Un inconnu se présente', m: 'SYN', de: 'net', vers: 'r', p: pq(EXT, 40512, PUB, 443), tab: T([]), d: 'Il vise l’adresse publique, port 443. C’est la seule adresse qu’il voit : 192.168.1.x n’existe pas sur Internet.' },
      { t: 'Le routeur ne sait pas à qui le donner', ici: 'r', ko: 'r', p: pq(EXT, 40512, PUB, 443), tab: T([]), d: 'Aucune ligne ne correspond : le paquet est **jeté**. C’est un effet du NAT, pas une protection choisie : **le NAT n’est pas un pare-feu**. Une machine infectée à l’intérieur peut toujours sortir.',
        q: { t: 'Aucune ligne de la table ne correspond. Que fait le routeur ?', c: ['Il envoie le paquet à tous les PC', 'Il jette le paquet', 'Il l’envoie au premier PC'], b: 1, e: 'Sans ligne dans la table, il n’a pas de destinataire.' } }];
    if (o.cas === 'redirection') { const R = T([[S + ':443', PUB + ':443']], 'Redirection écrite par l’administrateur'); return [
      { t: 'Une règle est écrite à l’avance', d: 'L’administrateur a demandé : « ce qui arrive sur le port **443** va au serveur **192.168.1.50** ».', tab: R },
      { t: 'Un visiteur se présente', m: 'SYN', de: 'net', vers: 'r', p: pq(EXT, 40512, PUB, 443), tab: R, d: 'Il ne connaît que l’adresse publique.' },
      { t: 'Le routeur change la destination', m: 'SYN', de: 'r', vers: 's', p: pq(EXT, 40512, S, 443, { d: 1 }), tab: R, d: 'Cette fois, c’est l’adresse de **destination** qui change (DNAT). Le serveur voit bien la vraie adresse du visiteur.',
        q: { t: 'Le visiteur a écrit à l’adresse publique. Que change le routeur ?', c: ['L’adresse source', 'L’adresse de destination', 'Rien'], b: 1, e: 'Le paquet doit arriver au serveur : on change sa destination.' } },
      { t: 'Le serveur répond', m: 'SYN, ACK', de: 's', vers: 'r', p: pq(S, 443, EXT, 40512), tab: R, d: 'Il répond avec son adresse privée, qui ne peut pas circuler sur Internet.' },
      { t: 'Le routeur remet l’adresse publique', m: 'SYN, ACK', de: 'r', vers: 'net', p: pq(PUB, 443, EXT, 40512, { s: 1 }), tab: R, d: 'Un port public ne peut mener qu’à **une seule** machine. Et ce serveur est maintenant exposé : on le place en **DMZ**, ou on préfère un VPN.' }]; }
    const L = [{ t: 'Trois machines, une adresse publique', d: 'Les adresses 192.168.1.x sont privées : aucun routeur d’Internet ne sait y revenir. Le routeur n’a qu’une adresse publique, **203.0.113.5**.', tab: T([]) },
      { t: 'Le PC 1 ouvre un site', m: 'SYN', de: 'p1', vers: 'r', p: pq(P1, 51000, WEB, 443), tab: T([]), d: 'Il écrit son adresse privée en source, et envoie le tout à sa passerelle.' },
      { t: 'Le routeur met son adresse à la place', m: 'SYN', de: 'r', vers: 'net', p: pq(PUB, 51000, WEB, 443, { s: 1 }), tab: T([l1]), d: 'L’adresse **source** devient l’adresse publique. Le routeur **note la correspondance** dans sa table : sans elle, la réponse serait perdue.',
        q: { t: 'Le paquet doit sortir sur Internet. Que change le routeur ?', c: ['L’adresse source', 'L’adresse de destination', 'Les deux'], b: 0, e: 'Le site doit savoir à qui répondre : à l’adresse publique.' } }];
    if (o.cas === 'deux') L.push(
      { t: 'Le PC 2 sort aussi, avec le même port', m: 'SYN', de: 'p2', vers: 'r', p: pq(P2, 51000, WEB, 443), tab: T([l1]), d: 'Par hasard, il a choisi lui aussi le port source 51000, vers le même site.' },
      { t: 'Le routeur change aussi le port', m: 'SYN', de: 'r', vers: 'net', p: pq(PUB, 51001, WEB, 443, { s: 1, ps: 1 }), tab: T([l1, l2]), d: 'Le port 51000 est déjà pris : le routeur en choisit un autre, **51001**. C’est le **PAT** : une seule adresse, les connexions se distinguent par leur port.',
        q: { t: 'Deux connexions avec la même adresse publique. Comment les distinguer au retour ?', c: ['Par l’adresse MAC', 'Par un port public différent', 'C’est impossible'], b: 1, e: 'Le P de PAT, c’est « port ».' } },
      { t: 'Une réponse arrive sur le port 51001', m: 'SYN, ACK', de: 'net', vers: 'r', p: pq(WEB, 443, PUB, 51001), tab: T([l1, l2]), d: 'Vu du site, il n’y a qu’un seul client : 203.0.113.5.' },
      { t: 'La table désigne le PC 2', m: 'SYN, ACK', de: 'r', vers: 'p2', p: pq(WEB, 443, P2, 51000, { d: 1, pd: 1 }), tab: T([l1, l2]), d: 'Ligne 51001 : c’est **192.168.1.11:51000**. Le routeur remet la bonne destination. Le PC 1, lui, aura sa réponse sur 51000.',
        q: { t: 'La réponse est arrivée sur le port 51001. À qui va-t-elle ?', c: ['Au PC 1', 'Au PC 2', 'Aux deux'], b: 1, e: 'Cherche 51001 dans la colonne « côté public ».' } });
    else L.push(
      { t: 'Le site répond', m: 'SYN, ACK', de: 'net', vers: 'r', p: pq(WEB, 443, PUB, 51000), tab: T([l1]), d: 'Il répond à la seule adresse qu’il a vue : l’adresse publique, port 51000.' },
      { t: 'Le routeur rend la réponse au PC 1', m: 'SYN, ACK', de: 'r', vers: 'p1', p: pq(WEB, 443, P1, 51000, { d: 1 }), tab: T([l1]), d: 'Il cherche le port 51000 dans sa table, trouve **192.168.1.10:51000** et remet la bonne adresse de destination. Le PC 1 n’a rien remarqué.',
        q: { t: 'La réponse est pour 203.0.113.5, port 51000. Comment le routeur trouve-t-il le bon PC ?', c: ['Il l’envoie à tout le monde', 'Il lit sa table de traduction', 'Il demande au site'], b: 1, e: 'Il a noté la correspondance à l’aller.' } });
    return L;
  }

  /* ---------- 6. VLAN ---------- */
  const PCS = ['a', 'b', 'c', 'd'], SW = { a: 'sw1', b: 'sw1', c: 'sw2', d: 'sw2' }, NOM = (k) => 'PC ' + k.toUpperCase();
  const noms = (L) => (!L.length ? 'personne' : L.length === 1 ? 'le ' + NOM(L[0]) : L.slice(0, -1).map((k) => 'le ' + NOM(k)).join(', ') + ' et le ' + NOM(L[L.length - 1]));
  // qui reçoit un broadcast : même VLAN, et le trunk doit laisser passer ce VLAN si l'autre switch est concerné
  function vlanRecoit(o) { const e = o.de || 'a', v = o[e], passe = o.trunk !== '10' || v === '10'; return PCS.filter((k) => k !== e && o[k] === v && (SW[k] === SW[e] || passe)); }
  function vlan(o) {
    const e = o.de || 'a', v = o[e], s1 = SW[e], s2 = s1 === 'sw1' ? 'sw2' : 'sw1', passe = o.trunk !== '10' || v === '10', R = vlanRecoit(o), ici = R.filter((k) => SW[k] === s1), la = R.filter((k) => SW[k] === s2), nS = (s) => (s === 'sw1' ? 'switch 1' : 'switch 2');
    const mac = { a: M.a, b: M.b, c: M.c, d: '00:1B:44:11:3A:0D' }[e], nu = [eth(DIFF, mac, '0x0806 (ARP)'), { n: 'ARP', o: 28, c: [['Question', 'Qui a cette adresse ?']] }];
    const tag = [{ n: 'Ethernet', o: 12, c: [['MAC destination', DIFF], ['MAC source', mac]] }, { n: 'Étiquette 802.1Q', o: 4, c: [['TPID', '0x8100', 1], ['VLAN', v, 1]] }, { n: 'Type', o: 2, c: [['Type', '0x0806 (ARP)']] }, nu[1]];
    const memeCote = PCS.filter((k) => k !== e && SW[k] === s1), L = [
      { t: 'Le ' + NOM(e) + ' envoie un broadcast', m: 'Trame', de: e, vers: s1, p: nu, d: 'Sur un port **access**, la trame est ordinaire : le PC ne sait même pas qu’il existe des VLAN. C’est le switch qui sait que ce port est dans le **VLAN ' + v + '**.' }];
    const versT = passe ? [s2] : [];
    L.push({ t: 'Le ' + nS(s1) + ' trie les ports', m: passe ? 'VLAN ' + v : 'Trame', de: s1, vers: ici.concat(versT), rien: !ici.length && !passe, p: passe ? tag : nu, ici: s1,
      q: { t: 'Le ' + NOM(memeCote[0]) + ' est sur le même switch, dans le VLAN ' + o[memeCote[0]] + '. Reçoit-il le broadcast du VLAN ' + v + ' ?', c: ['Oui', 'Non'], b: o[memeCote[0]] === v ? 0 : 1, e: o[memeCote[0]] === v ? 'Même VLAN : même domaine de broadcast.' : 'VLAN différent : pour lui, ce broadcast n’existe pas.' },
      d: (ici.length ? 'Il l’envoie à ' + noms(ici).replace(/^le /, 'au ').replace(/^a/, 'a') + ', qui est dans le même VLAN.' : 'Sur ce switch, personne d’autre n’est dans le VLAN ' + v + '.').replace('à au', 'au') +
        (passe ? ' Vers l’autre switch, il ajoute une **étiquette 802.1Q** de 4 octets avec le numéro **' + v + '** : le trunk transporte plusieurs VLAN, il faut savoir lequel.' : ' Le trunk n’autorise que le VLAN 10 : **la trame du VLAN 20 ne passe pas**. C’est une panne classique ([[switchport trunk allowed vlan 10,20]] la répare).') });
    if (passe) L.push({ t: 'Le ' + nS(s2) + ' retire l’étiquette', m: 'Trame', de: s2, vers: la, rien: !la.length, ici: s2, p: nu,
      q: { t: 'Comment le ' + nS(s2) + ' sait-il de quel VLAN vient la trame ?', c: ['Il lit l’étiquette 802.1Q', 'Il lit l’adresse IP', 'Il regarde le port du PC ' + e.toUpperCase()], b: 0, e: 'Le numéro de VLAN est écrit dans l’étiquette, sur 12 bits.' },
      d: 'Il lit « VLAN ' + v + ' », ' + (la.length ? 'enlève l’étiquette et livre la trame ' + noms(la).replace(/^le /, 'au ').replace(/ et le /, ' et au ') + '.' : 'mais aucun de ses PC n’est dans ce VLAN : il ne livre à personne.') });
    const non = PCS.filter((k) => k !== e && R.indexOf(k) < 0);
    L.push({ t: 'Qui l’a reçu ?', d: '**Reçu** : ' + noms(R) + '. **Rien reçu** : ' + noms(non) + '. Un VLAN est un domaine de broadcast. Pour passer du VLAN 10 au VLAN 20, il faut un **routeur** ou un switch de niveau 3.', bilan: { oui: R, non } });
    return L;
  }

  const S = {
    encapsulation: { titre: 'Suivre une trame, couche par couche', t: 'proto', chap: 0, vue: 'plan', haut: 132, bande: 1, intro: 'Chaque couche met le message dans une nouvelle enveloppe. Change la taille du message et regarde ce qui change.',
      options: [{ id: 'proto', nom: 'Message', c: [['http', 'Page web, TCP'], ['dns', 'Question DNS, UDP']] }, { id: 'taille', nom: 'Données', min: 1, max: 1460, def: 400, u: 'octets' }],
      postes: () => [{ id: 'pc', n: 'PC', s: '192.168.10.25', g: 'pc', x: 16, y: 50 }, { id: 'r', n: 'Routeur', s: '', g: 'routeur', x: 50, y: 50 }, { id: 'srv', n: 'Serveur', s: '192.168.20.5', g: 'serveur', x: 84, y: 50 }], liens: [['pc', 'r'], ['r', 'srv']], etapes: encapsulation },
    tcp: { titre: 'Ouvrir et fermer une connexion TCP', t: 'proto', chap: 1, vue: 'echelle', intro: 'Trois messages pour se connecter, un accusé pour chaque donnée reçue. Et si un segment se perd ?',
      options: [{ id: 'cas', nom: 'Situation', c: [['ok', 'Tout va bien'], ['perte', 'Un segment se perd'], ['ferme', 'Port fermé']] }, { id: 'octets', nom: 'Données', c: [['100', '100 octets'], ['500', '500 octets'], ['1460', '1 460 octets']], def: '500', si: (o) => o.cas !== 'ferme' }],
      postes: () => [{ id: 'cli', n: 'Client', s: '192.168.1.10', g: 'pc' }, { id: 'srv', n: 'Serveur', s: '198.51.100.20', g: 'serveur' }], etapes: tcp },
    arp: { titre: 'Trouver une adresse MAC avec ARP', t: 'proto', chap: 3, vue: 'plan', haut: 316, intro: 'Le PC A connaît une adresse IP, mais pour envoyer une trame il lui faut une adresse MAC.',
      options: [{ id: 'cible', nom: 'Le PC A écrit', c: [['local', 'au PC C'], ['internet', 'à un site web']] }, { id: 'cache', nom: 'C’est', c: [['vide', 'la première fois'], ['plein', 'la deuxième fois']] }],
      postes: () => [{ id: 'a', n: 'PC A', s: '192.168.1.10', g: 'pc', x: 16, y: 50 }, { id: 'b', n: 'PC B', s: '192.168.1.20', g: 'pc', x: 16, y: 240 }, { id: 'sw', n: 'Switch', s: '', g: 'switch', x: 50, y: 145 }, { id: 'c', n: 'PC C', s: '192.168.1.30', g: 'pc', x: 84, y: 240 }, { id: 'r', n: 'Routeur', s: '192.168.1.254', g: 'routeur', x: 84, y: 50 }],
      liens: [['a', 'sw'], ['b', 'sw'], ['c', 'sw'], ['r', 'sw']], etapes: arp },
    dhcp: { titre: 'Recevoir une adresse par DHCP', t: 'proto', chap: 4, vue: 'echelle', intro: 'Quatre messages, D.O.R.A. Change la situation pour voir ce qui se passe quand le serveur est loin.',
      options: [{ id: 'cas', nom: 'Situation', c: [['un', 'Un serveur'], ['deux', 'Deux serveurs'], ['sans', 'Serveur derrière un routeur'], ['relais', 'Avec un relais DHCP']] }],
      postes: (o) => [{ id: 'cli', n: 'PC', s: '', g: 'pc' }].concat(o.cas === 'sans' || o.cas === 'relais' ? [{ id: 'r', n: o.cas === 'relais' ? 'Relais' : 'Routeur', s: '192.168.10.254', g: 'routeur' }, { id: 'sa', n: 'Serveur', s: '192.168.50.2', g: 'serveur' }] : [{ id: 'sa', n: o.cas === 'deux' ? 'Serveur A' : 'Serveur', s: '192.168.10.2', g: 'serveur' }].concat(o.cas === 'deux' ? [{ id: 'sb', n: 'Serveur B', s: '192.168.10.3', g: 'serveur' }] : [])), etapes: dhcp },
    nat: { titre: 'Partager une adresse publique avec le NAT', t: 'proto', chap: 5, vue: 'plan', haut: 330, intro: 'Le routeur réécrit les adresses à chaque passage et note tout dans une table.',
      options: [{ id: 'cas', nom: 'Situation', c: [['un', 'Un PC sort'], ['deux', 'Deux PC, même port'], ['frappe', 'Un inconnu arrive'], ['redirection', 'Redirection de port']] }],
      postes: () => [{ id: 'p1', n: 'PC 1', s: '192.168.1.10', g: 'pc', x: 16, y: 50 }, { id: 'p2', n: 'PC 2', s: '192.168.1.11', g: 'pc', x: 16, y: 160 }, { id: 's', n: 'Serveur', s: '192.168.1.50', g: 'serveur', x: 16, y: 270 }, { id: 'r', n: 'Routeur', s: '203.0.113.5', g: 'routeur', x: 50, y: 160 }, { id: 'net', n: 'Internet', s: '198.51.100.x', g: 'nuage', x: 84, y: 160 }],
      liens: [['p1', 'r'], ['p2', 'r'], ['s', 'r'], ['r', 'net']], etapes: nat },
    vlan: { titre: 'Séparer un réseau en VLAN', t: 'proto', chap: 6, vue: 'plan', haut: 296, bande: 1, intro: 'Touche un PC pour le changer de VLAN, puis regarde jusqu’où va son broadcast.',
      options: [{ id: 'de', nom: 'Qui émet', c: [['a', 'PC A'], ['b', 'PC B'], ['c', 'PC C'], ['d', 'PC D']] }, { id: 'trunk', nom: 'Trunk', c: [['tout', 'VLAN 10 et 20'], ['10', 'VLAN 10 seulement']] }].concat(PCS.map((k, i) => ({ id: k, nom: NOM(k), c: [['10', 'VLAN 10'], ['20', 'VLAN 20']], def: ['10', '20', '10', '20'][i], poste: 1 }))),
      postes: (o) => [{ id: 'a', x: 16, y: 46 }, { id: 'b', x: 84, y: 46 }, { id: 'c', x: 16, y: 222 }, { id: 'd', x: 84, y: 222 }].map((p) => Object.assign(p, { n: NOM(p.id), s: 'VLAN ' + o[p.id], g: 'pc', v: o[p.id], opt: p.id })).concat([{ id: 'sw1', n: 'Switch 1', s: '', g: 'switch', x: 50, y: 46 }, { id: 'sw2', n: 'Switch 2', s: '', g: 'switch', x: 50, y: 222 }]),
      liens: [['a', 'sw1'], ['b', 'sw1'], ['sw1', 'sw2', 'Trunk'], ['c', 'sw2'], ['d', 'sw2']], etapes: vlan },
  };
  const ORDRE = ['encapsulation', 'tcp', 'arp', 'dhcp', 'nat', 'vlan'];
  const defaut = (id) => { const o = {}; S[id].options.forEach((x) => { o[x.id] = x.def != null ? x.def : x.c[0][0]; }); return o; };
  const pour = (t, chap) => ORDRE.filter((id) => S[id].t === t && S[id].chap === chap);
  return { S, ORDRE, defaut, pour, vlanRecoit };
});
