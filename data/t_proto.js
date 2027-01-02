/* ===================== PROTOCOLES & SERVICES RÉSEAU ===================== */
REV.add('proto',{
name:'Protocoles, trames & services réseau',abbr:'NET',color:'#818cf8',cov:'part',
desc:'Modèles OSI / TCP-IP, encapsulation, équipements, TCP/UDP et ports, handshake, lecture de trames Wireshark, ARP, DNS, DHCP, NAT/PAT, VLAN, DMZ, IPv6.',
fiche:[
{h:'Modèles OSI et TCP/IP, encapsulation',cov:'cours',
simple:R`Envoyer des données sur un réseau, c’est comme **envoyer un colis** : on met l’objet dans une boîte, la boîte dans un carton avec l’adresse, le carton dans le camion… Chaque **couche** ajoute **son emballage** (un **en-tête**) à l’émission et l’enlève à la réception {{cours:2 - Le modèle OSI TCP}}.
- **OSI** = modèle **théorique** en 7 couches. **TCP/IP** = modèle **réel** en 4 couches.
- À l’émission les données descendent de la couche 7 à la 1 ; à la réception elles remontent de 1 à 7.
Phrase pour retenir OSI de 1 à 7 : « **P**our **L**e **R**éseau **T**out **S**e **P**asse **A**utomatiquement » (Physique, Liaison, Réseau, Transport, Session, Présentation, Application).`,
exam:R`- « **Indiquer la couche** du modèle OSI à laquelle appartient le protocole X » → tableau à connaître.
- « **Justifier** qu’un switch est un équipement de couche 2 » → il lit les **adresses MAC**.
- « **Nommer l’unité de données** (PDU) » à chaque couche.`,
memo:R`| OSI | Nom | TCP/IP | Protocoles / exemples | PDU | Équipement |
|---|---|---|---|---|---|
| 7 | Application | Application | HTTP, HTTPS, DNS, DHCP, FTP, SMTP, SNMP, SSH, Modbus TCP, MQTT | données | proxy, pare-feu applicatif |
| 6 | Présentation | Application | TLS (chiffrement), encodage | données | |
| 5 | Session | Application | sessions | données | |
| 4 | Transport | Transport | **TCP, UDP** (ports) | **segment** / datagramme | pare-feu (ports) |
| 3 | Réseau | Internet | **IP**, ICMP (ping), IPv6 | **paquet** | **routeur** |
| 2 | Liaison | Accès réseau | **Ethernet, Wi-Fi 802.11**, PPP, **MAC**, ARP* | **trame** | **switch**, pont, point d’accès |
| 1 | Physique | Accès réseau | câble, fibre, ondes, RS485 | **bits** | hub, répéteur, modem |
*ARP fait le lien entre couche 3 (IP) et couche 2 (MAC) ; on le range souvent en couche 2 (ou « 2,5 »).`,
pieges:R`!! TCP et UDP sont en couche **4** (OSI) = couche **transport** (3ᵉ couche de TCP/IP en comptant depuis le bas). Petite coquille dans ton cours qui écrit « UDP couche 3 du modèle TCP/IP » : c’est la même couche transport.
!! Le routeur ne regarde pas les ports (sauf s’il fait NAT/filtrage) : il est de **couche 3**.
!! Un hub (concentrateur) répète tout à tout le monde (couche 1) et crée des **collisions** ; un switch envoie au bon port (couche 2).`},
{h:'TCP, UDP, ports et handshake',cov:'cours',
simple:R`- **TCP**, c’est **un appel téléphonique** : on **décroche** (connexion), on vérifie que l’autre a entendu (**accusés de réception**), on raccroche proprement. Fiable mais plus lent.
- **UDP**, c’est **une carte postale** : on l’envoie sans savoir si elle arrive. Rapide, sans connexion (DNS, DHCP, streaming, VoIP).
Le **port**, c’est **le numéro d’appartement** dans l’immeuble (l’adresse IP) : il désigne **l’application**. Côté serveur, il est fixe (80, 443…) ; côté client il est tiré au hasard (**port éphémère**, ex : 51544).
**Three-way handshake** (connexion en 3 temps) {{cours:2 - Le modèle OSI TCP}} :
1. Client → Serveur : **SYN** (seq = x) « Je voudrais te parler »
2. Serveur → Client : **SYN, ACK** (seq = y, ack = x + 1) « D’accord, et toi tu m’entends ? »
3. Client → Serveur : **ACK** (ack = y + 1) « Oui ! »
Fermeture : **FIN → ACK/FIN → ACK**. Un **RST** = refus brutal (port fermé).`,
exam:R`- « **Identifier dans la capture** le client et le serveur » → celui qui envoie le **SYN** est le client ; le serveur écoute sur le **port bien connu**.
- « **Justifier** que la connexion TCP est établie » → les 3 trames SYN, SYN-ACK, ACK sont présentes avec des numéros cohérents.
- « **Calculer** le numéro d’acquittement » → ack = seq reçu + nombre d’octets de données reçus (+1 pour SYN/FIN).`,
memo:R`| Port | Service | Transport |
|---|---|---|
| 20/21 | FTP | TCP |
| 22 | SSH | TCP |
| 23 | Telnet (non chiffré) | TCP |
| 25 | SMTP | TCP |
| 53 | DNS | UDP (TCP pour gros transferts) |
| 67 / 68 | DHCP serveur / client | UDP |
| 80 | HTTP | TCP |
| 110 / 143 | POP3 / IMAP | TCP |
| 123 | NTP | UDP |
| 161 / 162 | SNMP / trap | UDP |
| 389 | LDAP | TCP/UDP |
| 443 | HTTPS | TCP (UDP pour HTTP/3-QUIC) |
| 445 | SMB | TCP |
| 502 | Modbus TCP | TCP |
| 1883 / 8883 | MQTT / MQTT sur TLS | TCP |
| 3306 | MySQL / MariaDB | TCP |
| 3389 | RDP | TCP |
| Drapeau | Rôle |
|---|---|
| SYN | ouvrir, synchroniser les n° de séquence |
| ACK | acquitter (le champ ack est valide) |
| FIN | fermer proprement |
| RST | refuser / couper brutalement |
| PSH | livrer tout de suite à l’application |
| URG | données urgentes |`,
pieges:R`!! Le SYN et le FIN **consomment 1** numéro de séquence : ack = seq + 1 même sans données.
!! Ne pas confondre **port source** (éphémère, côté client) et **port destination** (service).
!! UDP n’a **pas** de handshake.`,
exemples:R`Cours : attaque **SYN flood** (DoS) : l’attaquant envoie des milliers de SYN (souvent avec IP source usurpée) sans jamais finir le handshake → le serveur garde des connexions **à moitié ouvertes** jusqu’à saturation.`},
{h:'Lire une trame Wireshark',cov:'part',
simple:R`Une trame, c’est **une poupée russe** : la trame **Ethernet** contient un paquet **IP**, qui contient un segment **TCP/UDP**, qui contient les **données** (HTTP, DNS, Modbus…). Wireshark affiche les couches **de haut en bas** : Frame, Ethernet II, Internet Protocol, TCP, puis l’application.
En hexadécimal, les champs sont **toujours au même endroit** : il suffit de **compter les octets**.`,
exam:R`« **À partir de la capture du DR, relever** les adresses MAC, IP, ports, le protocole, la valeur du TTL… », « **Justifier** que la trame est une requête DNS », « **Démontrer** que le client et le serveur utilisent TLS 1.3 avec PSK » (voir thème Cybersécurité).`,
memo:R`**Ethernet II** (14 octets)
| Octets | Champ |
|---|---|
| 0-5 | MAC destination |
| 6-11 | MAC source |
| 12-13 | EtherType : **0x0800 IPv4**, **0x0806 ARP**, **0x86DD IPv6**, **0x8100 tag VLAN** |
**IPv4** (20 octets sans option), à partir de l’octet 14
| Octet (dans IP) | Champ |
|---|---|
| 0 | version (4) + longueur d’en-tête \((5 \times 4 = 20 \,\text{octets})\) → [[45]] |
| 2-3 | longueur totale |
| 8 | **TTL** |
| 9 | **protocole** : 01 ICMP, **06 TCP**, **11 (=17) UDP** |
| 12-15 | **IP source** |
| 16-19 | **IP destination** |
**TCP** : octets 0-1 port source, 2-3 port destination, 4-7 seq, 8-11 ack, 12 longueur d’en-tête (×4), 13 **drapeaux** (02 SYN, 12 SYN-ACK, 10 ACK, 18 PSH-ACK, 11 FIN-ACK, 04 RST).
**UDP** : 8 octets : port src, port dst, longueur, checksum.`,
pieges:R`!! Lire l’hexa **par paires** : [[c0 a8 14 07]] = 192.168.20.7 (c0 = 192, a8 = 168, 14 = 20).
!! Le protocole UDP vaut **0x11 = 17** en décimal (pas 11).
!! La MAC destination est **en premier** dans la trame Ethernet.`},
{h:'ARP, MAC et commutateur',cov:'cours',
simple:R`L’adresse **IP** est comme **le nom** d’une personne, l’adresse **MAC** comme **sa place exacte** dans la salle. **ARP** (Address Resolution Protocol), c’est **crier dans la salle** : « Qui s’appelle 192.168.0.30 ? Dis-moi où tu es ! » (requête en **broadcast** FF:FF:FF:FF:FF:FF). La personne répond **directement** (en unicast) avec sa MAC. On note la réponse dans la **table ARP** {{cours:4.3 Le protocole ARP}}.
Si la destination est **dans un autre réseau**, le PC fait ARP sur **sa passerelle**, pas sur la destination finale.
Le **switch** apprend tout seul qui est sur quel port : il note la **MAC source** de chaque trame reçue dans sa **table CAM** (MAC ↔ port). Pour une MAC destination inconnue (ou un broadcast), il **inonde** tous les ports sauf celui d’arrivée.
Une **MAC** = **6 octets (48 bits)** en hexadécimal ; les 3 premiers = **OUI** (constructeur).`,
memo:R`- Table ARP (PC) : **IP ↔ MAC** — commande [[arp -a]].
- Table CAM (switch) : **MAC ↔ port**.
- Table de routage (routeur) : **réseau ↔ passerelle/interface**.
- Bit de poids faible du 1ᵉʳ octet de la MAC : 0 = unicast, 1 = multicast/broadcast.`,
pieges:R`!! Le switch apprend avec la MAC **source**, il commute avec la MAC **destination**.
!! Quand le paquet traverse un routeur : **les IP restent**, **les MAC changent**.`},
{h:'DNS et DHCP',cov:'cours',
simple:R`- **DNS**, c’est **l’annuaire téléphonique** d’Internet : il transforme un **nom** (www.google.fr) en **adresse IP** (142.250.179.67). Port **53**, surtout en **UDP** {{cours:CIEL1-U6-03-DNS-DHCP}}.
- **DHCP**, c’est **l’accueil d’un hôtel** : à ton arrivée on te donne une **chambre** (adresse IP), le **plan** (masque), la **sortie** (passerelle) et le **numéro du concierge** (DNS), pour une durée limitée (**bail**). Ports **UDP 67 (serveur) / 68 (client)**.
DHCP en 4 temps, **D.O.R.A.** : **D**iscover (client, broadcast) → **O**ffer (serveur) → **R**equest (client, broadcast) → **A**ck (serveur).`,
exam:R`- « **Compléter l’étendue DHCP** » (plage, masque, passerelle, DNS, bail, réservations par MAC).
- « **Expliquer pourquoi** le client a l’adresse 169.254.x.x » → aucun serveur DHCP n’a répondu (APIPA).
- « **Indiquer l’enregistrement DNS** à créer » (A, AAAA, CNAME, MX, PTR, SRV).
- DHCP ne traverse **pas** un routeur (broadcast) → il faut un **relais DHCP** ([[ip helper-address]]).`,
memo:R`| Enregistrement | Rôle | Exemple |
|---|---|---|
| A | donne l’adresse IPv4 d’un nom | [[dc01 IN A 192.168.10.100]] |
| AAAA | donne l’adresse IPv6 d’un nom | [[dc01 IN AAAA 2001:db8::100]] |
| CNAME | second nom (alias) qui renvoie vers un autre | [[www IN CNAME srv-web]] |
| MX | serveur de mail | [[@ IN MX 10 mail]] |
| PTR | IP → nom (zone inverse in-addr.arpa) | [[100 IN PTR dc01.exemple.local.]] |
| NS | serveur faisant autorité | |
| SRV | localiser un service (AD : LDAP 389, Kerberos 88) | [[_ldap._tcp … SRV 0 100 389 dc01]] |
| TXT / CAA | preuves, CA autorisées | |
- **TTL** d’un enregistrement = durée de mise en cache (600 = 10 min).
- Résolution Internet : client → **résolveur** → racine (.) → **TLD** (.fr) → serveur faisant autorité du domaine.
- Active Directory **dépend du DNS** (enregistrements SRV).`,
pieges:R`!! L’adresse PTR inverse les octets : 192.168.10.100 → [[100.10.168.192.in-addr.arpa]].
!! Le DHCP Discover part de **0.0.0.0** vers **255.255.255.255**.`},
{h:'NAT, PAT et redirection de port',cov:'cours',
simple:R`Le NAT, c’est **le standard téléphonique** d’une entreprise : à l’intérieur chacun a son numéro interne (IP **privée**), mais vers l’extérieur tout le monde appelle avec **le numéro officiel** (IP **publique**) {{cours:NAT PAT REDIRECTION DE PORTS}}.
- **NAT statique** : 1 IP privée ↔ 1 IP publique fixe (rend un serveur joignable depuis Internet). Consomme autant d’IP publiques que de machines.
- **NAT dynamique** : un **pool** d’IP publiques prêtées temporairement.
- **PAT** (NAT overload / masquerade) : **une seule** IP publique pour tous, on distingue les connexions **par les ports** (le cas de ta box).
- **DNAT / port forwarding** : une requête qui arrive sur l’IP publique, port X, est redirigée vers une machine interne. Pratique mais **dangereux** → préférer un **VPN**.`,
memo:R`| Situation | Choix |
|---|---|
| 1 IP publique, plusieurs PC | **PAT** |
| Plusieurs IP publiques | NAT dynamique |
| Serveur accessible depuis Internet | NAT statique (ou DNAT) |
~~~cisco
interface g0/0
 ip nat inside
interface g0/1
 ip nat outside
access-list 1 permit 192.168.1.0 0.0.0.255
ip nat inside source list 1 interface g0/1 overload
show ip nat translations
~~~`,
pieges:R`!! Une seule redirection par port public : deux serveurs web sur le même port 443 public, c’est impossible sans reverse proxy.
!! Le NAT n’est **pas** un pare-feu, même s’il masque les IP internes.`},
{h:'VLAN et DMZ',cov:'part',
simple:R`Un **VLAN**, c’est **couper un grand open-space en bureaux séparés avec des cloisons invisibles**, sans racheter de switch : les machines du VLAN 10 ne voient pas celles du VLAN 20 (chaque VLAN = **un domaine de broadcast** = **un sous-réseau IP**). Pour passer d’un VLAN à l’autre, il faut **un routeur** (ou un switch de niveau 3), qui peut **filtrer**.
- **Port access** : appartient à **un seul** VLAN, trames **non étiquetées** (pour un PC).
- **Port trunk** : transporte **plusieurs** VLAN, trames **étiquetées 802.1Q** (entre switchs, ou vers le routeur).
La **DMZ**, c’est **le hall d’accueil** d’un bâtiment : les visiteurs (Internet) peuvent y entrer, mais pas dans les bureaux (LAN). On y met les serveurs exposés (web, mail…). Si un serveur de la DMZ est piraté, l’attaquant reste **bloqué** par le pare-feu avant le LAN {{cours:CIEL2-U4-2-PKI §12.1}}.`,
exam:R`- « **Justifier** la création de VLAN » → séparer les flux (sécurité), réduire les broadcasts, organiser par service.
- « **Compléter la configuration** du switch » (access / trunk / VLAN autorisés).
- « **Justifier** la place du serveur web en DMZ ».`,
memo:R`- Étiquette **802.1Q** = **4 octets** insérés après la MAC source : TPID **0x8100** + PCP (3 bits, priorité) + DEI (1 bit) + **VID (12 bits)** → \(2^{12} = 4096\) valeurs, **1 à 4094** utilisables.
~~~cisco
vlan 10
 name BUREAUX
interface fa0/1
 switchport mode access
 switchport access vlan 10
interface g0/1
 switchport mode trunk
 switchport trunk allowed vlan 10,20
! routeur "on a stick"
interface g0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.254 255.255.255.0
~~~
- Règle : **1 VLAN = 1 sous-réseau** {{cours:CIEL2-U4-3-Pfsense}}.`,
pieges:R`!! Deux VLAN différents ne communiquent **jamais** sans équipement de couche 3.
!! Un flux intra-VLAN ne passe **pas** par le pare-feu : pfSense ne peut pas le filtrer.`},
{h:'IPv6 : l’essentiel',cov:'part',
simple:R`IPv6, c’est **passer des numéros de téléphone à 10 chiffres à des numéros à 39 chiffres** : 128 bits au lieu de 32, de quoi donner une adresse à chaque grain de sable {{cours:4.2 Adresses IPv4}}. Écriture : **8 groupes de 4 chiffres hexadécimaux** séparés par « : ».
**Compression** : 1) on enlève les **zéros en tête** de chaque groupe ; 2) on remplace **une seule** suite de groupes nuls par [[::]].
[[2001:0db8:0000:0000:0000:ff00:0042:8329]] → [[2001:db8::ff00:42:8329]]`,
memo:R`| Préfixe | Type |
|---|---|
| ::1/128 | boucle locale (≈ 127.0.0.1) |
| fe80::/10 | lien-local (automatique, non routée) |
| 2000::/3 | unicast global (publique) |
| fc00::/7 | unique locale (≈ privée) |
| ff00::/8 | multicast |
- Plus de **broadcast** (remplacé par le multicast).
- **ARP disparaît** → remplacé par **NDP** (ICMPv6 Neighbor Discovery).
- Un réseau local est en général un **/64** (64 bits réseau + 64 bits interface).
- Configuration automatique **SLAAC** ou DHCPv6. Enregistrement DNS **AAAA**.`,
pieges:R`!! Un seul [[::]] par adresse (sinon on ne sait pas combien de zéros remplacer).
!! On ne supprime que les zéros **en tête** d’un groupe : [[0042]] → [[42]], mais [[4200]] reste [[4200]].`}
],
docs:{
cap:['Capture Wireshark — poste 192.168.20.7',R`~~~text
No. Time     Source          Destination     Proto Info
1   0.000000 192.168.20.7    192.168.10.5    TCP   51544 → 5000 [SYN] Seq=1000 Win=64240 Len=0
2   0.000412 192.168.10.5    192.168.20.7    TCP   5000 → 51544 [SYN, ACK] Seq=7000 Ack=1001 Len=0
3   0.000530 192.168.20.7    192.168.10.5    TCP   51544 → 5000 [ACK] Seq=1001 Ack=7001 Len=0
4   0.001100 192.168.20.7    192.168.10.5    HTTP  POST /api/mesures HTTP/1.1 (application/json)  Len=180
5   0.004800 192.168.10.5    192.168.20.7    HTTP  HTTP/1.1 201 Created  Len=95
~~~`],
hex:['Trame n°1 en hexadécimal (Wireshark, onglet octets)',R`~~~text
0000  00 1a 2b 3c 4d 5e b8 27 eb 12 34 56 08 00 45 00
0010  00 3c 1c 46 40 00 40 06 7f 19 c0 a8 14 07 c0 a8
0020  0a 05 c9 58 13 88 00 00 03 e8 00 00 00 00 a0 02
0030  fa f0 5c 21 00 00 02 04 05 b4 04 02 08 0a 00 00
~~~`],
zone:['Extrait de la zone DNS « delta.local »',R`~~~text
$ORIGIN delta.local.
$TTL 3600
@          IN NS    dc01.delta.local.
dc01       IN A     192.168.10.10
dc01       IN AAAA  2001:db8:10::10
srv-web    IN A     192.168.30.20
www        IN CNAME srv-web.delta.local.
@          IN MX 10 mail.delta.local.
mail       IN A     192.168.30.25
_ldap._tcp IN SRV   0 100 389 dc01.delta.local.
~~~`]
},
ex:[
/* 🟢 6 */
[1,'Protocoles et couches OSI','',R`Indiquer la couche OSI (numéro et nom) de : HTTP · TCP · IP · Ethernet · DNS · UDP · ICMP · adresse MAC.`,R`Range chaque protocole dans son étage.`,R`Transport = 4, Réseau = 3, Liaison = 2, Application = 7.`,R`| Élément | Couche |
|---|---|
| HTTP, DNS | 7 Application |
| TCP, UDP | 4 Transport |
| IP, ICMP | 3 Réseau |
| Ethernet, adresse MAC | 2 Liaison |`,2],
[1,'Équipements et couches','',R`Donner la couche OSI de travail : hub · répéteur · switch · routeur · point d’accès Wi-Fi · modem.`,R`Que lit chaque équipement : des bits, des MAC ou des IP ?`,R`Ton cours « Les équipements d’interconnexion ».`,R`- Hub, répéteur, modem → **couche 1** (bits / signal)
- Switch, point d’accès (pont Wi-Fi/Ethernet) → **couche 2** (adresses MAC)
- Routeur → **couche 3** (adresses IP)
{{cours:3 - Les équipements d’interconnexion}}`,1],
[1,'TCP ou UDP ?','',R`Choisir TCP ou UDP : page web · requête DNS simple · flux vidéo en direct · transfert de fichier FTP · obtention d’une IP par DHCP · requête Modbus TCP.`,R`Faut-il absolument tout recevoir, dans l’ordre ?`,R`Fiable = TCP ; rapide sans connexion = UDP.`,R`- Page web → **TCP** (80/443)
- DNS simple → **UDP** 53
- Vidéo en direct → **UDP** (une image perdue ne doit pas bloquer le flux)
- FTP → **TCP**
- DHCP → **UDP** 67/68
- Modbus TCP → **TCP** 502 (comme son nom l’indique)`,1],
[1,'Ports bien connus','',R`Associer le port : 22 · 53 · 80 · 443 · 3306 · 502 · 161 · 3389 · 25 · 67.`,R`Quel service écoute sur chaque numéro ?`,R`Tableau des ports de la fiche.`,R`22 **SSH** · 53 **DNS** · 80 **HTTP** · 443 **HTTPS** · 3306 **MySQL/MariaDB** · 502 **Modbus TCP** · 161 **SNMP** · 3389 **RDP** (bureau à distance) · 25 **SMTP** · 67 **DHCP serveur**.`,1],
[1,'Nom des données par couche','',R`Comment s’appelle l’unité de données (PDU) en couche 4 (TCP), 3, 2 et 1 ?`,R`Le nom du « colis » à chaque étage.`,R`Segment, paquet, trame, bits.`,R`- Couche 4 : **segment** (TCP) / datagramme (UDP)
- Couche 3 : **paquet**
- Couche 2 : **trame**
- Couche 1 : **bits**
{{cours:2 - Le modèle OSI TCP — l’encapsulation}}`,1],
[1,'Compresser une adresse IPv6','',R`Écrire sous forme compressée : **2001:0db8:0000:0000:0000:ff00:0042:8329** et **fe80:0000:0000:0000:0a00:27ff:fe4e:66a1**.`,R`Enlève les zéros en tête, puis remplace une suite de groupes nuls par ::.`,R`Un seul :: par adresse.`,R`- [[2001:db8::ff00:42:8329]]
- [[fe80::a00:27ff:fe4e:66a1]] (0a00 → a00 ; les 3 groupes nuls → ::). C’est une adresse **lien-local** (fe80::/10).`,2],
/* 🟠 12 */
[2,'Analyser une capture TCP','@cap',R`**Q1.** a) Quelle machine est le client ? b) Quel service est contacté (port) ? c) Justifier que la connexion TCP est établie.`,R`Qui envoie le premier SYN ? Puis vérifie les 3 étapes.`,R`Le client utilise un port éphémère (grand numéro).`,R`a) **192.168.20.7** est le client : il envoie le **SYN** (trame 1) depuis le port éphémère **51544**.
b) Port **5000** sur 192.168.10.5 : l’**API REST** (HTTP).
c) Les 3 trames du **three-way handshake** sont présentes : **SYN** (Seq=1000) → **SYN, ACK** (Seq=7000, **Ack=1001** = 1000 + 1) → **ACK** (Seq=1001, **Ack=7001** = 7000 + 1). Les numéros sont cohérents → connexion établie.`,3],
[2,'Numéros de séquence après données','@cap',R`**Q2.** La trame 4 transporte **180 octets** de données (Seq=1001). a) Quel **Ack** le serveur mettra-t-il dans la trame 5 ? b) La trame 5 transporte 95 octets (Seq=7001) : quel Ack enverra le client ensuite ?`,R`Ack = prochain octet attendu.`,R`Ack = Seq reçu + longueur des données.`,R`a) 1001 + 180 = **Ack = 1181**.
b) 7001 + 95 = **Ack = 7096**.
L’acquittement indique **le numéro du prochain octet attendu**.`,2],
[2,'En-tête Ethernet en hexa','@hex',R`**Q3.** À partir des 14 premiers octets, donner : MAC destination, MAC source, protocole encapsulé.`,R`Compte : 6 octets, 6 octets, 2 octets.`,R`EtherType 0x0800 = IPv4.`,R`- MAC destination : **00:1a:2b:3c:4d:5e** (octets 0-5)
- MAC source : **b8:27:eb:12:34:56** (octets 6-11) — préfixe b8:27:eb = Raspberry Pi (OUI)
- EtherType [[08 00]] → **IPv4**`,2],
[2,'En-tête IPv4 en hexa','@hex',R`**Q4.** À partir de l’octet 14, décoder : version, longueur d’en-tête, longueur totale, TTL, protocole, IP source, IP destination.`,R`Le paquet IP commence par 45.`,R`c0 = 192, a8 = 168, 14 = 20, 0a = 10.`,R`| Champ | Hexa | Valeur |
|---|---|---|
| Version / IHL | 45 | IPv**4**, \(5 \times 4\) = **20 octets** |
| Longueur totale | 00 3c | **60 octets** |
| TTL | 40 | **64** |
| Protocole | 06 | **TCP** |
| IP source | c0 a8 14 07 | **192.168.20.7** |
| IP destination | c0 a8 0a 05 | **192.168.10.5** |`,3],
[2,'DHCP : D.O.R.A.','',R`a) Remettre dans l’ordre : Request · Offer · Ack · Discover. b) Pour le **Discover**, donner IP source, IP destination, port source, port destination. c) Pourquoi est-il en broadcast ?`,R`Le client n’a pas encore d’adresse : comment peut-il parler ?`,R`Client = port 68, serveur = port 67.`,R`a) **Discover → Offer → Request → Ack** (D.O.R.A.)
b) IP src **0.0.0.0**, IP dst **255.255.255.255**, UDP **68 → 67**.
c) Le client **n’a pas d’IP** et **ne connaît pas** l’adresse du serveur DHCP : il crie à tout le réseau local.`,2],
[2,'Lire une zone DNS','@zone',R`**Q5.** a) Quelle adresse IP obtient un client qui demande **www.delta.local** ? Expliquer le chemin. b) Quel serveur reçoit le courrier de @delta.local ? c) À quoi sert la dernière ligne ?`,R`Suis le CNAME jusqu’à un enregistrement A.`,R`CNAME = alias.`,R`a) www est un **CNAME** (alias) de srv-web.delta.local, dont l’enregistrement **A** donne **192.168.30.20**.
b) Enregistrement **MX** (priorité 10) → **mail.delta.local** = 192.168.30.25.
c) Enregistrement **SRV** : il permet aux clients de **localiser le service LDAP** (port **389**) du domaine Active Directory sur **dc01** {{cours:CIEL1-U6-03-DNS-DHCP}}.`,3],
[2,'Compléter une table NAT','',R`Un routeur dispose d’un pool NAT dynamique de 198.51.100.40 à 198.51.100.50. Plus tard, il passe en **PAT** avec une seule IP publique : 198.51.100.9.
a) Quelle adresse publique reçoivent 192.168.10.21 puis 192.168.10.22 ?
b) En PAT, les deux PC ouvrent une connexion depuis le même port 49200 : 192.168.10.21:49200 → 198.51.100.9:? ; 192.168.10.22:49200 → 198.51.100.9:?`,R`NAT dynamique : une IP publique par machine. PAT : une IP, des ports différents.`,R`Même principe que dans ton cours NAT : pool d’adresses, puis une adresse et des ports.`,R`a) 192.168.10.21 → **198.51.100.40** ; 192.168.10.22 → **198.51.100.41** (premières adresses libres du pool).
b) Par exemple 192.168.10.21:49200 → **198.51.100.9:62001** ; 192.168.10.22:49200 → **198.51.100.9:62002** (le numéro exact est choisi par le routeur : l’important est qu’ils soient **différents**).
En PAT, les deux PC utilisent le **même port local 49200** : le routeur leur donne des **ports publics différents** pour savoir à qui renvoyer les réponses.`,3],
[2,'Quel type de NAT ?','',R`Associer : a) un serveur web interne doit être accessible depuis Internet ; b) 10 PC accèdent à Internet avec 1 IP publique ; c) on dispose de plusieurs IP publiques à prêter.`,R`Statique, PAT, dynamique.`,R`Tableau de synthèse du cours NAT.`,R`a) **NAT statique** (ou DNAT/redirection de port) · b) **PAT** · c) **NAT dynamique**.`,1],
[2,'Configurer des ports access','',R`Sur un switch Cisco, créer le VLAN 10 « ADMIN » et le VLAN 20 « ATELIER », puis affecter **fa0/1-12** au VLAN 10 et **fa0/13-24** au VLAN 20.`,R`vlan, name, interface range, switchport mode access, switchport access vlan.`,R`[[interface range fa0/1 - 12]].`,R`~~~cisco
vlan 10
 name ADMIN
vlan 20
 name ATELIER
interface range fa0/1 - 12
 switchport mode access
 switchport access vlan 10
interface range fa0/13 - 24
 switchport mode access
 switchport access vlan 20
~~~`,3],
[2,'802.1Q et trunk','',R`a) Combien d’octets l’étiquette 802.1Q ajoute-t-elle à la trame ? b) Combien de bits pour le VLAN ID et combien de VLAN utilisables ? c) Entre deux switchs portant les VLAN 10 et 20, quel mode de port utiliser ?`,R`TPID + PCP + DEI + VID.`,R`VID = 12 bits ; 0 et 4095 sont réservés.`,R`a) **4 octets** (TPID 0x8100 sur 2 octets + 2 octets TCI).
b) VID = **12 bits** → 4096 valeurs, **4094 VLAN utilisables** (1 à 4094).
c) Port **trunk** (trames étiquetées) avec [[switchport trunk allowed vlan 10,20]].`,2],
[2,'Switch : apprentissage et inondation','',R`Table CAM d’un switch : [[aa:aa:… → port 1]], [[bb:bb:… → port 6]]. Une trame arrive sur le **port 3** avec MAC source **cc:cc:…** et MAC destination **dd:dd:…** (inconnue).
**Q.** Que fait le switch ? Que contient sa table ensuite ?`,R`Il apprend avec la source, il commute avec la destination.`,R`Destination inconnue → inondation.`,R`1. **Apprentissage** : il ajoute [[cc:cc:… → port 3]].
2. **Commutation** : dd:dd:… est **inconnue** → il **inonde** la trame sur **tous les ports sauf le port 3**.
Quand dd:dd répondra, le switch apprendra son port.`,2],
[2,'Placer un serveur en DMZ','',R`L’entreprise héberge un site web public et une base clients sur le LAN.
**Q.** Où placer le serveur web ? Compléter la matrice de flux : (Internet → serveur web), (serveur web → base clients 3306), (Internet → base clients).`,R`Zone tampon, flux minimum, justification.`,R`Matrice : Source | Destination | Port | Action | Justification.`,R`Serveur web en **DMZ** : exposé à Internet mais **isolé du LAN** ; s’il est compromis, le pare-feu bloque l’accès au LAN.
| Source | Destination | Port/Proto | Action | Justification |
|---|---|---|---|---|
| WAN | DMZ web | 443/tcp | **Pass** | site public HTTPS |
| DMZ web | LAN base clients | 3306/tcp | **Pass** | l’application lit la base (seul flux autorisé) |
| WAN | LAN base clients | 3306/tcp | **Block** | jamais exposée (blocage par défaut) |
{{cours:CIEL2-U4-2-PKI — matrice de flux}}`,3],
/* 🔴 12 */
[3,'Trame hexa complète PUIS règle iptables','@hex',R`**Q6.** a) Décoder les ports TCP source et destination, le numéro de séquence et les drapeaux. b) Quel est le rôle de cette trame ? c) Le serveur 192.168.10.5 (Linux, iptables, politique INPUT DROP) doit accepter ce trafic **uniquement** depuis 192.168.20.0/26. Écrire la règle.`,R`Le segment TCP commence à l’octet 34 (0x22).`,R`c9 58 = 51544 ; 13 88 = 5000 ; 03 e8 = 1000 ; drapeaux 02 = SYN.`,R`a) Segment TCP à partir de l’octet 0x22 :
| Champ | Hexa | Valeur |
|---|---|---|
| Port source | c9 58 | \(201 \times 256 + 88\) = **51544** |
| Port destination | 13 88 | \(19 \times 256 + 136\) = **5000** |
| Seq | 00 00 03 e8 | **1000** |
| Longueur en-tête | a0 | \(10 \times 4\) = **40 octets** |
| Drapeaux | 02 | **SYN** |
b) C’est la **1ʳᵉ étape du handshake** : le client 192.168.20.7 demande l’ouverture d’une connexion vers l’API (port 5000).
c) Le serveur est la **destination** → chaîne **INPUT** :
~~~bash
iptables -A INPUT -p tcp -s 192.168.20.0/26 --dport 5000 -j ACCEPT
~~~
(+ [[-m state --state ESTABLISHED,RELATED -j ACCEPT]] pour les paquets suivants.)`,6],
[3,'RST : port fermé ou filtré ?','',R`~~~text
1  192.168.1.20 → 192.168.1.50  TCP 49822 → 22 [SYN] Seq=0
2  192.168.1.50 → 192.168.1.20  TCP 22 → 49822 [RST, ACK] Seq=1 Ack=1
3  192.168.1.20 → 192.168.1.50  TCP 49823 → 80 [SYN] Seq=0
4  192.168.1.20 → 192.168.1.50  TCP [TCP Retransmission] 49823 → 80 [SYN] Seq=0
5  192.168.1.20 → 192.168.1.50  TCP [TCP Retransmission] 49823 → 80 [SYN] Seq=0
~~~
**Q.** Interpréter les deux tentatives. Quelle règle iptables pourrait produire le comportement sur le port 80 ?`,R`Une réponse RST ou aucune réponse : que veut dire chacune ?`,R`DROP ne répond rien, REJECT répond.`,R`- **Port 22** : la machine répond immédiatement **RST, ACK** → le port est **fermé** (aucun service SSH n’écoute, ou un pare-feu en [[REJECT --reject-with tcp-reset]]).
- **Port 80** : **aucune réponse**, le client **retransmet** son SYN → les paquets sont **ignorés** : pare-feu en **DROP** (port « filtré »).
Règle possible : [[iptables -A INPUT -p tcp --dport 80 -j DROP]] (ou politique INPUT DROP sans règle autorisant le 80).`,4],
[3,'Relais DHCP entre VLAN','',R`Le serveur DHCP est dans le VLAN 10 (192.168.10.5). Les PC du VLAN 20 (192.168.20.0/24, passerelle = sous-interface du routeur 192.168.20.254) n’obtiennent qu’une adresse **169.254.x.x**.
**Q.** Expliquer et corriger (commande Cisco).`,R`Le Discover est un broadcast : traverse-t-il un routeur ?`,R`ip helper-address sur l’interface côté clients.`,R`- 169.254.x.x = **APIPA** : aucun serveur DHCP n’a répondu.
- Le **Discover** est un **broadcast** : le routeur (qui sépare les VLAN) **ne le transmet pas**.
**Correction** : activer le **relais DHCP** sur l’interface du VLAN 20 ; le routeur transformera le broadcast en **unicast** vers le serveur :
~~~cisco
interface g0/0.20
 ip helper-address 192.168.10.5
~~~
Le serveur doit aussi posséder une **étendue 192.168.20.0/24** (passerelle 192.168.20.254).`,4],
[3,'Router-on-a-stick complet','',R`Un routeur (port g0/0) relié en **trunk** à un switch porte les VLAN 10 (192.168.10.0/24) et 20 (192.168.20.0/24).
**Q.** a) Écrire la configuration du routeur (passerelles = .254). b) Écrire la config du port switch g0/24 relié au routeur. c) Quelle passerelle configurer sur un PC du VLAN 20 ?`,R`Une sous-interface par VLAN avec encapsulation dot1Q.`,R`L’interface physique doit être active (no shutdown).`,R`a)
~~~cisco
interface g0/0
 no shutdown
interface g0/0.10
 encapsulation dot1Q 10
 ip address 192.168.10.254 255.255.255.0
interface g0/0.20
 encapsulation dot1Q 20
 ip address 192.168.20.254 255.255.255.0
~~~
b)
~~~cisco
interface g0/24
 switchport mode trunk
 switchport trunk allowed vlan 10,20
~~~
c) **192.168.20.254** (la sous-interface du VLAN 20).`,5],
[3,'Ordonner tous les échanges d’une page web','',R`Un PC (IP et DNS déjà configurés, cache vide, table ARP vide) ouvre **https://www.exemple-ciel.fr/index.html**. Le serveur est sur Internet.
**Q.** Lister dans l’ordre les échanges (protocole, couche, destination) jusqu’à l’affichage de la page.`,R`Avant HTTPS, il faut connaître l’IP du site ; avant d’envoyer quoi que ce soit hors du LAN, il faut la MAC de la passerelle.`,R`ARP → DNS → TCP handshake → TLS → HTTP GET → 200 OK.`,R`1. **ARP** (couche 2) : « Qui a l’IP de ma **passerelle** ? » (broadcast) → réponse avec sa MAC.
2. **DNS** (UDP 53) vers le serveur DNS : « IP de www.exemple-ciel.fr ? » → 203.0.113.40 {{cours:9 - Client-Serveur Web}}.
3. **TCP handshake** (SYN, SYN-ACK, ACK) vers 203.0.113.40:**443**.
4. **TLS** : ClientHello, ServerHello + certificat, échange de clés, Finished.
5. **HTTP GET /index.html** (chiffré dans TLS).
6. Réponse **200 OK** + HTML ; le navigateur affiche (et demande les images/CSS).
(Si le DNS est sur un autre réseau, l’ARP vise la passerelle ; s’il est dans le LAN, l’ARP vise le DNS.)`,5],
[3,'PAT : suivre la réponse','',R`~~~text
| IP locale     | Port local | IP publique NAT | Port NAT | IP destination | Port dest |
| 192.168.10.21 | 50312      | 198.51.100.7    | 41001    | 203.0.113.80   | 80        |
| 192.168.10.21 | 50313      | 198.51.100.7    | 41002    | 203.0.113.80   | 80        |
| 192.168.10.34 | 50312      | 198.51.100.7    | 41003    | 203.0.113.80   | 443       |
~~~
Un paquet arrive d’Internet : **203.0.113.80:443 → 198.51.100.7:41003**.
**Q.** a) Vers qui le routeur le renvoie-t-il (IP:port) ? b) Pourquoi le PAT ne pourrait-il pas fonctionner avec UDP/TCP sans ports ? c) Un paquet arrive sur 198.51.100.7:**41010** : que se passe-t-il ?`,R`Cherche la ligne dont le port NAT correspond.`,R`Une entrée PAT n’existe que si une machine interne a initié la connexion.`,R`a) Port NAT 41003 → **192.168.10.34:50312**.
b) Avec une seule IP publique, seul le **port** permet de distinguer les connexions de plusieurs machines (et de plusieurs applications d’une même machine).
c) **Aucune entrée** dans la table → le paquet est **rejeté** (aucune machine interne n’a ouvert cette connexion). C’est pour cela que le NAT « masque » les machines internes.`,4],
[3,'Redirection de port : config et risque','',R`Un particulier veut accéder à son NAS (192.168.1.11, HTTPS port 5001) depuis l’extérieur via sa box (IP publique 50.50.50.50).
**Q.** a) Décrire la règle de redirection (DNAT) à créer. b) Écrire l’URL à utiliser de l’extérieur. c) Ton cours qualifie cette solution de « dangereuse » : pourquoi, et quelle alternative ?`,R`Port public → IP:port interne.`,R`Le NAS devient joignable par tout Internet.`,R`a) DNAT : **TCP 50.50.50.50:65001 → 192.168.1.11:5001** (le port public peut différer).
b) [[https://50.50.50.50:65001]]
c) Le NAS est **exposé à tout Internet** (scans, force brute, failles du NAS). Alternative du cours : **VPN** (accès chiffré et authentifié au LAN, rien d’exposé sauf le VPN) {{cours:NAT PAT REDIRECTION DE PORTS}}.`,4],
[3,'IPv6 : identifier et expliquer','',R`Un PC affiche :
~~~text
Adresse IPv6 . . . . . . : 2001:db8:acad:10::25/64
Adresse IPv6 de liaison locale : fe80::5c3a:1ff:fe22:9b10%12
Passerelle par défaut . . : fe80::1%12
~~~
**Q.** a) Type de chaque adresse. b) Combien de bits pour l’identifiant d’interface ? c) Pourquoi la passerelle est-elle une adresse fe80:: ? d) Par quoi ARP est-il remplacé ?`,R`2000::/3 global ; fe80::/10 lien-local.`,R`/64 → 128 − 64.`,R`a) 2001:db8:… → **unicast global** (2000::/3, ici préfixe de documentation) ; fe80::… → **lien-local** (non routée, auto-générée).
b) 128 − 64 = **64 bits** d’identifiant d’interface.
c) Les routeurs IPv6 s’annoncent avec leur adresse **lien-local** (messages RA) ; elle suffit car la passerelle est **sur le même lien**.
d) Par **NDP** (Neighbor Discovery, messages **ICMPv6** Neighbor Solicitation/Advertisement), en multicast — **pas de broadcast** en IPv6.`,4],
[3,'Capture DNS','',R`~~~text
1 192.168.10.33 → 192.168.10.10  DNS  Standard query 0x5a1f A intranet.delta.local
2 192.168.10.10 → 192.168.10.33  DNS  Standard query response 0x5a1f A intranet.delta.local CNAME srv-web.delta.local A 192.168.30.20  (TTL 3600)
3 192.168.10.33 → 192.168.30.20  TCP  52110 → 443 [SYN]
~~~
**Q.** a) Quel transport et quels ports sont utilisés en 1 et 2 ? b) Comment le client associe-t-il la réponse à sa question ? c) Que signifie TTL 3600 ? d) Que manque-t-il dans la zone delta.local fournie dans le dossier pour que ce résultat soit possible ?`,R`Le même identifiant apparaît dans la question et la réponse.`,R`DNS = UDP 53 ; identifiant de transaction 0x5a1f.`,R`a) **UDP**, port destination **53** (requête), port source 53 dans la réponse.
b) Par l’**identifiant de transaction 0x5a1f** (identique dans la requête et la réponse).
c) La réponse peut être gardée **en cache 3600 s (1 h)**.
d) Un enregistrement **CNAME** : [[intranet IN CNAME srv-web.delta.local.]]`,4],
[3,'Repérer un SYN flood','',R`Extrait d’une capture sur un serveur web (10 s) :
~~~text
203.0.113.7:40001 → 192.168.30.20:80 [SYN]
198.51.100.2:51234 → 192.168.30.20:80 [SYN]
192.0.2.99:33333 → 192.168.30.20:80 [SYN]
192.168.30.20:80 → 203.0.113.7:40001 [SYN, ACK]
... 12 000 SYN en 10 s depuis des IP toutes différentes, aucun ACK final
~~~
**Q.** a) Nommer l’attaque et expliquer son principe. b) Pourquoi les IP sources sont-elles toutes différentes ? c) Proposer deux contre-mesures.`,R`Des SYN sans le 3ᵉ temps du handshake.`,R`Cours : exploitation non éthique du flag SYN.`,R`a) **SYN flood** (déni de service) : l’attaquant envoie des milliers de SYN **sans jamais envoyer l’ACK final** ; le serveur garde des connexions **semi-ouvertes** jusqu’à **saturer** sa file d’attente {{cours:2 - Le modèle OSI TCP}}.
b) Les IP sources sont **usurpées** (spoofing) : les SYN-ACK partent vers des machines qui n’ont rien demandé, et il est impossible de bloquer une seule IP.
c) **SYN cookies** sur le serveur ; **limitation de débit** des SYN au pare-feu (ex : [[iptables -A INPUT -p tcp --syn -m limit --limit 50/s -j ACCEPT]] puis DROP) ; protection anti-DDoS de l’hébergeur.`,4],
[3,'Efficacité de l’encapsulation','',R`Une trame Ethernet transporte un segment TCP sans option dans un paquet IPv4 sans option.
a) Taille de la trame (en-tête Ethernet 14 + FCS 4) pour **1460 octets** de données. Efficacité ? b) Même calcul pour une requête **Modbus TCP de 12 octets**. c) Conclure.`,R`Additionne les en-têtes : 14 + 20 + 20 + données + 4.`,R`Efficacité = données / taille totale.`,R`a) 14 + 20 + 20 + 1460 + 4 = **1518 octets** ; efficacité = 1460 / 1518 ≈ **96,2 %**.
b) 14 + 20 + 20 + 12 + 4 = **70 octets** ; efficacité = 12 / 70 ≈ **17,1 %**.
c) Les petits messages industriels « gaspillent » beaucoup en en-têtes : le débit **utile** est bien inférieur au débit de la liaison.`,4],
[3,'Intra-zone ou inter-zone ?','',R`Réseau : LAN (VLAN 10, 192.168.10.0/24), DMZ (VLAN 30, 192.168.30.0/24), pfSense entre les zones.
Pour chaque flux, dire s’il **traverse le pare-feu** et s’il faut une règle pfSense :
1. Un PC du LAN joint le contrôleur de domaine du LAN (Kerberos 88).
2. Un PC du LAN ouvre le GLPI en DMZ (443).
3. Le serveur GLPI (DMZ) interroge le DNS du LAN (53).
4. La réponse du GLPI au PC (flux 2).
5. Deux serveurs ont la même adresse réseau mais sont dans deux VLAN différents.`,R`Même zone = pas de passage par pfSense.`,R`Le retour d’un flux autorisé est automatique (stateful).`,R`1. **Non** (intra-LAN) : pas de règle pfSense ; filtrage par les **pare-feux hôtes**.
2. **Oui** : sur l’**interface LAN**, il faut une règle « Pass » en TCP, avec pour source le réseau LAN et pour destination GLPI, port 443.
3. **Oui** : flux **initié par la DMZ** → règle sur l’**interface DMZ** vers DNS_LAN:53 (TCP/UDP).
4. **Aucune règle** : pfSense est **stateful**, le retour est autorisé automatiquement.
5. **Erreur d’architecture** : un sous-réseau = un seul VLAN ; redéfinir l’adressage (aucune règle ne corrige ça).
{{cours:CIEL2-U4-3-Pfsense §9}}`,5]
]});
