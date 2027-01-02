/* ===================== BARÈME DES SUJETS BLANCS =====================
   Une ligne par question : numéro | points élément attendu | points élément attendu…
   Le total de chaque ligne est celui de la question (vérifié par tests/baremes.test.js).
   Ce barème est celui de l'appli : il aide à se corriger, ce n'est pas un barème officiel. */
(function () {
var B = {
1: `
1 | 1 include, d’« Acquitter une alerte » vers « S’authentifier » | 1 extend, d’« Exporter en PDF » vers « Consulter l’historique »
2 | 0,5 Un héritage entre l’Administrateur et le Technicien | 0,5 Le triangle vide est du côté du Technicien
3 | 1 Un loop sur les chambres 1 à 6 | 1 Un alt : réponse reçue, sinon pas de réponse en 200 ms | 1 Un opt « hors seuils », placé dans la branche où le boîtier a répondu | 1 Les messages : lecture des registres, envoi de la mesure, création des alertes
4 | 1 Les cardinalités : 1 à 1, 1 à 1..6, 1 à 0..* | 1 Les protocoles : HTTPS, Modbus RTU sur RS485, HTTPS
5 | 0,5 30 hôtes pour le VLAN 30 et 14 pour le VLAN 40 | 0,5 Il en faut 10 : c’est suffisant
6 | 0,5 Réseau 172.16.40.0 | 0,5 Masque 255.255.255.240 | 0,5 Broadcast 172.16.40.15 | 0,5 Plage de .1 à .14, donc la passerelle .14 est correcte
7 | 1,5 Les quatre VLAN, connectés, avec le bon masque et la bonne sous-interface | 0,5 203.0.113.0/30, connecté sur eth0 | 1 La route par défaut, vers 203.0.113.1
8 | 1 La sécurité : un objet compromis n’atteint pas les postes | 1 Un second argument : broadcast séparé, ou flux maîtrisés
9 | 0,5 La politique FORWARD à DROP | 0,5 Les réponses autorisées : ESTABLISHED,RELATED | 1 La passerelle seule vers le serveur, TCP 443 | 1 Le VLAN 20 vers le serveur, TCP 443 | 1 La chaîne FORWARD, parce que les paquets traversent FW
10 | 1 Le Discover est un broadcast, il ne traverse pas le routeur | 1 Un relais DHCP vers 172.16.30.5 | 1 L’étendue, de .21 à .253 | 1 Le masque, la passerelle .254 et le DNS
11 | 1,5 TLS 1.3 : supported_versions dans le Server Hello, ou la suite 0x1302 | 1,5 PSK acceptée : pre_shared_key dans le Server Hello | 1 L’intérêt : une reconnexion plus rapide
12 | 0,5 Esclave 03 | 0,5 Fonction 04 | 0,5 Départ 00 00 | 0,5 Deux registres : 00 02
13 | 1 0xFFE2 est reconnu comme négatif, soit −30 | 1 −3,0 °C | 1 La porte est ouverte | 1 Une alerte : température trop basse
14 | 1 11 bits par caractère en 8E1 | 1 88 bits, soit environ 4,58 ms
15 | 1 Les quatre attributs, privés et bien typés | 1 Le constructeur | 1 Le mutateur, qui divise par 10 en gardant le signe | 1 horsSeuils, qui compare aux deux seuils
16 | 1 Les deux octets assemblés, poids fort d’abord | 1 La conversion signée | 0,5 La division par 10 | 1,5 Trois tests justes, dont −3,0 et +5,2
17 | 0,5 Aux deux extrémités du bus | 0,5 Pour éviter les réflexions du signal
18 | 1 idAlerte, clé primaire auto-incrémentée | 1 Les autres colonnes bien typées, avec fin qui accepte NULL | 1 La clé étrangère vers Chambre
19 | 0,5 INSERT INTO Mesure, avec la liste des colonnes | 0,5 Les valeurs, dans le même ordre
20 | 1 Le nom, la température et l’horodatage | 1 La jointure entre Mesure et Chambre | 2 La dernière mesure de chaque chambre : MAX(horodatage) pour cette chambre
21 | 0,5 POST et le bon chemin | 0,5 L’en-tête Host | 0,5 La clé, dans X-API-Key | 0,5 Content-Type: application/json | 0,5 Le corps JSON juste | 0,5 Le code 201
22 | 0,4 a) 403 | 0,4 b) 401 | 0,4 c) 409 | 0,4 d) 404 | 0,4 e) 200
23 | 0,5 Une première obligation | 0,5 Une deuxième obligation | 0,5 Une troisième obligation | 0,5 Une mesure technique
24 | 0,5 La formule, avec l’étendue de 100 °C | 0,5 12,64 mA
25 | 1 3,16 V | 1 N vaut environ 647
26 | 1 4 V pour 100 °C, soit 40 mV par °C | 1,5 Un pas vaut environ 0,12 °C | 0,5 L’exigence est respectée | 1 Une autre source d’erreur
27 | 1,5 Les pertes : environ 70,25 dB | 1,5 La puissance reçue : environ −70,3 dBm | 1 C’est insuffisant pour −67 dBm`,
2: `
1 | 2 Le siège : 192.168.64.0/23, masque, plage et broadcast | 2 Le Nord : 192.168.66.0/25, masque, plage et broadcast | 2 Le Sud : 192.168.66.128/26, masque, plage et broadcast
2 | 1 Le LAN du siège, connecté | 1 Les deux tunnels, 10.255.0.0/30 et 10.255.0.4/30 | 0,5 Le réseau 81.12.4.0/29, sur wan0 | 1 La route vers le Nord, par 10.255.0.2 | 1 La route vers le Sud, par 10.255.0.6 | 0,5 La route par défaut, par 81.12.4.1
3 | 1 Les certificats, parce qu’on peut les révoquer un par un | 1 Le VPN ne suffit pas : il faut filtrer les flux
4 | 1 Un SSID public dans un VLAN dédié | 1 Un portail captif et l’isolation des clients | 1 Les règles : Internet et DNS autorisés, réseaux privés bloqués
5 | 0,5 La 5 GHz a plus de canaux et de débit | 0,5 Le band steering y oriente les appareils récents
6 | 1,5 /23, parce que 301 adresses demandent 9 bits | 0,5 Un bail court, d’environ 2 h | 1 La raison : libérer vite les adresses des visiteurs partis
7 | 0,5 Un enregistrement A pour web01 | 0,5 Un CNAME pour catalogue
8 | 1 6 adresses | 0,5 PAT pour les postes | 0,5 NAT statique, ou redirection du port 443, pour web01
9 | 1 La norme ISO 15693 porte à environ 1 m, le NFC à 10 cm | 1 L’anticollision : les étiquettes sont lues une par une
10 | 1 64 bits, donc 16 caractères hexadécimaux | 1 La jointure entre Document et Site | 1 Le titre et le nom du site, filtrés sur l’UID
11 | 0,5 200 bits, soit environ 20,8 ms | 0,5 48 messages par seconde
12 | 0,5 E0 : 1110 0000, soit 224 | 0,5 04 : 0000 0100, soit 4
13 | 1 Le risque : désactiver l’antivol et sortir avec le document | 1 Une parade : écriture protégée, ou contrôle du prêt en base
14 | 1 include vers « Identifier l’adhérent » | 1 extend pour le ticket | 1 Le Bibliothécaire hérite de l’Adhérent et prolonge un prêt
15 | 0,5 L’identification, POST /auth | 1,5 Un alt : adhésion expirée, ou valide | 1 Un loop sur les documents, dans la branche « valide » | 1 Un opt pour le code 409
16 | 1 Un adhérent, zéro ou plusieurs emprunts | 1 Un document, zéro ou plusieurs emprunts
17 | 1 Les colonnes demandées | 1 Les deux jointures | 1,5 Non rendu (IS NULL) et date prévue dépassée | 0,5 Le tri, du plus ancien au plus récent
18 | 0,5 INSERT INTO Emprunt, avec la liste des colonnes | 0,5 Les valeurs justes, sans date de retour
19 | 1 UPDATE Emprunt, avec la date de retour | 0,5 Le filtre : ce document, pas encore rendu | 0,5 La raison : l’emprunt existe déjà
20 | 1 Les jointures jusqu’à Site | 1 Le filtre sur 2026 | 1,5 COUNT et GROUP BY par site | 0,5 Le tri décroissant
21 | 1 Une durée de conservation limitée | 1 L’anonymisation, ou un accès restreint | 1 Une requête de purge cohérente
22 | 1 L’URL, avec titre, type et page | 1 Les caractères spéciaux encodés en %XX
23 | 0,4 a) 201 | 0,4 b) 409 | 0,4 c) 403 | 0,4 d) 400 | 0,4 e) 401
24 | 1 4 h, donc jusqu’à 12:00 UTC | 0,5 13:00 à Paris | 1,5 Un token volé resterait utilisable toute l’année
25 | 1 La requête GET, avec enCours=true | 1 L’en-tête Authorization: Bearer | 1 Le cas 401 | 1 Le compte des dates passées, comparées à aujourd’hui
26 | 1 960 Mbit | 1 48 s
27 | 0,5 20 dBm | 0,5 17 dBm une fois divisée par 2
28 | 1,5 Les pertes : 23,2 dB | 1 La puissance reçue : −20,2 dBm | 0,5 La marge : 7,8 dB | 1 Le coupleur : 10 log(32), environ 15 dB, plus les pertes d’insertion`,
3: `
1 | 1 Les nœuds et leurs artefacts | 1 Les protocoles : Modbus TCP, Modbus RTU sur RS485, MySQL | 1 Les cardinalités
2 | 1 Un loop sur les trois automates | 1 La lecture du mot d’état et la réponse | 1 Un opt « défaut », qui enregistre l’alarme | 1 Un second opt à l’intérieur, pour la surintensité
3 | 1 La classe Actionneur, avec repere et arreter() | 0,5 L’attribut propre à Vanne et à Pompe | 0,5 L’héritage, triangle du côté d’Actionneur
4 | 0,5 Le débitmètre satisfait l’exigence | 0,5 Un test chiffré, à ±5 mL
5 | 0,5 62 hôtes, plage .1 à .62, broadcast .63 | 0,5 Les adresses sont dans la plage
6 | 0,5 a) autorisé | 0,5 b) autorisé | 0,5 c) refusé | 0,5 d) refusé | 1 Le flux a est dangereux : il faut une ACL
7 | 1,5 Le SCADA seul vers l’historisation, TCP 3306 | 1 Tout autre flux depuis l’OT refusé | 1,5 Le réseau IT vers l’historisation, TCP 443 | 1 Les access-group, sur les bonnes interfaces
8 | 1 Un poste bureautique a écrit le coil à 0 | 1 La remplisseuse s’est arrêtée, l’automate a accepté | 1 Modbus n’a ni authentification ni chiffrement | 1 Une première mesure | 1 Une deuxième mesure
9 | 1 Le trunk, limité aux VLAN 20 et 30 | 1 Le port d’accès, dans le VLAN 20
10 | 1 Le NAT bloque l’entrant non sollicité, sauf redirection de port | 1 Mais une machine interne peut attaquer : il faut segmenter et filtrer
11 | 1 10.20.0.0/26, connecté | 1 10.20.0.64/26, connecté | 1 10.99.0.0/30, connecté | 1 La route par défaut, vers 10.99.0.1
12 | 1 Trois copies, dont une hors site | 0,5 Un test de restauration | 0,5 La copie hors ligne résiste à un rançongiciel
13 | 1 Transaction 00 07 et protocole 00 00 | 1 Longueur 00 06 et unité 01 | 1 Fonction 04, départ 00 00, trois registres 00 03, sans CRC
14 | 1 05 06 00 00 : esclave, fonction et registre | 1 05 DC, soit 1500
15 | 1 La durée d’un caractère : environ 0,573 ms | 1 Les silences et le temps de réponse comptés | 1 Environ 16,2 ms par variateur | 1 Environ 130 ms pour les huit
16 | 0,5 Adresse 6 : interrupteurs 2 et 3 | 0,5 Adresse 22 : interrupteurs 2, 3 et 5
17 | 1 0x19 écrit en binaire : 0001 1001 | 1 Prête, mais arrêtée | 1 Surchauffe et surintensité | 0,5 Code de défaut 42 | 0,5 En C++, le code extrait par décalage | 1 En C++, les défauts testés avec un masque
18 | 1 L’héritage et le constructeur, qui appelle celui d’Actionneur | 0,5 ouverture est privé | 1,5 Le mutateur borne entre 0 et 100 | 1 arreter() redéfinie, qui ferme la vanne
19 | 1 100 000 bouteilles | 1 L’expression : poids fort décalé de 16 bits, plus le poids faible
20 | 1 numLot, clé primaire en VARCHAR(12) | 1 Les autres colonnes bien typées, avec une décimale pour le volume | 1 La clé étrangère vers Ligne
21 | 1 Le filtre sur décembre 2026 | 1 SUM et AVG | 1 Le regroupement par jour | 1 HAVING pour plus de 50 000
22 | 1 0,3 % et 1,0 % | 1 La boucle, avec le calcul du taux | 1 Le test à 0,5 et l’affichage
23 | 0,5 POST, GET, PATCH, DELETE | 0,5 201, 200, 200, 204
24 | 0,5 120 impulsions | 0,5 Environ 1,67 L/s, soit 100 L/min
25 | 1,5 La fréquence de coupure : environ 1592 Hz | 1,5 Environ −30 dB à 50 kHz | 1 Le signal utile n’est pas affecté
26 | 1 7 bar | 1 8 mA
27 | 1 Tension moyenne : 9,6 V | 1 Tension efficace : environ 15,2 V`,
4: `
1 | 1 include vers « Vérifier le forfait » | 1 extend pour « Recharger en ligne » | 1 Le Moniteur hérite du Skieur, et le Perchman force l’ouverture
2 | 1 Un loop tant que le portique est en service | 1 La demande au contrôleur, puis la base | 2 Un alt à trois cas : valide, expiré, inconnu
3 | 1 Les cardinalités : 1..12 à 1, puis 1 à 1 | 1 LoRa 868 MHz, puis IP avec UDP 1700
4 | 1 La classe Forfait, avec ses attributs et estValide | 1 Les deux héritages | 1 dateFin et photo dans ForfaitSaison | 1 estValide est redéfinie dans chaque classe fille
5 | 0,5 2001:db8:c12::a | 0,5 Un enregistrement AAAA
6 | 0,5 53 adresses, donc 6 bits | 0,5 10.1.20.0/26
7 | 2 Les quatre VLAN, connectés, avec le bon masque | 1 185.20.3.0/29, connecté | 1 La route par défaut, vers 185.20.3.1
8 | 1 Le Wi-Fi public isolé, limité à Internet | 1 Un autre argument : flux limités, ou broadcast réduit
9 | 0,5 La politique INPUT à DROP | 0,5 Les réponses autorisées : ESTABLISHED,RELATED | 1 TCP 443, depuis partout | 1 UDP 1700, depuis 10.1.40.9 seulement | 1 TCP 22, depuis 10.1.10.0/24 seulement
10 | 1 TLS 1.3 prouvé par le Server Hello | 1 La reprise de session prouvée par pre_shared_key | 1,5 early_data, ou 0-RTT : des données dès le premier message | 1,5 Le risque de rejeu, donc jamais pour un achat
11 | 1 La clé API identifie un équipement, sans utilisateur, en lecture seule | 1 Le token identifie un utilisateur, avec une durée limitée
12 | 0,5 Le PAT | 0,5 Un port différent par connexion, gardé dans une table
13 | 2 Les pertes : environ 109,3 dB | 1 La puissance reçue : environ −87,3 dBm | 1 La marge : environ 42,7 dB | 1 La conclusion : liaison confortable
14 | 1 10 Hz, soit 24 km/h | 1 30 Hz
15 | 0,5 Vent : 24,0 km/h | 1 Température : −10,0 °C, valeur signée | 0,5 Batterie : 90 % | 1 En Python, les bons octets lus | 1 En Python, la température lue en signé et les divisions par 10
16 | 1 Le quantum : environ 0,806 mV | 0,5 180° | 0,5 Environ 0,088° par pas
17 | 0,5 10⁻¹³ mW | 0,5 10⁻¹⁶ W
18 | 1 RS485, justifié par la distance, le multipoint ou les parasites | 1 Paire torsadée en bus, 120 Ω aux deux extrémités
19 | 1 idPassage, clé primaire auto-incrémentée | 1 Les autres colonnes bien typées | 1 Les deux clés étrangères
20 | 1 Les deux jointures | 1 Le filtre sur le 9 décembre 2026 | 1,5 COUNT et GROUP BY par remontée | 0,5 Le tri décroissant
21 | 1 L’UID et le type | 1,5 LEFT JOIN, ou NOT IN | 1,5 Le test qui garde seulement les forfaits sans passage
22 | 1 UPDATE Remontee SET etat | 0,5 Le filtre sur la remontée 4 | 0,5 La raison : la ligne existe déjà
23 | 1 Le serveur envoie l’information dès qu’elle change, avec moins de requêtes | 1 Le code 101
24 | 0,4 a) 201 | 0,3 b) 400 | 0,3 c) 401
25 | 0,5 Liste vide : INCONNU | 0,5 La moyenne | 1 FERMER : moyenne au-dessus de 72, ou rafale au-dessus de 90 | 1 SURVEILLER, puis OUVERT, dans le bon ordre | 2 Quatre tests justes, dont un cas limite
26 | 1 0x03 | 0,5 La maintenance mise à 1 avec un OU | 0,5 La marche effacée avec un ET et un NON`,
5: `
1 | 1 include vers « S’identifier » | 1 Les deux façons de s’identifier, par héritage | 1 extend pour le paiement par CB, et l’opérateur qui supervise
2 | 1 StartTransaction et sa réponse | 1 Un loop pendant la charge, toutes les 60 s | 1 Un opt dans la boucle, sous 1 kW | 1 StopTransaction, après la boucle
3 | 0,5 1 serveur, 1 à 40 routeurs | 0,5 1 routeur, 1 à 8 bornes
4 | 1 4096 sous-réseaux | 0,5 14 hôtes | 0,5 Il en faut 10 : ça tient
5 | 1 Réseau 10.41.0.192/28 | 1 Plage de .193 à .206, broadcast .207 | 1 Routeur .193 et compteur .194
6 | 1 Le LAN et le lien Internet, connectés | 1 10.41.0.0/16 par tun0 | 1 La route par défaut, vers 203.0.113.1 | 1 La raison : une route résumée contient tous les /28
7 | 1 Derrière le CGNAT, les stations sont injoignables sans tunnel | 1 Le trafic est chiffré et authentifié
8 | 0,5 La politique INPUT à DROP | 0,5 Les réponses autorisées : ESTABLISHED,RELATED | 1,5 TCP 443, depuis 10.41.0.0/16 seulement | 1,5 TCP 22, depuis 10.40.10.50 seulement
9 | 1,5 La borne présente aussi un certificat, vérifié par le serveur | 1,5 Une identité par borne, sans secret partagé | 1 Révoquer son certificat
10 | 0,5 2 : un appel, et « 77 » : son identifiant | 0,5 Une réponse de type 3, avec le même identifiant
11 | 1 15,25 kWh | 1 2,5 h, soit 6,1 kW en moyenne | 1 Environ 5,95 €
12 | 1 Le serveur peut envoyer des ordres à tout moment | 1 Le code 101
13 | 1 Le message décodé en JSON | 1 Le test : appel et BootNotification | 1 La réponse de type 3, avec le même identifiant | 1 Accepted, l’heure UTC, 300, et None sinon
14 | 1 La liste des bornes libres, en GET | 1 Le démarrage, en POST | 0,5 L’historique, en GET | 0,5 403 pour un badge bloqué
15 | 1 01 04 00 00 00 04 | 1 80 bits, soit environ 8,3 ms
16 | 1,5 125 400 Wh, sur deux registres | 1 6800 W | 1 230,0 V | 0,5 C’est cohérent avec meterStart
17 | 1 idSession, clé primaire auto-incrémentée | 1 Les autres colonnes, avec fin et energieWh qui acceptent NULL | 1 Les deux clés étrangères
18 | 1,5 INSERT au démarrage, sans date de fin | 1,5 UPDATE à l’arrêt : fin et énergie de la session 3011
19 | 1 Les colonnes demandées | 1 Les jointures jusqu’à Station | 1 fin IS NULL
20 | 1 Les jointures et le filtre sur décembre | 1 SUM, converti en kWh | 1 GROUP BY par station et tri décroissant | 1 HAVING pour plus de 500 kWh
21 | 0,5 Le badge est lié à une personne, et montre ses déplacements | 0,5 Une première mesure | 0,5 Une deuxième mesure | 0,5 Une troisième mesure
22 | 1 7 360 W | 1 Environ 22 kW
23 | 1 Environ 2 h à 22 kW | 1 Environ 6 h à 7,4 kW
24 | 1 Environ 3,2 × 10⁻¹¹ mW | 2 −100 dBm | 1 Multipliée par environ 3,2
25 | 0,5 12,48 € | 0,5 Environ 25,6 kWh`,
6: `
1 | 1 include vers « S’authentifier » | 1 extend pour l’export du graphique | 1 Le Vétérinaire hérite du Soigneur et modifie les seuils
2 | 1 Un loop toutes les 60 s : lecture, puis publication | 1 Un opt pour l’alerte de pH
3 | 1 Les attributs privés | 1 Le constructeur | 1 Le bit 0 pour la température | 1 Le bit 1 pour le pH, ajouté au même masque
4 | 0,5 62 hôtes | 0,5 29 adresses utilisées, 33 libres
5 | 1 1022 adresses | 0,5 Un bail court, justifié | 0,5 La plage, de 10.40.0.1 à 10.40.3.253
6 | 1 IOT vers le serveur, TCP 8883 | 1 BUREAUX vers le serveur, TCP 443 | 1 Les visiteurs bloqués vers les réseaux privés | 1 Les visiteurs autorisés vers Internet, avec le DNS | 1 Le reste est bloqué, et les règles sont dans le bon ordre
7 | 1 Un SSID dédié, en 2,4 GHz, dans le VLAN 20 | 1 Une phrase de passe longue | 1 Une autre protection : VLAN isolé, ou clients isolés
8 | 1 Un enregistrement A vers 192.168.30.4 | 1 Le nom dans le certificat, signé par la CA interne | 1 Le certificat de la CA, et une heure juste
9 | 1 Les identifiants passent en clair | 1 Un mot de passe faible et commun, ou de fausses mesures possibles | 1 MQTT sur TLS, port 8883 | 1 Un identifiant par boîtier, limité à son topic | 1 Le port 1883 fermé, et le mot de passe changé
10 | 1 La formule, avec l’étendue de 14 | 1 13,28 mA
11 | 1 Environ 1,992 V | 1 N vaut environ 2472 | 1 3,0 V à 20 mA : compatible avec 3,3 V
12 | 0,5 Écriture : 0xC2 | 0,5 Lecture : 0xC3
13 | 1,5 03 06 00 04 00 78 | 0,5 La réponse est l’écho de la requête
14 | 1 24,5625 °C | 1 −10,125 °C, valeur signée | 1 Résolution : 0,0625 °C | 1 La première valeur est dans la plage
15 | 1 Léger : connexion gardée et petits en-têtes | 1 Publication et abonnement : un envoi, plusieurs abonnés
16 | 1 La moyenne, arrondie à 2 décimales | 1 La jointure et le filtre sur le 8 décembre | 1 GROUP BY par bassin
17 | 1 Les colonnes et la jointure | 1 Le filtre sur aujourd’hui | 1 Les quatre comparaisons aux seuils | 1 Les parenthèses autour des OR
18 | 1 INSERT INTO Intervention, avec la liste des colonnes | 1 Les valeurs justes, date comprise
19 | 1 Le numéro de bassin tiré du topic | 1 Le JSON décodé | 1 Les deux comparaisons aux seuils | 1 La liste des alertes renvoyée
20 | 1 PATCH et le bon chemin | 1 Le token et le corps JSON | 0,5 403 pour le soigneur | 0,5 404 pour le bassin 99
21 | 0,5 09:00 | 0,5 1 796 806 800
22 | 0,5 41,8 × 10⁶ J | 0,5 Environ 11,6 kWh | 1 Environ 3,9 h
23 | 1 20 L/min | 1 500 min, soit environ 8 h 20
24 | 1 Environ 159 Hz | 1,5 Environ −0,4 dB à 50 Hz | 1,5 Le filtre est inadapté, avec une meilleure solution
25 | 1 18 dB de marge | 1 −86 dBm | 1 4 dB : ça tient, mais c’est fragile | 1 Une solution : point d’accès plus proche, antenne, ou filaire`
};
var R = {};
Object.keys(B).forEach(function (id) {
  R[id] = B[id].trim().split('\n').map(function (l) { return l.split(' | ').slice(1).map(function (x) { var m = /^(\d+(?:,\d+)?) (.+)$/.exec(x); return [+m[1].replace(',', '.'), m[2]]; }); });
});
if (typeof module === 'object' && module.exports) module.exports = R; else window.REV.baremes = R;
})();
