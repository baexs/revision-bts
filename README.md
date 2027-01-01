# Révision E4 — BTS CIEL option A

Application de révision : cours en mots simples avec schémas, 530 exercices corrigés (12 thèmes),
6 sujets blancs (entraînement libre ou **mode examen** noté sur 20), quiz éclair, flashcards à
répétition espacée, Pomodoro, XP / niveaux / série de jours / badges, notes par thème, raccourcis clavier,
un écran **« Aujourd’hui »** qui calcule chaque jour un programme de révision et enchaîne la séance,
et un **Labo d’entraînement** : simulateur réseau façon Packet Tracer (CLI Cisco, IPv6, STP, OSPF,
28 labs auto-corrigés) avec **capture façon Wireshark** (12 exercices d’analyse de trames), code Python /
SQL / C / C++ exécuté dans l’appli (37 exercices), **carte ESP32 virtuelle** programmée en C++ avec
broker MQTT et esclaves Modbus (14 exercices), **physique interactive** (oscilloscope, filtre RC et
Bode, bilans de liaison : 9 exercices), **serveur Linux Debian simulé** (shell Bash, éditeur nano, sudo,
systemctl, cron, isc-dhcp-server, bind9, Apache/Nginx, HTTPS, SSH, iptables/nftables/ufw : 19 labs
d’administration, + un serveur Debian intégrable au simulateur réseau), outils (IP/VLSM, trames,
Modbus, UML) — voir la section 6.

**Autres épreuves du BTS** (v1.5) : des espaces au même format pour l’**U3 Mathématiques** (8 chapitres,
formules en MathML hors connexion, générateur infini d’exercices de calcul corrigés), l’**U2 Anglais**
(vocabulaire technique, documentations, oral, lexique de 193 mots avec prononciation) et la **préparation des
oraux E5 / E6** (méthode, questions du jury, grille d’auto-évaluation, chrono d’entraînement) — voir la section 7.

Elle existe en **deux versions qui partagent exactement le même code** :

| Version | Pour qui | Mises à jour |
|---|---|---|
| **Application Windows** (`.exe`) | ton PC | automatiques, depuis les GitHub Releases |
| **Application web / PWA** | téléphone, tablette, n’importe quel navigateur | automatiques, via GitHub Pages |

Les deux fonctionnent **100 % hors connexion**.

Design « **baie de brassage** » (v1.3) : façade graphite, sérigraphie claire, couleurs de thèmes prises
aux câbles réseau, LED d’état. **Mode sombre et mode clair** (Paramètres › Apparence : automatique,
sombre ou clair) ; polices Barlow, Barlow Condensed et JetBrains Mono embarquées dans `fonts/`
(licence SIL OFL), donc identiques hors connexion.

---

## 1. Installer l’application Windows (utilisateur)

1. Va sur <https://github.com/baexs/revision-bts/releases> et télécharge le dernier
   `Revision-E4-Setup-x.y.z.exe`.
2. Double-clique dessus. Windows peut afficher « Windows a protégé votre ordinateur »
   (l’application n’est pas signée par un certificat payant) : clique **Informations
   complémentaires** → **Exécuter quand même**.
3. Choisis le dossier d’installation → **Installer**. Un raccourci **Révision E4** est créé
   sur le Bureau et dans le menu Démarrer.

Ensuite, tu n’as plus rien à faire : à chaque lancement, l’application regarde s’il existe une
nouvelle version, la télécharge en arrière-plan et affiche **« Mise à jour vX.Y.Z prête »** avec
deux boutons :

- **Redémarrer maintenant** : elle s’installe en quelques secondes et l’appli se relance ;
- **Plus tard** : elle s’installera toute seule quand tu fermeras l’application.

Après une mise à jour, un écran **« Quoi de neuf »** résume les nouveautés.
Dans **Plus → Paramètres** : numéro de version, bouton **Rechercher des mises à jour**,
historique des versions.

**Ta progression est conservée** lors des mises à jour (et même si tu désinstalles puis
réinstalles). Pour la copier sur un autre appareil : **Plus → Sauvegarde → Exporter**, puis
**Importer** de l’autre côté.

Pour désinstaller : *Paramètres Windows → Applications → Révision E4 → Désinstaller*.

---

## 2. Préparer ton PC (développeur, une seule fois)

1. Installe **Node.js** (version LTS) : <https://nodejs.org>.
2. Installe **Git** : <https://git-scm.com>.
3. Dans un terminal PowerShell, va dans le dossier du projet et installe les outils :

```powershell
cd "$HOME\Desktop\revision"
```

```powershell
npm install
```

### Lancer l’appli sans l’installer (pour tester une modif)

```powershell
npm start
```

### Fabriquer le `.exe` sur ton PC

```powershell
npm run build:win
```

L’installateur apparaît dans `dist-desktop\Revision-E4-Setup-x.y.z.exe`
(compter 1 à 3 minutes). Ce `.exe` local ne publie rien sur Internet.

---

## 3. Mettre le projet sur GitHub (une seule fois)

1. Sur <https://github.com>, crée le dépôt **`revision-bts`** sur le compte **baexs**,
   en **Public** (obligatoire : les mises à jour automatiques lisent les Releases sans mot de passe).
   Ne coche rien d’autre (pas de README).
2. Dans PowerShell :

```powershell
cd "$HOME\Desktop\revision"
git init
git add .
git commit -m "Révision E4 v1.0.0"
git branch -M main
git remote add origin https://github.com/baexs/revision-bts.git
git push -u origin main
```

Le fichier `.gitignore` empêche d’envoyer le dossier `cours/` (tes PDF), `node_modules/` et
les `.exe` compilés.

3. Publie la première version (voir la partie 4, en sautant l’étape de changement de version :
   tape simplement les deux commandes ci-dessous).

```powershell
git tag v1.0.0
```

```powershell
git push origin v1.0.0
```

---

## 4. Publier une nouvelle version (à chaque fois)

Tout est automatique à partir du moment où tu envoies un **tag** de version. Exemple pour passer en 1.0.1 :

**Étape 1 — Écris les nouveautés** dans `changelog.json`, en ajoutant un bloc **en haut** de la liste :

```json
[
  {
    "version": "1.0.1",
    "date": "2026-12-05",
    "notes": [
      "Correction de l’exercice SQL n°12.",
      "Nouveau sujet blanc."
    ]
  },
  { "version": "1.0.0", "...": "l’ancien bloc reste en dessous" }
]
```

Ces lignes s’affichent dans l’écran « Quoi de neuf ».

**Étape 2 — Enregistre tes modifications (commit)** :

```powershell
git add -A
git commit -m "Nouveautés de la 1.0.1"
```

**Étape 3 — Change le numéro de version** (une seule commande) :

```powershell
npm version 1.0.1
```

Cette commande change la version dans `package.json`, la recopie automatiquement dans
`version.js` et `sw.js` (version web), fait le commit **et** crée le tag `v1.0.1`.
Tu peux aussi écrire `npm version patch` (1.0.0 → 1.0.1), `npm version minor` (→ 1.1.0)
ou `npm version major` (→ 2.0.0).

**Étape 4 — Envoie sur GitHub** :

```powershell
git push --follow-tags
```

**Et c’est tout.** GitHub Actions (onglet **Actions** du dépôt) :

1. vérifie que le tag correspond à la version de `package.json` ;
2. lance les tests (`npm test`) ;
3. compile le `.exe` sur un Windows de GitHub (`npm run build:win`, ≈ 5 minutes) ;
4. crée **une seule** Release `v1.0.1` (notes tirées de `changelog.json`) avec `Revision-E4-Setup-1.0.1.exe`,
   son `.blockmap` et `latest.yml`, et la marque comme dernière version.

Tu n’as **aucun secret ni mot de passe** à créer : le workflow utilise le `GITHUB_TOKEN` fourni
automatiquement par GitHub Actions. Les applications déjà installées verront la mise à jour à
leur prochain lancement.

> **Le numéro de version n’existe qu’à un seul endroit : `package.json`.** Ne modifie pas
> `version.js` ni la ligne `VERSION` de `sw.js` à la main, ils sont générés.

### Si le workflow échoue

- *« Le tag … ne correspond pas à la version … »* : tu as créé le tag à la main sans changer
  `package.json`. Utilise `npm version` comme à l’étape 3.
- *Erreur 403 / « Resource not accessible by integration »* : dans le dépôt, **Settings →
  Actions → General → Workflow permissions** → coche **Read and write permissions** → Save,
  puis relance le workflow (bouton **Re-run jobs**).
- *« Fichier manquant après la compilation »* : la compilation n’a pas produit le `.exe` ou `latest.yml` ;
  lance `npm run build:win` sur ton PC pour voir l’erreur.
- Relancer un workflow dont la Release existe déjà est sans risque : les fichiers sont **remplacés**
  dans la même Release (pas de doublon).

---

## 5. Version web / PWA (téléphone, tablette)

La même application peut être servie par **GitHub Pages**, depuis le même dépôt :

1. Dans le dépôt : **Settings → Pages** → *Source* : **Deploy from a branch** →
   *Branch* : `main` et `/ (root)` → **Save**.
2. Après 1 à 2 minutes, l’adresse s’affiche : `https://baexs.github.io/revision-bts/`.

Installation :

- **Android (Chrome)** : bouton **Installer l’appli** dans la page (ou menu ⋮ → *Installer l’application*).
- **iPhone / iPad (Safari)** : bouton **Partager** → **Sur l’écran d’accueil**.
- **PC (Chrome ou Edge)** : bouton **Installer l’appli** ou icône à droite de la barre d’adresse.

Ouvre l’appli **une fois avec Internet** : tout est mis en cache, ensuite elle marche sans connexion.
Chaque `git push` met le site à jour ; grâce à `npm version`, la version du service worker
change aussi. Les mises à jour sont **atomiques** : chaque version a son propre cache,
entièrement téléchargé (sans passer par le cache HTTP) avant de prendre la main ; la page
se recharge alors toute seule, après avoir enregistré la progression. L’appli vérifie aussi
les mises à jour quand on revient sur l’onglet et toutes les 30 minutes. `npm version` ajoute
`?v=<version>` aux scripts de `index.html` ; `npm test` vérifie que tout est cohérent.
L’appli Windows, elle, vide ses caches (service workers, Cache Storage, cache HTTP) au premier
démarrage d’une nouvelle version, sans toucher à la progression.

Si tu ajoutes un fichier dans `data/`, ajoute-le dans `index.html`, dans la liste `ASSETS` de `sw.js`
**et** vérifie qu’il est bien couvert par `data/**` dans `package.json` (c’est le cas par défaut).

Tester la version web en local :

```powershell
python -m http.server 8765
```

puis ouvre <http://localhost:8765/>.

## 6. Le Labo d’entraînement

Onglet **Labo** : on pratique comme en TP, et chaque réussite est **vérifiée automatiquement**
(pas de case « j’ai réussi » à cocher). Tout fonctionne hors connexion.

| Outil | Ce qu’il fait réellement |
|---|---|
| **Simulateur réseau** | topologie à glisser-déposer (PC, portable Wi-Fi, serveur, switch, routeur, pare-feu, point d’accès, Internet), câblage port par port, zoom et déplacement (souris ou doigts), sauvegarde / ouverture / export JSON |
| **CLI façon Cisco IOS** | modes `>` `#` `(config)#` `(config-if)#` `(config-vlan)#`…, abréviations (`conf t`, `sh ip int br`), `?`, Tab, historique, `% Invalid input detected` avec le `^`. Commandes : hostname, interface (et `interface range`), ip address, shutdown, vlan / name, switchport mode access/trunk, access vlan, trunk allowed vlan, sous-interfaces + `encapsulation dot1Q`, ip route, NAT (statique, PAT `overload`, pool), ACL standard / étendues / nommées, ip access-group, DHCP (pool, excluded-address), ip helper-address, enable secret, username, line vty + login local + transport input ssh, crypto key, copy run start, reload, show running-config / ip interface brief / vlan brief / ip route / mac address-table / access-lists / interfaces trunk / ip nat translations / arp / cdp neighbors… |
| **Moteur de simulation** | trames Ethernet, ARP, table MAC, VLAN et 802.1Q, routage (connecté, statique, défaut), NAT/PAT, ACL, DHCP + relais, DNS, TCP simplifié (SYN/SYN-ACK/RST), pare-feu à états. Un ping réussit ou échoue **selon la configuration**, et l’appli dit **pourquoi** (« VLAN 10 non autorisé sur le trunk », « aucune route vers… », « refusé par l’ACL 110 »…) |
| **PC du simulateur** | configuration IP (statique / DHCP), invite de commandes : `ipconfig`, `ping`, `tracert`, `arp -a`, `nslookup`, `curl`, `ssh`, `telnet` (session distante sur le routeur avec authentification réelle) |
| **Mode simulation** | les trames voyagent sur les câbles étape par étape, avec le détail de chaque champ (MAC, VLAN, IP, TTL, ports, DHCP…) |
| **IPv6, STP, OSPF, Wi-Fi** (v1.3) | IPv6 : adresses globales et lien-local (EUI-64), découverte des voisins (NDP), `ipv6 unicast-routing`, routes statiques, ping. **Spanning Tree** (PVST) : élection du pont racine, port racine / désigné / bloqué, priorités et coûts, tempête de diffusion si on le désactive. **OSPF** zone unique : voisinages (avec la cause exacte d’un échec : aire, timers, interface passive, masque), plus courts chemins, coût, route par défaut annoncée. **Point d’accès** à plusieurs SSID, chacun relié à un VLAN (trunk 802.1Q). CLI : `ipv6 address`, `ipv6 route`, `show ipv6 route`, `spanning-tree vlan … priority / root primary`, `show spanning-tree`, `router ospf`, `network … area 0`, `passive-interface`, `default-information originate`, `show ip ospf neighbor`, `show ip protocols`, filtres `\| include` |
| **28 labs guidés** | du premier switch aux sujets blancs (Médiathèques, Laiterie, Aquarium), plus 8 labs v1.3 : IPv6 (adressage, routes statiques), STP (boucle, choix du pont racine), OSPF (zone 0, dépannage, route par défaut), Wi-Fi un SSID par VLAN. Chaque lab échoue au départ et réussit une fois corrigé |
| **Capture façon Wireshark** (v1.3) | outil « Sonde » : on pose une sonde sur un câble, toutes ses trames sont capturées. Liste (n°, temps, source, destination, protocole, longueur, info), détail par couches dépliables (Ethernet, 802.1Q, ARP, IPv4, ICMP, TCP, UDP, DHCP, DNS, HTTP, Modbus/TCP, IPv6, ICMPv6), **vue hexadécimale synchronisée**, filtres d’affichage (`ip.addr==`, `arp`, `icmp`, `tcp.port==`, `vlan.id==`, `&&`, `\|\|`, `!`…), export **.pcap** lisible par le vrai Wireshark (sommes de contrôle correctes). Vraie poignée de main TCP, requête HTTP et Modbus TCP (`curl`, `mbpoll` sur les PC) |
| **12 exercices d’analyse de trames** | ARP, TTL, poignée de main TCP, DHCP DORA, deux pannes de ping à diagnostiquer, DNS puis HTTP, Modbus TCP, étiquettes 802.1Q, NAT vu d’Internet, RST, écriture de filtres ; la correction est calculée à partir de la capture |
| **Code Lab** | éditeur CodeMirror ; **Python** (Pyodide), **SQL** (SQLite, bases des sujets), **C et C++** (vrai compilateur **Clang 22**). Console avec `input()` / `cin`, erreurs du compilateur cliquables, arrêt, temps limite |
| **37 exercices de code** | tests cachés, indice ciblé par test raté, solution débloquée après un essai |
| **Terminal Linux simulé** | fichiers, droits, utilisateurs, `ip`, `ping`, services, journaux, tubes, et **iptables** (INPUT / OUTPUT / FORWARD, politiques, états) + 10 exercices rapides |
| **Administration Linux (v1.4)** | 19 labs auto-corrigés sur un serveur Debian simulé (voir ci-dessous) |
| **Outils** | calculateur IP / VLSM pas à pas, décodeur de trames (Ethernet, 802.1Q, ARP, IP, TCP, UDP, ICMP, Modbus RTU/TCP + CRC), constructeur Modbus, conversions + interrupteurs DIP, éditeur UML vérifié, générateur infini d’exercices |
| **« Ouvrir dans le labo »** | sur les exercices de l’appli qui contiennent du SQL, du Python, du C/C++ ou des règles iptables |
| **Carte ESP32 virtuelle** (v1.3) | programmée en C++ Arduino (`pinMode`, `digitalWrite`, `analogRead`, `analogWrite`, `delay`, `millis`, `attachInterrupt`, `Serial`, `WiFi`, `PubSubClient`, `LiquidCrystal_I2C`…), en temps virtuel exact. Composants : LED, bouton, potentiomètre, capteur LM35, débitmètre à impulsions, relais, écran LCD 16×2. Moniteur série, erreurs en français avec le numéro de ligne |
| **Broker MQTT et bus Modbus** (v1.3) | broker simulé (topics, jokers `+` et `#`, QoS 0/1/2 avec chaque paquet PUBACK / PUBREC / PUBREL / PUBCOMP, retain) et client graphique ; trois esclaves Modbus virtuels (RTU avec CRC, TCP avec MBAP, exceptions) interrogés avec le constructeur de trames |
| **14 exercices IoT** | clignotant, bouton, PWM, LM35, alarme, débitmètre par interruption, LCD, publication et abonnement MQTT, filtre à jokers, message retenu, lecture / écriture Modbus RTU, Modbus TCP |
| **Physique interactive** (v1.3) | oscilloscope 2 voies (calibres, base de temps, déclenchement, couplage AC, mesures automatiques : Vpp, Vmax, Vmin, moyenne, efficace, période, fréquence, rapport cyclique, déphasage) relié à un générateur (sinus, carré, triangle, PWM, bruit) ; filtre RC passe-bas / passe-haut avec diagramme de Bode tracé en direct ; bilans de liaison radio (Friis) et fibre optique ; 3 exercices guidés par outil |

### Planning « Aujourd’hui » (v1.3)

L’écran **Aujourd’hui** propose chaque jour un programme (1 h 30 par défaut, réglable de 30 min à 3 h)
calculé à partir de **tes erreurs**, de ton **taux de réussite par thème**, des **flashcards à revoir**
et de la **date d’examen** (celle notée dans « Mes épreuves », sinon le premier jour des écrits comme repère). Plus
l’examen approche, plus le programme se concentre sur les erreurs et les réflexes ; loin de l’examen, il
ajoute des labs et couvre les thèmes peu vus. **Commencer la séance** enchaîne les étapes (erreurs,
exercices des thèmes faibles, lab, flashcards, quiz) puis affiche un **bilan** (durée, réussite, XP).

### Poids et chargement

Rien n’est chargé au démarrage : le Labo et ses moteurs sont téléchargés **à la première
utilisation**, puis gardés en cache pour le hors-ligne (bouton « Télécharger les moteurs » sur
l’accueil du Labo pour tout préparer d’avance). Dans l’application Windows, tout est déjà inclus.

La v1.3 ajoute ≈ 400 Ko de JavaScript (capture, IPv6/STP/OSPF, IoT, physique), chargés seulement à
l’ouverture de l’outil concerné ; au démarrage de l’appli, elle n’ajoute que ≈ 25 Ko (planning
« Aujourd’hui »).

| Moteur | Licence | Taille (compressée) |
|---|---|---|
| CodeMirror 6 (`lab/cm.js`) | MIT | 0,6 Mo |
| Pyodide 314.0.8 (`vendor/pyodide/`) | MPL-2.0 (CPython : PSF) | 13 Mo (≈ 6 Mo) |
| sql.js 1.17 (`vendor/sqljs/`) | MIT | 0,7 Mo |
| Clang/LLD 22 YoWASP (`vendor/clang/`) | ISC + Apache-2.0 avec exception LLVM | 92 Mo (≈ 27 Mo) |
| browser_wasi_shim 0.4.2 (`vendor/wasi/`) | MIT / Apache-2.0 | 0,04 Mo |

### Sécurité (garanties et limites)

- Le code de l’élève tourne **dans le bac à sable du navigateur** (WebAssembly, Web Workers) :
  pas d’accès aux fichiers de l’ordinateur, pas de réseau depuis Python ou C/C++, pas de privilèges.
  Ce n’est **pas** une machine virtuelle : c’est l’isolation standard d’une page web.
- Chaque programme a un **temps limite** (Python 8 s, C/C++ 5 s), une **sortie plafonnée** (200 Ko),
  une mémoire plafonnée pour le C/C++ (64 Mo) et peut être **arrêté** à tout moment.
- Dans l’appli Windows, la CSP n’ajoute que `'wasm-unsafe-eval'` (compilation WebAssembly, pas `eval`)
  et le protocole `app://` n’accepte que les fichiers de `lab/` et `vendor/` (aucune remontée `..`).
- La saisie clavier interactive (`input()`, `cin`) utilise `SharedArrayBuffer`, qui exige une page
  « isolée » (en-têtes COOP/COEP ajoutés par l’appli Windows et par le service worker). Lors de la
  toute première visite du site web, avant que le service worker soit actif, on passe par la zone
  « Entrée standard » (les lignes sont envoyées au programme à l’avance).

### Limites connues

- **C++** : vrai Clang (C++17, STL complète) mais **sans exceptions** (`throw`/`try` refusés), sans
  threads ni sockets ; les fichiers sont dans un disque virtuel. Premier usage : téléchargement de
  ≈ 27 Mo, compilation ≈ 1,5 à 3 s.
- **Réseau** : simulation pédagogique, pas un vrai IOS. STP en PVST simplifié (pas de RSTP réel ni de
  BPDU dans la capture), OSPF limité à une seule aire, IPv6 sans DHCPv6 ni SLAAC (adresses saisies à la
  main ou en EUI-64) ; pas de RIP, VTP, port-security ni QoS ; le pare-feu se règle par un tableau.
- **Capture** : pas de TLS (HTTPS n’échange que la poignée de main TCP), pas de fragmentation IP, une
  seule requête HTTP par connexion.
- **Carte ESP32** : un **interpréteur** du C++ Arduino, pas le compilateur Clang. Choix délibéré : le temps
  virtuel est exact et reproductible (les corrections automatiques en dépendent), le programme démarre
  instantanément et rien n’est à télécharger. Contreparties : pas de pointeurs (sauf `char*` et `byte*`
  en paramètre), pas de `struct`, de classes ni de macros à paramètres ; seules les bibliothèques
  listées plus haut sont simulées.
- **Physique** : signaux idéaux (pas de bruit de mesure ni de bande passante de l’oscilloscope).
- **Serveur Linux** : simulé (pas une vraie machine). Le shell Bash, les services et leurs fichiers de configuration sont
  réellement analysés, mais seules les commandes listées par `help` existent ; vi/vim ouvrent nano, `-f` (suivi en
  direct) n’est pas simulé, `avance` remplace l’attente réelle pour cron.
- La version « un seul fichier » (`revision-un-fichier.html`) ne contient pas le Labo.

### Administration Linux (v1.4)

**Labo → Administration Linux** : un serveur **Debian 12 simulé** (srv-ciel, 192.168.1.20) et **19 labs
progressifs**. Chaque lab part d’une machine préparée (paquet installé mais en panne, fichier erroné…) ; la
vérification travaille sur une **copie** de la machine : elle peut la redémarrer, lancer un script, faire
passer une semaine (cron) ou simuler un PC du réseau, sans toucher à ton travail.

| Domaine | Labs |
|---|---|
| Comptes et droits | comptes et groupes (useradd, passwd, verrouillage) · dossier partagé setgid + sticky · umask · délégation sudo (visudo, NOPASSWD) |
| Services et journaux | service en panne (systemctl status, journalctl -xeu) · enquête dans auth.log · survivre au redémarrage (enable, iptables-persistent) |
| Scripts et cron | script Bash de sauvegarde (uid, tar, code de retour) · planification cron (avance 7j pour vérifier) |
| Serveurs réseau | isc-dhcp-server (dhcpd.conf) · réservations par MAC · bind9 zone directe (A, CNAME, MX) · zone inverse (PTR, point final, série) |
| Serveurs web | Apache : deux hôtes virtuels (+ droits www-data) · HTTPS auto-signé + redirection 301 · Nginx à côté d’Apache (conflit de port) |
| Sécurité | durcir SSH (port, root, clés, StrictModes) · ufw · nftables persistant |

Dans le terminal : `nano FICHIER` ouvre un **éditeur nano** coloré selon le type de fichier (^O enregistrer,
^X quitter, ^W chercher, ^K/^U couper/coller) ; `poste dhcp`, `poste nslookup`, `poste curl`, `poste ssh`
simulent un PC du LAN (`--ip 203.0.113.9` : depuis Internet, pour tester le pare-feu) ; `avance 1j` fait passer
le temps ; `quand "30 2 * * 1-5"` explique une planification cron.

**Dans le simulateur réseau**, un serveur peut devenir un vrai Debian (onglet Services → *Installer Debian sur ce
serveur*, puis onglet **Terminal Linux**) : les PC du schéma obtiennent leur bail de son `dhcpd.conf`, résolvent
les noms de sa zone bind9, ouvrent les pages d’Apache/Nginx, et son pare-feu (iptables, nftables, ufw) s’applique.
Le lab réseau « Serveur Linux : DHCP, DNS et web pour le LAN » le met en pratique.

### Pour le développeur

```powershell
npm install
```

```powershell
npm run build:lab
```

`build:lab` régénère `lab/cm.js` (éditeur) et `vendor/` (moteurs, avec élagage des en-têtes Clang
inutiles) à partir de `node_modules`. Ces fichiers sont versionnés : le site GitHub Pages et
l’appli Windows les servent tels quels.

```powershell
npm test
```

`npm test` lance les tests Node : moteur réseau et CLI, les 28 labs (échec au départ → réussite
une fois corrigés → toujours réussis après sauvegarde/rechargement), IPv6 / STP / OSPF / Wi-Fi, la
capture (octets et sommes de contrôle, filtres, export .pcap, 12 exercices), les 37 exercices de code
exécutés dans les **vrais** moteurs (Pyodide, Clang + WASI, SQLite), le simulateur IoT (interpréteur
C++, temps virtuel, interruptions, MQTT, Modbus, 14 exercices), la physique (mesures, filtre RC,
bilans, 9 exercices), le planning « Aujourd’hui », le terminal, les outils, le générateur et l’UML, et le design (contrastes
WCAG des deux thèmes, polices hors ligne, icônes) (≈ 2 minutes).

Les fichiers `.pcap` produits ont été vérifiés avec le vrai `tshark` (Wireshark 4) : aucune somme de
contrôle fausse, aucune trame mal formée.

| Fichier | Rôle |
|---|---|
| `lab/core.js`, `lab/lab.css` | accueil du Labo, chargement à la demande, console, stockage (`btsE4lab.v1`) |
| `lab/net/` | `engine.js` (simulation, IPv6, STP, OSPF), `cli.js` (IOS), `pc.js` (invite des PC), `labs.js` (labs), `ui.js` (interface), `pcap.js` (encodage des trames, filtres, .pcap), `capex.js` (exercices de capture), `wire.js` (fenêtre de capture) |
| `lab/iot/` | `cpp.js` (interpréteur C++ Arduino), `board.js` (carte ESP32), `mqtt.js` (broker), `modbus.js` (esclaves), `iotex.js` (exercices), `ui.js` |
| `lab/phys/` | `engine.js` (générateur, mesures, filtre RC, bilans), `physex.js` (exercices), `ui.js` |
| `lab/code.js`, `lab/runners.js`, `lab/*-worker.js` | Code Lab, exécution Python / C / C++ / SQL |
| `lab/codeex.js`, `lab/sqldb.js` | exercices de code et bases d’exemple |
| `lab/term.js`, `lab/tools.js`, `lab/gen.js`, `lab/uml.js` | terminal, outils, générateur, UML |
| `lab/linux/` | serveur Debian simulé : `shell.js` (Bash, nano, fichiers), `admin.js` (comptes, sudo), `svc.js` (apt, systemctl, journalctl, cron), `net.js` (DHCP, bind9, dig, poste), `web.js` (Apache, Nginx, openssl, curl), `ssh.js`, `fw.js` (nftables, ufw), `labs.js` (19 labs), `ui.js` (terminal, éditeur nano), `bridge.js` (lien avec le simulateur réseau), `all.js` (chargement sous Node) |
| `scripts/build-lab.js`, `scripts/lab/` | construction de l’éditeur et des moteurs |
| `tests/` | tests automatiques (`npm test`) |


---

## 7. Les autres épreuves (v1.5)

Menu **Autres épreuves** (barre latérale, ou page *Thèmes*) : chaque espace reprend le format de l’E4 — cours
**en mots simples**, « Comment c’est demandé », **fiche mémo**, **pièges**, exercices 🟢🟠🔴 corrigés pas à pas
avec « Ce qu’on te demande en mots simples », **flashcards** et **quiz** (sélecteur « U3 : toute l’épreuve »,
« U2 : toute l’épreuve »…). Ces contenus **ne comptent pas** dans la progression E4, le planning « Aujourd’hui »,
ni le quiz « Tout le programme E4 ».

| Espace | Contenu | Outils |
|---|---|---|
| **U3 Mathématiques** | numération et logique (bases, puissances, Boole, De Morgan, Karnaugh) · suites · fonctions exp et ln, sinusoïdales · dérivation · primitives et intégrales (valeur moyenne, efficace) · nombres complexes (impédances) · probabilités et statistiques · calcul matriciel ; 48 exercices, chacun relié à l’informatique ou aux réseaux, d’après les cours du dossier `cours/` | **générateur infini** : 22 types d’exercices (binaire, hôtes d’un réseau, suites, charge d’un condensateur, dérivées, intégrales, module, impédance, loi binomiale, déterminant…), réponse vérifiée (virgule, fraction acceptées), correction pas à pas, statistiques par type |
| **U2 Anglais** | réseau · cybersécurité · électronique · entreprise · *getting a job* (CV, entretien) · lire une documentation technique · expressions pour l’oral ; 20 exercices | **lexique** de 193 mots et expressions (filtre, 🔊 prononciation), **flashcards** anglais → français et français → anglais avec bouton 🔊 |
| **E5 / E6 oraux** | construire et présenter son oral · questions du jury (méthode en trois temps, que dire quand on ne sait pas) · E5 exploitation et maintenance · E6 projet, données et cybersécurité | **grille d’auto-évaluation** (6 critères, note sur 20, historique des répétitions) · **chrono** avec repères de temps et signal sonore (formats 10+20, 15+15, 20+25 min, pitch de 3 min, personnalisé) |

**Oral de maths (v1.6)** — dans l’espace U3, une section mise en avant : méthode en 7 étapes, fiches outils,
questions du prof, **sujets d’oral générés** (deux thèmes, une décision à plusieurs critères, correction en 7 étapes),
**simulation** (préparation 1 h avec repères à 5/10/35/45/55 min, exposé et entretien réglables) et **grille /20**
(5 compétences × 4 niveaux) avec une checklist de 10 contrôles. Fichiers : `data/ep_moral.js` (contenus, grille,
formats du chrono) et `data/ep_msujet.js` (générateur de sujets).

**CGE (v1.6.1)** — espace « Culture générale et expression » (`data/ep_cge.js`) : questions sur corpus, essai,
lecture d’image, modèles rédigés, connecteurs, et un **chrono d’épreuve** (3 h ou 4 h) qui enchaîne les étapes.

**Mes épreuves (v1.6.1)** — menu *Tableau de bord* : chaque élève saisit ses épreuves (date, heure, salle).
C’est stocké **uniquement sur son appareil** (localStorage), rien n’est dans le dépôt ni envoyé ; compte à rebours
jusqu’à la prochaine épreuve (aussi rappelée sur l’accueil) et lien direct vers la partie de l’appli à réviser.

- **Formules (v1.7)** : écrites en TeX dans les données (`\( … \)` en ligne, `\[ … \]` centrées, calculs alignés avec
  `\begin{aligned}`, unités en `\,\text{V}`, virgule décimale `{,}`) et rendues par **KaTeX** (licence MIT), copié avec
  ses polices dans `vendor/katex/` : hors connexion dans la PWA (cache du service worker), l’appli Windows et la version
  un fichier. Si KaTeX échoue, `math.js` prend le relais (MathML). Chaque formule a une étiquette lisible par les
  lecteurs d’écran. `node scripts/formules.js` vérifie toutes les données : aucune erreur KaTeX et aucune formule restée
  en texte brut (aussi contrôlé par `npm test`).
- **Physique de l’E4 (v1.7)** : 11 sections ajoutées au thème physique (ondes, lignes, antennes et PIRE, codage et
  modulations, régime sinusoïdal, Thévenin, filtres et Bode, échelon, filtrage numérique, asservissement, énergie et
  profondeur mémoire), 31 exercices, 9 types de physique dans le générateur (`#phys/gen`) et un chrono « partie
  physique » 1 h 30 / E4 complète 6 h (`#phys/chrono`). Tableau de couverture du référentiel :
  `docs/couverture-physique-E4.md`.
- **Prononciation** : synthèse vocale du navigateur / de Windows (`speechSynthesis`), voix anglaise si elle est
  installée (Windows : *Paramètres › Heure et langue › Voix*), sinon voix par défaut.
- **Modalités** (durées, coefficients, CCF ou ponctuel) : les durées proposées par le chrono sont **indicatives** ;
  celles de ta convocation font foi.

## 8. Compte et synchronisation (v2.0, facultatif)

Sans compte, l’appli marche **exactement comme avant** : la progression reste dans le navigateur
(`localStorage` « btsE4rev.v1 ») ou l’appli Windows. Avec un compte **Google ou GitHub** (rien d’autre, aucun mot de
passe chez nous), la progression est synchronisée entre appareils via **Supabase**. Tant que `sync-config.js` est
vide, la connexion est masquée.

- **Mise en service** : suivre pas à pas `docs/configuration-connexion.md` (projet Supabase, applications OAuth
  Google et GitHub, URL de redirection exactes, script SQL `supabase/schema.sql`), puis recopier **uniquement** l’URL
  du projet et la clé publique (`sb_publishable_…` ou « anon ») dans `sync-config.js` et lancer
  `node scripts/sync-version.js` (régénère la CSP avec le domaine Supabase).
- **Coût : 0 €**, uniquement des offres gratuites et sans carte bancaire (Supabase *Free* : 50 000 comptes
  actifs par mois, base de 500 Mo ; Google et GitHub OAuth gratuits). Un projet Supabase gratuit **se met en
  pause après une semaine sans utilisation** : la progression reste sur les appareils, et il suffit de cliquer
  sur *Restore project* dans le tableau de bord pour que tout se resynchronise.
- **Ce qui est stocké** : une ligne par compte dans la table `progress` (identifiant du compte, progression JSON
  ≤ 512 Ko, date). **Row Level Security** : chacun ne lit, crée, modifie et supprime **que sa ligne** ; sans compte,
  rien n’est accessible. « Supprimer mon compte » appelle `delete_my_account()` (supprime la ligne et le compte).
- **Fusion** (`sync-core.js`) : par élément (exercice, carte, note…), la modification la plus récente gagne ; les
  historiques sont réunis et les compteurs gardent le maximum ; une suppression récente est mémorisée. Écran de
  confirmation si les deux progressions sont remplies et très différentes (les deux versions sont sauvegardées avant).
- **iPhone / iPad, appli ajoutée à l’écran d’accueil** : iOS n’y partage pas le stockage avec Safari, et une
  redirection vers Google partirait dans une vue Safari sans le secret PKCE. La connexion s’ouvre donc dans une
  fenêtre de l’appli (ouverte pendant le toucher), qui termine l’échange, prévient l’appli et se ferme. Si le
  retour arrive malgré tout dans un contexte sans secret, un message explique quoi faire. L’adresse de démarrage
  de la PWA (`…/index.html`) est ramenée à l’adresse exacte de la liste blanche (`…/`), sans joker.
- **Choix du compte (v2.1)** : chaque connexion demande le compte (`prompt=select_account`, transmis par Supabase à
  Google et à GitHub) ; « Changer de compte » déconnecte puis relance la connexion avec le sélecteur. Le compte est
  affiché avec le logo du fournisseur (SVG intégré, aucune image externe), l’e-mail ou le pseudo et l’heure de
  la dernière synchronisation.
- **Écran de bienvenue 2.x** (`welcome.js`) : une seule fois par appareil (clé `btsE4welcome.v2`), jamais si
  l’appareil est connecté ; « Continuer sans compte » a la même taille que Google / GitHub et ne contacte aucun
  serveur ; Échap ou « Passer » à tout moment ; à revoir depuis *Plus*.
- **Envoi** (`sync-cloud.js`) : regroupé quelques secondes après les changements, au passage en arrière-plan et au
  retour du réseau ; hors ligne, les changements attendent.
- **Sécurité** : seule la clé publique est dans le code (jamais `service_role`, `sb_secret_…` ni secret OAuth : un
  test fait échouer `npm test` sinon) ; connexion **PKCE** ; redirection uniquement vers une adresse de la liste
  blanche ; **CSP** stricte générée par `scripts/csp.js` (scripts locaux uniquement, `connect-src` limité au projet) ;
  appli Windows : connexion dans le **navigateur du système**, retour par la page `connexion-appli.html` (GitHub Pages), qui rouvre l’appli par `revision-e4://auth/callback`
  vérifié par le processus principal. La version « un fichier » n’a pas de connexion.
- **Tests** : `tests/sync-merge.test.js` (fusion : appareil vide, compte vide, conflits, hors ligne, suppressions),
  `tests/sync-rls.test.js` (règles RLS rejouées dans un vrai PostgreSQL avec PGlite : deux comptes, sans compte,
  taille et format), `tests/sync-security.test.js` (secrets, CSP, redirections, pont Windows, échappement).

## Confidentialité

Règles de confidentialité publiques (données stockées, où, pourquoi, durée, export, suppression, contact) :
<https://baexs.github.io/revision-bts/confidentialite.html> — fichier `confidentialite.html`, page statique sans
JavaScript, aussi liée depuis l’appli (*Plus*, en bas de page). C’est l’adresse à donner à Google pour l’écran de
consentement OAuth.

## Contenu du dossier

| Fichier / dossier | Rôle |
|---|---|
| `index.html`, `app.css`, `app.js` | l’application (commune au web et à Windows) |
| `data/*.js` | cours, exercices, sujets blancs, quiz, schémas ; `data/planner.js` calcule le programme « Aujourd’hui » |
| `data/ep_*.js` | autres épreuves : `ep_meta.js` (les 3 espaces), `ep_math.js` (U3), `ep_gen.js` (générateur d’exercices de calcul), `ep_eng.js` (U2 et lexique), `ep_oral.js` (oraux, grille, formats du chrono) |
| `vendor/katex/` | KaTeX 0.19.1 (licence MIT, `LICENSE.txt`) et ses polices woff2 : rendu des formules hors connexion |
| `math.js` | convertisseur TeX → MathML, secours si KaTeX échoue |
| `scripts/formules.js` | contrôle de toutes les formules : rendu KaTeX sans erreur, aucune formule en texte brut |
| `data/t_phys2.js` | compléments de physique E4 (sections, exercices, formats du chrono 1 h 30 / 6 h) |
| `docs/couverture-physique-E4.md` | tableau de couverture des capacités de physique de l’E4 (option A) |
| `scripts/anti-copie.js` | vérifie qu’aucun texte des supports de `cours/` n’est repris sur plus de 6 mots (aussi lancé par `npm test` quand `cours/` et `pdftotext` sont présents) |
| `design-demo.html`, `design-demo/` | page de démonstration des trois directions visuelles proposées pour la v1.3 ; la direction A « baie de brassage » a été retenue (page non incluse dans l’appli) |
| `sync-config.js` | configuration **publique** de la connexion (URL du projet Supabase et clé publique ; vide = connexion masquée) |
| `welcome.js` | écran de bienvenue 2.x (logique testée, logos Google / GitHub intégrés) |
| `sync-core.js`, `sync-cloud.js` | fusion de la progression (sans réseau, testée) et connexion / synchronisation Supabase |
| `vendor/supabase/` | supabase-js 2.120.0 (licence MIT) copié en local : aucun script externe |
| `supabase/schema.sql` | table `progress`, règles RLS et fonction de suppression du compte, à coller dans Supabase |
| `docs/configuration-connexion.md` | mise en service pas à pas de la connexion (Supabase, Google, GitHub) |
| `scripts/csp.js` | génère la politique de sécurité du contenu de `index.html` (aussi appliquée par l’appli Windows) |
| `confidentialite.html` | règles de confidentialité publiques (page statique, sans JavaScript) |
| `connexion-appli.html`, `connexion-appli.js` | page de retour de la connexion depuis l’appli Windows : transmet le code à l’appli (revision-e4://), l’efface de l’adresse et affiche « Connexion réussie » |
| `changelog.json` | notes de version (« Quoi de neuf ») |
| `version.js` | numéro de version, **généré** depuis `package.json` |
| `sw.js`, `manifest.webmanifest`, `icons/` | partie PWA (hors-ligne, installation) |
| `desktop/` | partie Windows : `main.js` (fenêtre, mises à jour), `preload.js`, `splash.html` |
| `build/icon.ico` | icône de l’`.exe` et de l’installateur |
| `fonts/` | polices embarquées (Barlow, Barlow Condensed, JetBrains Mono, licence OFL dans `fonts/LICENSE.txt`) |
| `scripts/build-icons.js` | régénère toutes les icônes (`icons/`, `build/icon.ico`, `build/icon.png`) : `npm run build:icons` |
| `scripts/sync-version.js` | recopie la version de `package.json` dans `version.js` et `sw.js` |
| `.github/workflows/release.yml` | compile et publie le `.exe` quand on pousse un tag `v…` |
| `package.json` | **la** version, et les réglages de l’installateur |
| `revision-un-fichier.html` | toute l’application en un seul fichier HTML, à copier où tu veux (régénéré par `npm version`, ou à la main avec `npm run build:single`) |
| `scripts/build-single.js` | fabrique `revision-un-fichier.html` |

## Bon à savoir

- **Nom du fichier sans accent** : l’installateur s’appelle `Revision-E4-Setup-…exe` (sans « é »)
  parce que GitHub renomme les fichiers accentués des Releases, ce qui casserait les mises à jour.
  L’application, les raccourcis et la fenêtre s’appellent bien **Révision E4**.
- **Sécurité** : la page tourne isolée (`contextIsolation` activé, `nodeIntegration` désactivé,
  `sandbox`), sans aucun accès aux fichiers du PC. Elle ne peut appeler que 4 fonctions :
  infos de version, rechercher / installer une mise à jour, suivre leur état.
- **Données** : la progression est dans `%APPDATA%\Révision E4` (clé `btsE4rev.v1`, même
  format que la version web). Elle n’est pas effacée à la désinstallation.

## Outils rapides

La recherche (touche `/`) et la page `#outils` répondent tout de suite : adresse IP et masque, conversions, débits, dBm, ports,
commandes, formules, sigles, mots d’anglais. Le moteur est `data/quick.js` (sans affichage, testé sous Node) et les fiches sont
dans `data/quickref.js`. Pour ajouter une commande, un port, une formule ou un sigle : compléter `data/quickref.js`, puis lancer
`node --test tests/quick.test.js` (les commandes Cisco y sont tapées dans le simulateur, les requêtes SQL exécutées, chaque
formule recalculée dans les deux sens).

La suite prévue est dans [docs/FEUILLE-DE-ROUTE.md](docs/FEUILLE-DE-ROUTE.md).

## Raccourcis clavier (PC)

Appuie sur **?** dans l’application : `/` recherche, `H` accueil, `T` thèmes, `F` flashcards,
`Q` quiz, `E` erreurs, `P` Pomodoro, `I` / `C` indice / correction, `R` / `Z` réussi / raté,
`1-4` réponses du quiz et notes des flashcards.
