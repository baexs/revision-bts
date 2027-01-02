/* Le réseau : dans quelle baie va chaque exercice, et la liste des secteurs, zones et baies.
   Fonctions pures, testées sous Node : ni 3D ni page ici. La salle et la liste lisent la même chose.

   Le rattachement est fait à la main, en lisant chaque énoncé et chaque correction. Aucun identifiant ne change :
   pour chaque chapitre (dans l'ordre du cours), les numéros des exercices du thème. « m » est la baie « Mélange » :
   l'exercice mêle plusieurs chapitres, ou aucun chapitre ne le couvre vraiment. */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.Reseau = f();
})(this, function () {
  'use strict';
  const RATTACHE = {
    proto: { c: [[1, 2, 5, 29], [3, 4, 7, 8, 20, 28, 31, 37], [9, 10, 19, 32], [17, 33, 35], [11, 12, 21, 27, 34, 36], [13, 14, 24, 25], [15, 16, 18, 22, 30, 38], [6, 26, 39], [41, 42, 43, 44, 45, 46]], m: [23, 40] },
    ip: { c: [[1, 2, 3, 38, 39], [4, 6, 9, 10, 11, 12, 14, 21, 22, 23, 28, 29, 30, 34, 35, 43, 45, 49, 51], [13, 15, 25, 31, 37, 41, 42, 47], [8, 16, 17, 18, 19, 20, 24, 27, 32, 36, 44, 48, 50], [5, 7, 46]], m: [26, 33, 40],
      n: ['Binaire et masques', 'Réseau, broadcast, hôtes', 'Découper en sous-réseaux', 'Tables de routage', 'Classes, adresses privées'] },
    sql: { c: [[1, 2, 3, 18], [6, 9, 10, 26, 46, 52, 57], [4, 5, 8, 11, 12, 20, 21, 23, 24, 25, 28, 36, 38, 40, 44, 45, 47], [13, 14, 19, 22, 27, 29, 32, 41, 48, 49], [7, 15, 16, 17, 30, 34, 37, 39, 53], [31, 50], [33, 42, 54, 55, 56, 58]], m: [35, 43, 51],
      n: ['Lire un schéma', 'CREATE TABLE', 'SELECT', 'JOIN', 'INSERT, UPDATE, DELETE', 'Injection SQL', 'MERISE'] },
    uml: { c: [[1, 2, 3, 4, 9, 10, 11, 22, 25, 32, 34, 42, 48], [5, 12, 13, 14, 15, 23, 26, 27, 33, 36, 38, 40, 44, 47, 50], [6, 16, 17, 28, 35, 43, 51], [7, 8, 18, 19, 24, 29, 30, 37, 41, 45, 49], [20, 21, 31, 46], [52, 53, 54]], m: [39, 55],
      n: ['Cas d’utilisation', 'Séquence', 'Déploiement', 'Classes', 'Exigences', 'Blocs : bdd et ibd'] },
    wifi: { c: [[1, 2, 3, 5, 6, 12, 15, 26, 28], [7, 8, 9, 27, 31], [4, 10, 11, 13, 19, 20, 21, 24, 30, 32, 34], [18, 22, 33], [14, 16, 17, 23, 29, 35]], m: [25],
      n: ['Bandes, canaux, normes', 'Contrôleur WLC', 'Sécurité Wi-Fi', 'Placer les points d’accès', 'Bilan de liaison'] },
    iot: { c: [[1, 2, 3, 7, 8, 13, 14, 18, 22, 32, 34], [4, 9, 17, 20, 24, 25, 26, 28, 29], [10, 11, 27], [5, 15, 16], [12], [6, 30]], m: [19, 21, 23, 31, 33],
      n: ['MQTT', 'LoRa et LoRaWAN', 'Zigbee, Bluetooth, BLE', '4G, 5G, LTE-M, NB-IoT', 'Cloud, edge, architectures', 'Datasheet en anglais'] },
    secu: { c: [[1, 2, 14, 15, 16, 25, 29, 32, 37], [3, 4, 7, 8, 21, 22, 23, 31], [9, 10, 11, 24, 34, 36], [12, 13, 19, 20, 38], [5, 17, 26, 33], [27, 28, 40], [6, 18, 30, 39, 43], [41, 42, 44]], m: [35],
      n: ['Hachage, chiffrement, signature', 'Pare-feu iptables', 'Cisco ASA et pfSense', 'TLS 1.3', 'Certificats et PKI', 'Mots de passe, VPN', 'RGPD', 'NIS2, ISO 27001, ANSSI'] },
    web: { c: [[4, 6, 7, 24, 35, 41, 42, 46], [1, 8, 39], [2, 3, 9, 10, 11, 12, 13, 19, 20, 21, 22, 25, 28, 30, 31, 34, 40, 43, 47, 48], [5, 14, 37, 44], [15, 16, 17, 18, 23, 26, 27, 32, 33, 36, 38, 45, 50]], m: [29, 49, 51],
      n: ['HTTP et HTTPS', 'Anatomie d’une URL', 'REST : méthodes et codes', 'JSON', 'Token, session, timestamp'] },
    prog: { c: [[1, 2, 3, 7, 8, 19, 28, 31], [9, 20, 36], [5, 13, 14, 32], [4, 10, 11, 12, 18, 21, 22, 23, 33], [6, 15, 16, 26, 30, 34, 39, 40], [17, 24, 27, 35], [41, 42, 45, 46, 47], [43, 48, 52], [38, 44, 49, 51]], m: [25, 29, 37, 50],
      n: ['Classes et objets', 'Héritage', 'Vector, listes, boucles', 'Bits et masques', 'Lire et corriger du code', 'Tests unitaires', 'Sockets TCP et UDP', 'Threads et mutex', 'Machine à états'] },
    bus: { c: [[1, 2, 35], [4, 6, 7, 8, 14, 15, 24, 29], [3, 12, 13, 22, 23, 27, 32], [9, 10, 16, 17, 18, 25, 26, 33], [11, 19, 20, 28, 30], [5, 21, 34]], m: [31],
      n: ['Binaire, décimal, hexa', 'Liaison série, RS232', 'RS485, bus de terrain', 'Modbus', 'I2C et SPI', 'NFC et RFID'] },
    phys: { c: [[1, 2, 13, 25, 26], [3, 4, 6, 7, 21, 27], [15, 16, 17, 29], [9, 10, 20, 32], [8, 18, 28], [5, 11, 12, 19, 23, 30, 31, 34], [14, 24, 35], [36, 37, 40, 46], [38, 41, 42], [39, 43], [44], [47, 48, 49], [50, 51, 52], [53, 54, 55], [56, 57, 58], [59, 60, 61], [62, 63, 64], [65, 66, 67], [68, 69, 70], [71, 72, 73], [45, 74, 75], [33, 76, 77, 78]], m: [22],
      n: ['Caractéristiques d’un signal', 'Décibels', 'Bilan de liaison', 'Débit, Shannon', 'Conversion CAN', 'Filtres, PWM, impulsions', 'Mesures, incertitudes', 'Diviseur, Kirchhoff', 'Capteurs', 'Boucle fermée', 'Moyenne glissante', 'Ondes', 'Lignes, réflectométrie', 'Antennes et PIRE', 'Codage et modulations', 'Déphasage, impédances', 'Thévenin, adaptation', 'Filtres : ordre et Bode', 'Réponse à un échelon', 'Récurrence, RIF et RII', 'Correcteurs P et PI', 'Énergie, autonomie, Wheatstone'] },
    sys: { c: [[1, 2, 6, 7, 19, 23, 26, 27, 31], [8, 9, 24, 28, 32], [3, 12, 13, 30], [10, 11, 18, 25, 33], [4], [16, 17, 34], [5, 14, 15, 20, 21, 22, 29, 35], [36, 37, 38, 39]],
      n: ['Linux et Bash', 'Active Directory, GPO', 'Virtualisation, conteneurs', 'Sauvegardes, PCA, PRA', 'GLPI, normes, méthodes', 'EBIOS RM et AIPD', 'Git et CI/CD', 'Projet, recette, tests'] },
    'm-num': { c: [[1], [2, 3, 4], [5, 6]],
      n: ['Puissances', 'Binaire, hexa, ASCII', 'Boole et Karnaugh'] },
    'm-suites': { c: [[1, 2, 3, 4], [5, 6]],
      n: ['Suites', 'Limite et seuil'] },
    'm-fonc': { c: [[1, 3, 4, 5, 6], [2]],
      n: ['Exponentielle, logarithme', 'Sinusoïdes'] },
    'm-deriv': { c: [[1, 2, 4], [3, 5, 6]],
      n: ['Dérivées', 'Variations, optimisation'] },
    'm-integ': { c: [[1, 2, 3, 4, 5, 6]],
      n: ['Primitives, intégrales'] },
    'm-cplx': { c: [[1, 2, 3, 4, 5, 6]],
      n: ['Nombres complexes'] },
    'm-proba': { c: [[1, 2, 3], [4, 5, 6]],
      n: ['Probabilités', 'Statistiques'] },
    'm-mat': { c: [[1, 2, 3, 4, 5, 6]],
      n: ['Matrices'] },
    'm-oral': { c: [[], [2, 3], [1, 4], [5]],
      n: ['Comment se passe l’oral', 'Les 7 étapes', 'Les mots des critères', 'Deux thèmes en une heure'] },
    'm-outils': { c: [[1], [2], [6], [3], [4], [5]],
      n: ['Outils : suites', 'Outils : fonctions', 'Outils : complexes', 'Outils : matrices', 'Outils : statistiques', 'Outils : probabilités'] },
    'm-prof': { c: [[1], [], [2]],
      n: ['Questions du prof', 'Recherche incomplète', 'Réagir à une erreur'] },
    'a-net': { c: [[1, 2, 3, 4]],
      n: ['Networks and systems'] },
    'a-secu': { c: [[1, 2, 3]],
      n: ['Cybersecurity'] },
    'a-elec': { c: [[1, 2, 3]],
      n: ['Electronics and IoT'] },
    'a-ent': { c: [[1, 2]],
      n: ['Company, teamwork'] },
    'a-job': { c: [[1, 2, 3]],
      n: ['Getting a job'] },
    'a-doc': { c: [[1, 2, 3]],
      n: ['Technical docs'] },
    'a-oral': { c: [[1, 2]],
      n: ['Speaking'] },
    'o-methode': { c: [[1], [2, 3]],
      n: ['Le plan qui marche', 'Supports, voix, temps'] },
    'o-jury': { c: [[1, 2, 3]],
      n: ['Questions du jury'] },
    'o-e5': { c: [[1, 2]],
      n: ['E5 : maintenance'] },
    'o-e6': { c: [[1, 2]],
      n: ['E6 : projet'] },
    'c-corpus': { c: [[2], [1]],
      n: ['Corpus : la méthode', 'Corpus : le verbe'] },
    'c-essai': { c: [[], [1, 2]],
      n: ['Essai : les étapes', 'Essai : quel plan ?'] },
    'c-image': { c: [[1, 2]],
      n: ['Lire une image'] },
    'c-rediger': { c: [[1], [], [2]],
      n: ['Introduction', 'Paragraphe', 'Conclusion, connecteurs'] },
  };
  const MAX = 14; // au-delà, un chapitre occupe deux baies : les voyants restent assez grands pour le doigt
  const ident = (t, n) => t + '-' + String(n).padStart(2, '0');

  // ce qui se lit de loin : le début du titre, sans la liste qui suit
  function abrege(h) { return String(h).replace(/\s*\([^)]*\)/g, '').split(/\s*:\s+/)[0].trim(); }

  function couper(b, out) {
    const n = Math.ceil(b.ex.length / MAX) || 1; if (n < 2) { out.push(b); return; }
    const p = Math.ceil(b.ex.length / n);
    for (let i = 0; i < n; i++) out.push(Object.assign({}, b, { nom: b.nom + ', partie ' + (i + 1), court: b.court + ' ' + (i + 1), ex: b.ex.slice(i * p, (i + 1) * p) }));
  }
  function baiesDe(t, prefixe) {
    const r = RATTACHE[t.id], n = t.ex.length, out = [];
    const c = r ? r.c : t.fiche.map((_, i) => Array.from({ length: n }, (_, k) => k + 1).slice(Math.round(i * n / t.fiche.length), Math.round((i + 1) * n / t.fiche.length)));
    t.fiche.forEach((f, i) => c[i].length && couper({ t: t.id, chap: i, nom: f.h, court: (r && r.n && r.n[i]) || abrege(f.h), ex: c[i].map((k) => ident(t.id, k)), provisoire: !r }, out));
    if (r && r.m && r.m.length) couper({ t: t.id, chap: -1, nom: prefixe ? 'Mélange, ' + prefixe : 'Mélange', court: 'Mélange', ex: r.m.map((k) => ident(t.id, k)) }, out);
    return out;
  }
  /* secteurs (épreuves) > zones (thèmes) > baies (chapitres) > ex (identifiants).
     Les petites épreuves n'ont que quelques chapitres par thème : chacune tient dans une seule zone, qui porte son nom. */
  function secteurs(REV, nom) {
    const T = REV.themes, ep = (e) => REV.epOrder.filter((id) => T[id].ep === e), oral = (id) => /^m-(oral|outils|prof)$/.test(id);
    const groupe = (id, n, L) => ({ id, nom: n, baies: [].concat(...L.map((x) => baiesDe(T[x], T[x].name))) });
    return [
      { id: 'e4', court: 'E4', nom: 'Étude et conception de réseaux', zones: REV.order.map((id) => ({ id, nom: nom ? nom(T[id]) : T[id].name, theme: id, baies: baiesDe(T[id]) })).concat([
        { id: 'blancs', nom: 'Sujets blancs', baies: [].concat(...REV.blancs.map((b) => { const L = []; couper({ blanc: b.id, chap: -1, nom: b.title, court: abrege(b.title).replace(/«\s*|\s*»/g, ''), ex: b.q.map((_, i) => ident('b' + b.id, i + 1)) }, L); return L; })) }]) },
      { id: 'u3', court: 'U3', nom: 'Mathématiques', zones: [groupe('u3', 'Maths', ep('u3').filter((x) => !oral(x))), groupe('u3o', 'Oral de maths', ep('u3').filter(oral))] },
      { id: 'u2', court: 'U2', nom: 'Anglais', zones: [groupe('u2', 'Anglais', ep('u2'))] },
      { id: 'oral', court: 'E5 E6', nom: 'Oraux', zones: [groupe('oral', 'Oraux E5 et E6', ep('oral'))] },
      { id: 'cge', court: 'CGE', nom: 'Culture générale et expression', zones: [groupe('cge', 'Culture générale', ep('cge'))] },
    ];
  }
  // 0 : jamais fait, 1 : à revoir, 2 : réussi. Même règle que les listes d'exercices : c'est le dernier essai qui compte.
  const etat = (s) => (!s ? 0 : s.last === 'ok' ? 2 : s.last === 'ko' ? 1 : 0);
  return { RATTACHE, MAX, ident, abrege, secteurs, etat };
});
