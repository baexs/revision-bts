/* ===================== BUS & LIAISONS ===================== */
REV.add('bus',{
name:'Bus, liaisons série & conversions',abbr:'BUS',color:'#fb923c',cov:'part',
desc:'RS232, RS485, Modbus RTU / TCP (maître, esclaves, adresses, trames), I2C, SPI, NFC / RFID, trame série asynchrone, bauds et débit, XON/XOFF, 4-20 mA, conversions décimal / binaire / hexadécimal. Tes cours : « Bus de terrain », « Le bus RS485 », « Le protocole Modbus », « Le bus I2C », « NFC-RFID », fiches n°6, 9, 10.',
fiche:[
{h:'Conversions décimal, binaire, hexadécimal',cov:'cours',
simple:R`- **Binaire** (base 2) : 2 chiffres, 0 et 1. Les rangs valent 1, 2, 4, 8, 16, 32, 64, 128… {{cours:1 - Les fondamentaux en informatique}}
- **Hexadécimal** (base 16) : 16 chiffres **0-9 puis A=10, B=11, C=12, D=13, E=14, F=15**. **Un chiffre hexa = 4 bits** (un « quartet »). C’est la façon **compacte** d’écrire du binaire : 1 octet = 2 chiffres hexa.
**Décimal → binaire** : soustraire les puissances de 2 de la plus grande à la plus petite (méthode des pièces), ou diviser par 2 et lire les restes **de bas en haut**.
**Binaire → hexa** : couper en paquets de 4 bits **en partant de la droite**.
**Hexa → décimal** : 0x1F4 = \(1 \times 256 + 15 \times 16 + 4\) = **500**.`,
exam:R`« **Convertir** … », « **Donner la valeur hexadécimale à placer dans la trame** », « **Positionner les interrupteurs** (switchs DIP) pour l’adresse … » → écrire l’adresse en **binaire sur 8 bits**.`,
memo:R`| Déc | Bin | Hex | | Déc | Bin | Hex |
|---|---|---|---|---|---|---|
| 0 | 0000 | 0 | | 8 | 1000 | 8 |
| 1 | 0001 | 1 | | 9 | 1001 | 9 |
| 2 | 0010 | 2 | | 10 | 1010 | A |
| 3 | 0011 | 3 | | 11 | 1011 | B |
| 4 | 0100 | 4 | | 12 | 1100 | C |
| 5 | 0101 | 5 | | 13 | 1101 | D |
| 6 | 0110 | 6 | | 14 | 1110 | E |
| 7 | 0111 | 7 | | 15 | 1111 | F |
- Puissances utiles : \(2^{8} = 256\), \(2^{10} = 1024\), \(2^{12} = 4096\), \(2^{16} = 65\,536\).
- n bits → \(2^{n}\) valeurs, de 0 à \(2^{n} - 1\).
- Notations : [[0x41]], [[41h]], [[$41]] ; binaire [[0b01000001]].`,
pieges:R`!! Oublier les zéros à gauche : 5 sur un octet = [[00000101]].
!! 1 Kio = 1024 octets, 1 ko = 1000 octets (cours : un disque de 500 Go affiche 465 Gio sous Windows).`},
{h:'Liaison série asynchrone, bauds, RS232',cov:'part',
simple:R`Une liaison série asynchrone (UART), c’est **envoyer un mot lettre par lettre en morse**, sans horloge commune : les deux côtés se mettent d’accord **à l’avance** sur la **vitesse** (9600 bauds…) et le **format** (**8N1**). Chaque caractère est **encadré** :
- au repos la ligne est à **1** ;
- un **bit de start à 0** (« attention, ça commence ») ;
- **5 à 8 bits de données**, **bit de poids faible (LSB) en premier** ;
- éventuellement un **bit de parité** (contrôle) ;
- **1 ou 2 bits de stop à 1**.
**8N1** = 8 bits de données, **N**o parité, **1** stop → **10 bits** par caractère.
**Baud** = nombre de **symboles** par seconde ; **bit/s** = bauds × bits par symbole. En série classique, 1 symbole = 1 bit → **\(9600 \,\text{bauds} = 9600 \,\text{bit/s}\)** {{cours:Fiche savoir n°9}}.
**RS232** {{hors}} : liaison **point à point**, **full-duplex** (TX et RX séparés), tensions **non différentielles** (±3 à ±15 V, **1 logique = tension négative**), quelques mètres (≈ 15 m), connecteur DB9, TX de l’un relié au **RX** de l’autre.`,
exam:R`- « **Calculer la durée** de transmission d’une trame » → nb de caractères × 10 bits / débit.
- « **Représenter le chronogramme** du caractère … » → start, données LSB d’abord, parité, stop.
- « **Calculer le bit de parité** ».`,
memo:R`| Paramètre | Exemple |
|---|---|
| Durée d’un bit | 1 / 9600 ≈ **104 µs** |
| Durée d’un caractère 8N1 | \(10 \times 104 \,\mu\text{s}\) ≈ **1,04 ms** |
| Caractères par seconde à 9600 8N1 | 9600 / 10 = **960** |
| Débit utile à 9600 8N1 | \(960 \times 8\) = **7680 bit/s** |
- **Parité paire** : le bit de parité rend le **nombre total de 1 pair** ; **impaire** : impair.
- Contrôle de flux **logiciel XON (0x11) / XOFF (0x13)** ; **matériel RTS/CTS** ; présence **DTR/DSR** {{cours:Fiche savoir n°10}}.`,
pieges:R`!! Coquille dans ta fiche n°9 : « 8 bits à 9600 bauds → 76 800 bit/s » est faux ; en liaison série, **\(9600 \,\text{bauds} = 9600 \,\text{bit/s}\)**, soit **960 caractères/s** en 8N1 (1200 si on oublie start et stop).
!! Les données partent **LSB en premier** : 0x41 = 0100 0001 est émis **1,0,0,0,0,0,1,0**.`},
{h:'RS485 et bus de terrain',cov:'cours',
simple:R`RS485, c’est **un téléphone à deux fils torsadés partagé par tout un immeuble** : la donnée est codée par la **différence de tension** entre les fils A et B. Un parasite touche **les deux fils pareil**, la différence ne change pas → **très robuste au bruit** (usine) {{cours:Le bus RS485}}.
- **Multipoint** : jusqu’à **32 nœuds** par segment ; **1200 m** ; **half-duplex** (talkie-walkie : un seul parle à la fois).
- **Résistances de terminaison 120 Ω** aux **deux extrémités** du bus (évitent les réflexions du signal).
- RS485 = **couche physique seulement** : il faut un **protocole** par-dessus (Modbus RTU, Profibus).
Le **4-20 mA** est un signal **analogique en courant** : 4 mA = minimum de la mesure, 20 mA = maximum. **0 mA = fil coupé** (détection de panne), et le courant est peu sensible aux parasites {{cours:Fiche savoir n°6}}.`,
memo:R`| Bus | Fils | Distance | Nœuds | Duplex | Synchro |
|---|---|---|---|---|---|
| RS232 | TX, RX, GND | ≈ 15 m | 2 (point à point) | full | asynchrone |
| RS485 | A, B (+ GND) | 1200 m | 32 / segment | **half** (2 fils) | asynchrone |
| I2C | SDA, SCL | < 1 m | 7 bits : 128 adresses, 112 utilisables | half | **horloge SCL** |
| SPI | SCLK, MOSI, MISO, CS | quelques cm | 1 maître, 1 CS par esclave | **full** | horloge SCLK |
| CAN | CAN_H, CAN_L | 40 m (1 Mbit/s) à 1 km | ≈ 110 | half | — |
| 4-20 mA | 2 fils (boucle) | centaines de m | 1 par boucle | — | analogique |
Formule 4-20 mA (cours) : **I = 4 + (X − Xmin) / (Xmax − Xmin) × 16**`},
{h:'Modbus RTU et Modbus TCP',cov:'cours',
simple:R`Modbus, c’est **un professeur qui interroge ses élèves un par un** : le **maître** pose une question à **un** esclave (par son **numéro**), seul cet esclave répond. Les esclaves ne parlent **jamais** sans être interrogés → pas de collision {{cours:Le protocole Modbus}}.
- **Adresses esclaves : 1 à 247** ; **0 = broadcast** (ordre à tous, pas de réponse).
- Trame RTU : **[Adresse][Code fonction][Données][CRC 16 bits]**.
- Les données de l’esclave sont rangées dans 4 types de **registres** (coils, discrete inputs, input registers, holding registers).
- Erreur : l’esclave renvoie **code fonction + 0x80** puis un **code d’exception**.
- **Modbus TCP** : même dialogue mais sur Ethernet, **port 502**, avec un en-tête **MBAP** de 7 octets et **sans CRC** (TCP s’occupe des erreurs).`,
exam:R`- « **Décoder la trame** » (adresse, fonction, registre de départ, nombre, valeurs).
- « **Construire la trame** de requête » pour lire / écrire.
- « **Expliquer la réponse d’exception** ».
- « **Justifier** le choix RTU / TCP ».`,
memo:R`| Code | Action | Registres |
|---|---|---|
| 01 | lire des coils | 0xxxx (bits, L/E) |
| 02 | lire des entrées discrètes | 1xxxx (bits, lecture seule) |
| 03 | lire des holding registers | 4xxxx (16 bits, L/E) |
| 04 | lire des input registers | 3xxxx (16 bits, lecture seule) |
| 05 | forcer une sortie TOR (coil) | |
| 06 | modifier **un seul** registre de maintien | |
| 15 (0x0F) | forcer plusieurs sorties TOR | |
| 16 (0x10) | modifier **plusieurs** registres d’un coup | |
| Exception | Sens |
|---|---|
| 01 | fonction non supportée |
| 02 | adresse de donnée invalide |
| 03 | valeur invalide |
| 04 | défaillance de l’esclave |
| 06 | esclave occupé |
~~~text
Requête : 01 03 00 00 00 01 [CRC]   -> esclave 1, lire 1 holding register à partir de 0
Réponse : 01 03 02 00 EB [CRC]      -> 2 octets de données : 0x00EB = 235
Erreur  : 01 83 02 [CRC]            -> 0x83 = 0x03 + 0x80, exception 02
~~~
- **40001** désigne le **holding register d’offset 0** (le « 4 » n’est pas transmis).
- **MBAP** (Modbus TCP) : Transaction ID (2) + Protocol ID = 0 (2) + Longueur (2) + Unit ID (1).`,
pieges:R`!! Le registre **40010** a l’**offset 9** (0x0009) dans la trame.
!! Les valeurs 16 bits sont **big-endian** (octet de poids fort en premier).
!! L’adresse de l’esclave est **une** donnée de la trame, pas un registre.`},
{h:'I2C et SPI',cov:'part',
simple:R`- **I2C**, c’est **une salle de classe avec un tableau et une craie partagés** : **2 fils** pour tout le monde (**SDA** données, **SCL** horloge), chaque esclave a **une adresse sur 7 bits**. Le maître commence par **START**, envoie **adresse + bit R/W**, l’esclave répond **ACK**, … puis **STOP**. Les lignes ont des **résistances de tirage (pull-up)**. Courtes distances (< 1 m) {{cours:Le bus I2C}}.
- **SPI** {{hors}} : **un chef de chantier avec un talkie par ouvrier** : 4 fils (**SCLK**, **MOSI** maître→esclave, **MISO** esclave→maître, **CS** sélection) ; **pas d’adresse**, le maître **choisit l’esclave en mettant son CS à 0** ; **full-duplex**, **très rapide** (MHz), mais **un fil CS par esclave**.`,
memo:R`| | I2C | SPI |
|---|---|---|
| Fils | 2 (SDA, SCL) + GND | 4 (SCLK, MOSI, MISO, CS) + 1 CS/esclave |
| Adressage | 7 bits (+ R/W) | aucun (fil CS) |
| Vitesse | 100 kHz / 400 kHz / 3,4 MHz | plusieurs MHz |
| Duplex | half | full |
| Accusé de réception | ACK/NACK | non |
- Octet d’adresse I2C = (adresse << 1) | R/W : 0x48 en écriture → **0x90**, en lecture → **0x91**.
- **START** : SDA descend (**1 → 0**) alors que SCL reste à 1 ; **STOP** : SDA remonte (**0 → 1**) alors que SCL reste à 1.
- **ACK** : le récepteur **tire SDA à 0** au 9ᵉ coup d’horloge ; NACK : SDA reste à 1.`,
pieges:R`!! Attention à une coquille possible dans ton cours I2C : le **START** est un **front descendant** de SDA (1 → 0) avec SCL haut ; le **front montant** de SDA avec SCL haut, c’est le **STOP**.
!! Arduino Uno : SDA = **A4**, SCL = **A5**.`},
{h:'NFC et RFID',cov:'cours',
simple:R`La RFID, c’est **un badge qui répond quand on l’appelle par radio** : le **lecteur** émet un champ ; une étiquette **passive** (sans pile) **s’alimente avec ce champ** (induction magnétique) et renvoie ses données. Le **NFC** est une RFID à **très courte portée (≤ 10 cm)** à **13,56 MHz**, utilisée par les smartphones, le paiement sans contact, les badges {{cours:Cours sur le NFC-RFID}}.`,
memo:R`| Bande | Fréquence | Portée | Usages |
|---|---|---|---|
| BF (LF) | 125 / 135 kHz | qq cm | badges anciens, animaux |
| HF | **13,56 MHz** | ≤ 10 cm (NFC) | badges MIFARE, paiement, transports |
| UHF | 860-960 MHz | plusieurs m | logistique, inventaire |
- Débits NFC : **106, 212, 424 kbit/s** ; ISO/CEI **14443**.
- **Passif** (alimenté par le lecteur), **BAP** (pile pour l’électronique), **actif** (émet seul).
- Classes 0/1 : lecture seule (identifiant **TID/UID**) ; 2 : écriture ; 3 : passif assisté ; 4 : actif ; 5 : interrogateurs.
- **Anticollision** : lire plusieurs tags présents en même temps.
- Mémoire d’un tag : ROM (sécurité, OS), RAM (temporaire), mémoire non volatile (données).`}
],
docs:{
modbus:['Extrait — Variateur de pompe esclave Modbus RTU',R`Liaison : RS485 2 fils, **19 200 bit/s, 8 bits, parité paire, 1 stop (8E1)**. Adresse esclave réglable par roues codeuses : **1 à 247** (réglée à **7**).
| Registre | Type | Contenu | Unité |
|---|---|---|---|
| 40001 | holding | consigne de vitesse | tr/min |
| 40002 | holding | rampe d’accélération | 0,1 s |
| 30001 | input | vitesse mesurée | tr/min |
| 30002 | input | courant moteur | 0,1 A |
| 00001 | coil | marche (1) / arrêt (0) | — |
Codes fonction acceptés : 01, 03, 04, 05, 06, 16.`]
},
ex:[
/* 🟢 5 */
[1,'Décimal → binaire et hexa','',R`Convertir en binaire (8 bits, ou 16 bits si besoin) et en hexadécimal : **45**, **200**, **255**, **1023**.`,R`Puissances de 2 : 128, 64, 32, 16, 8, 4, 2, 1.`,R`Paquets de 4 bits pour l’hexa.`,R`| Déc | Binaire | Hexa |
|---|---|---|
| 45 | 0010 1101 (32+8+4+1) | 0x2D |
| 200 | 1100 1000 (128+64+8) | 0xC8 |
| 255 | 1111 1111 | 0xFF |
| 1023 | 0000 0011 1111 1111 | 0x03FF |`,2],
[1,'Hexa → décimal','',R`Convertir en décimal : **0x7F**, **0xA5**, **0x1F4**, **0xFFFF**.`,R`Chaque rang vaut 16 fois le précédent.`,R`0xA5 = \(10 \times 16 + 5\).`,R`- 0x7F = \(7 \times 16 + 15\) = **127**
- 0xA5 = \(10 \times 16 + 5\) = **165**
- 0x1F4 = \(1 \times 256 + 15 \times 16 + 4\) = **500**
- 0xFFFF = \(2^{16} - 1\) = **65 535**`,1],
[1,'Quel bus ?','',R`Associer chaque description à **RS232, RS485, I2C ou SPI** :
a) 2 fils dont une horloge, adresses sur 7 bits ; b) différentiel, 1200 m, 32 nœuds ; c) point à point, TX/RX croisés, ±12 V ; d) 4 fils, un fil de sélection par esclave, full-duplex.`,R`Pense au nombre de fils et à l’adressage.`,R`Différentiel = RS485.`,R`a) **I2C** · b) **RS485** · c) **RS232** · d) **SPI**.`,1],
[1,'Que signifie 9600 8N1 ?','',R`Expliquer le paramétrage **9600 8N1** d’un port série et le nombre de bits transmis par caractère.`,R`Vitesse, données, parité, stop.`,R`Ne pas oublier le bit de start.`,R`- **9600** bauds (= 9600 bit/s en série classique)
- **8** bits de données
- **N** : pas de bit de parité
- **1** bit de stop
Par caractère : 1 start + 8 données + 1 stop = **10 bits**.`,1],
[1,'NFC en bref','',R`Donner : la fréquence du NFC, sa portée maximale, la différence entre un tag **passif** et un tag **actif**.`,R`Lis le cours NFC-RFID.`,R`Induction magnétique.`,R`- Fréquence **13,56 MHz**, portée **≈ 10 cm max**.
- **Passif** : pas de pile, **alimenté par le champ du lecteur** (induction) puis répond par rétromodulation.
- **Actif** : possède sa propre alimentation et **émet son propre champ**.`,1],
/* 🟠 10 */
[2,'Temps de transmission série','',R`Une passerelle envoie **100 octets** à **9600 bauds en 8N1**.
a) Durée d’un bit ? d’un caractère ? b) Durée totale ? c) Nombre de caractères par seconde et débit **utile** ?`,R`10 bits par caractère.`,R`1 / 9600 s par bit.`,R`a) Bit : 1 / 9600 ≈ **104,2 µs** ; caractère : \(10 \times 104{,}2 \,\mu\text{s}\) ≈ **1,042 ms**.
b) \(100 \times 1{,}042 \,\text{ms}\) ≈ **104,2 ms**.
c) 9600 / 10 = **960 caractères/s** ; débit utile = \(960 \times 8\) = **7680 bit/s**.`,2],
[2,'Chronogramme d’un caractère','',R`Représenter (suite de 0 et 1, du premier émis au dernier) l’émission du caractère **'A'** (0x41) en **8N1**, ligne au repos à 1.`,R`Start, puis les 8 bits LSB en premier, puis stop.`,R`0x41 = 0100 0001.`,R`0x41 = **0100 0001** → émis du bit 0 au bit 7 : 1 0 0 0 0 0 1 0
| repos | start | b0 | b1 | b2 | b3 | b4 | b5 | b6 | b7 | stop | repos |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **0** | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 | **1** | 1 |`,3],
[2,'Bit de parité','@modbus',R`Le variateur est configuré en **8E1** (parité **paire**, *Even*). Calculer le bit de parité pour les octets **0x41** et **0x43**. Combien de bits par caractère ?`,R`Compte les 1 de l’octet.`,R`Parité paire : le total de 1 (données + parité) doit être pair.`,R`- 0x41 = 0100 0001 → **deux** 1 (pair) → bit de parité = **0**.
- 0x43 = 0100 0011 → **trois** 1 (impair) → bit de parité = **1**.
8E1 = 1 start + 8 données + 1 parité + 1 stop = **11 bits** par caractère.`,2],
[2,'Décoder une requête et sa réponse','',R`Requête : [[01 03 00 00 00 01 84 0A]] ; réponse : [[01 03 02 00 EB F8 0B]].
Décoder chaque champ et donner la valeur lue en décimal.`,R`Adresse, fonction, puis données selon la fonction.`,R`0x00EB = \(14 \times 16 + 11\).`,R`**Requête** : 01 = esclave 1 ; 03 = lire holding registers ; 00 00 = registre de départ 0 (40001) ; 00 01 = 1 registre ; 84 0A = CRC.
**Réponse** : 01 = esclave 1 ; 03 = fonction ; 02 = **nombre d’octets** de données ; 00 EB = valeur ; F8 0B = CRC.
0x00EB = \(14 \times 16 + 11\) = **235**.`,3],
[2,'Réponse d’exception','@modbus',R`Le maître envoie au variateur [[07 03 00 0A 00 01 …]] et reçoit [[07 83 02 …]].
**Q.** Interpréter la réponse et expliquer l’erreur à l’aide de la documentation.`,R`0x83 = 0x03 + 0x80.`,R`Exception 02 = adresse invalide.`,R`- 0x83 = 0x03 + **0x80** → **réponse d’exception** à la fonction 03.
- Code **02** = **Illegal Data Address** : le registre demandé n’existe pas.
- La requête lit l’offset **0x000A = 10**, soit le registre **40011** ; la doc ne définit que **40001 et 40002** → erreur logique.`,2],
[2,'Adresse I2C et séquence','',R`Un capteur I2C a l’adresse **0x48**. Le maître veut lui **écrire** la valeur 0x10.
a) Quel octet d’adresse est envoyé (écriture) ? et pour une lecture ? b) Écrire la séquence complète (qui envoie quoi).`,R`Adresse 7 bits décalée + bit R/W.`,R`0x48 << 1 = 0x90.`,R`a) 0x48 = 100 1000 → décalé : 1001 000**0** = **0x90** (écriture, R/W = 0) ; lecture : **0x91** \((R/W = 1)\).
b) 1. **START** (maître) 2. **0x90** (maître) 3. **ACK** (capteur) 4. **0x10** (maître) 5. **ACK** (capteur) 6. **STOP** (maître) {{cours:Le bus I2C}}.`,3],
[2,'RS485 : justifier','',R`Pour relier 20 capteurs répartis sur **600 m** dans un atelier bruyant (moteurs), justifier le choix du **RS485** et préciser : où placer les résistances de 120 Ω ? peut-on émettre et recevoir en même temps sur 2 fils ?`,R`Distance, nœuds, bruit, terminaison, duplex.`,R`Transmission différentielle.`,R`- **Distance** 600 m < **1200 m** ✓ ; **20 nœuds** < **32** ✓.
- **Différentiel** : le bruit s’ajoute sur A et B, la différence A − B l’élimine → robuste en atelier.
- **120 Ω aux deux extrémités** du bus (premier et dernier nœud), pas sur chaque capteur.
- 2 fils → **half-duplex** : maître et esclave parlent **chacun leur tour** (Modbus maître/esclave s’y prête).`,3],
[2,'Calcul 4-20 mA','',R`Un capteur de température délivre 4 mA à **−15 °C** et 20 mA à **150 °C** (fiche n°6).
a) Quel courant pour **50 °C** ? b) Quelle température pour **12 mA** ? c) Le courant mesuré est **0 mA** : interprétation ?`,R`\(I = 4 + (T + 15) / 165 \times 16\).`,R`Inverse : \(T = (I - 4) / 16 \times 165 - 15\).`,R`a) \(I = 4 + (50 + 15) / 165 \times 16 = 4 + 65/165 \times 16 \approx 4 + 6{,}30\) = **10,30 mA**.
b) \(T = (12 - 4) / 16 \times 165 - 15 = 0{,}5 \times 165 - 15\) = **67,5 °C**.
c) 0 mA est **hors de la plage 4-20** : **boucle coupée** ou capteur en panne (c’est l’intérêt du « zéro décalé » à 4 mA) {{cours:Fiche savoir n°6}}.`,3],
[2,'Bauds et bit/s','',R`Un modem utilise une modulation à **4 symboles** différents à **2400 bauds**.
a) Combien de bits par symbole ? b) Débit en bit/s ? c) Corriger l’affirmation : « 8 bits à 9600 bauds donnent 76 800 bit/s ».`,R`4 symboles = \(2^{2}\) → 2 bits.`,R`bit/s = bauds × bits par symbole.`,R`a) \(4 = 2^{2}\) → **2 bits par symbole** (00, 01, 10, 11).
b) \(2400 \times 2\) = **4800 bit/s**.
c) En liaison série, **1 symbole = 1 bit** → 9600 bauds = **9600 bit/s**, soit 1200 octets/s sans compter start/stop (**960** caractères/s en 8N1). Les 8 bits d’un caractère sont **envoyés les uns après les autres**, ils ne multiplient pas le débit {{cours:Fiche savoir n°9}}.`,2],
[2,'Contrôle de flux','',R`Une imprimante série reçoit des données plus vite qu’elle n’imprime.
a) Expliquer le rôle de **XON/XOFF** et donner leurs codes. b) Quelle alternative **matérielle** ? c) Pourquoi XON/XOFF pose-t-il problème pour transmettre un fichier **binaire** ?`,R`Fiche n°10.`,R`0x11 et 0x13 peuvent apparaître dans les données binaires.`,R`a) Quand son tampon est presque plein, l’imprimante envoie **XOFF (0x13)** → l’émetteur **s’arrête** ; quand elle est prête, **XON (0x11)** → reprise.
b) **RTS/CTS** (lignes dédiées Request To Send / Clear To Send).
c) Un fichier binaire peut **contenir** les octets 0x11 ou 0x13 : l’émetteur les prendrait pour des ordres XON/XOFF → il faut un contrôle **matériel** {{cours:Fiche savoir n°10}}.`,2],
/* 🔴 10 */
[3,'Construire une trame FC16','@modbus',R`On veut écrire dans le variateur (esclave **7**) la **consigne 1450 tr/min** (40001) et la **rampe 2,5 s** (40002) en **une seule** requête.
a) Quelle fonction ? b) Écrire la trame (sans le CRC) en hexadécimal. c) Combien d’octets au total avec le CRC ? Durée à 19 200 bit/s en 8E1 ? d) Donner la réponse attendue de l’esclave (sans CRC).`,R`Fonction 16 (0x10) : adresse de départ, nombre de registres, nombre d’octets, valeurs.`,R`1450 = 0x05AA ; rampe en 0,1 s → 25 = 0x0019.`,R`a) **16 (0x10)** : écrire plusieurs registres.
b) [[07 10 00 00 00 02 04 05 AA 00 19]]
- 07 esclave ; 10 fonction ; 00 00 registre de départ (40001 → offset 0) ; 00 02 deux registres ; 04 octets de données ; **05 AA** = 1450 ; **00 19** = 25 (2,5 s en dixièmes).
c) 11 + 2 (CRC) = **13 octets** × \(11 \,\text{bits} = 143 \,\text{bits} / 19\,200\) ≈ **7,45 ms**.
d) Écho de l’adresse et du nombre : [[07 10 00 00 00 02]] + CRC.`,5],
[3,'Trame Modbus TCP dans Wireshark','',R`Capture : [[192.168.20.5:49210 → 192.168.20.30:502]], données TCP :
~~~text
00 2A 00 00 00 06 07 04 00 00 00 02
~~~
puis la réponse : [[00 2A 00 00 00 07 07 04 04 05 A0 00 2F]]
**Q.** a) Décoder l’en-tête MBAP et la requête. b) Décoder la réponse en utilisant la doc du variateur. c) Pourquoi n’y a-t-il pas de CRC ? d) Quelle règle de pare-feu (iptables) sur l’automate n’autoriserait que la supervision ?`,R`MBAP = 7 octets ; ensuite la PDU (fonction + données).`,R`Fonction 04 = input registers (30001…).`,R`a) MBAP : **00 2A** transaction n°42 ; **00 00** protocole Modbus ; **00 06** = 6 octets suivent ; **07** unit ID (esclave 7). PDU : **04** lire input registers, **00 00** départ 30001, **00 02** deux registres.
b) Réponse : transaction 42 ; longueur 7 ; unité 7 ; fonction 04 ; **04** octets ; **05 A0** = 1440 → **vitesse mesurée 1440 tr/min** ; **00 2F** = 47 → **courant 4,7 A** (unité 0,1 A).
c) Le contrôle d’erreur est assuré par **TCP/IP** (et Ethernet) : le CRC RTU est inutile.
d) [[iptables -A INPUT -p tcp -s 192.168.20.5 --dport 502 -j ACCEPT]] avec politique INPUT DROP (+ ESTABLISHED,RELATED).`,6],
[3,'Temps de cycle d’un bus Modbus RTU','',R`Un maître interroge **20 esclaves** à tour de rôle à **9600 bit/s, 8N1**. Pour chaque esclave : requête **8 octets**, silence inter-trame de **3,5 caractères** après chaque trame, temps de traitement de l’esclave **5 ms**, réponse **7 octets**.
a) Durée d’un échange avec un esclave ? b) Temps pour interroger les 20 ? c) Même calcul à **19 200 bit/s**. d) Conclure pour une alarme qui doit être vue en moins de 0,5 s.`,R`Durée caractère à 9600 = 1,042 ms.`,R`Requête + silence + traitement + réponse + silence.`,R`a) Caractère = \(10 / 9600 = 1{,}042 \,\text{ms}\). Requête \(8 \times 1{,}042 = 8{,}33 \,\text{ms}\) ; silence \(3{,}5 \times 1{,}042 = 3{,}65 \,\text{ms}\) ; traitement 5 ms ; réponse \(7 \times 1{,}042 = 7{,}29 \,\text{ms}\) ; silence 3,65 ms.
Total ≈ 8,33 + 3,65 + 5 + 7,29 + 3,65 ≈ **27,9 ms**.
b) \(20 \times 27{,}9\) ≈ **558 ms**.
c) À 19 200 : 4,17 + 1,82 + 5 + 3,65 + 1,82 ≈ 16,5 ms → × 20 ≈ **329 ms**.
d) À 9600 bit/s, le cycle (558 ms) **dépasse 0,5 s** ✗ ; à 19 200 bit/s (329 ms) ✓. On peut aussi interroger l’esclave critique **plus souvent**.`,5],
[3,'Lire un capteur I2C (LM75)','',R`Un capteur de température I2C (adresse **0x48**) renvoie sa mesure dans le registre 0x00 sur **2 octets** : l’octet de poids fort = partie entière **signée** (complément à 2), le bit 7 de l’octet de poids faible = **0,5 °C**.
a) Écrire la séquence I2C de lecture du registre 0x00 (avec **repeated START**). b) Convertir les réponses [[0x19 0x80]] et [[0xE7 0x00]]. c) Écrire le code Arduino ([[Wire]]) de lecture.`,R`On écrit d’abord le numéro de registre, puis on relit sans libérer le bus.`,R`0x19 = 25 ; 0xE7 = 231 → 231 − 256.`,R`a) START → **0x90** (écriture) → ACK → **0x00** (registre) → ACK → **repeated START** → **0x91** (lecture) → ACK → octet MSB (capteur) → **ACK** (maître) → octet LSB (capteur) → **NACK** (maître, dernier octet) → STOP.
b) 0x19 0x80 → 25 + 0,5 = **25,5 °C** ; 0xE7 0x00 → 231 − 256 = **−25,0 °C**.
c)
~~~cpp
#include <Wire.h>
float lireTemp() {
  Wire.beginTransmission(0x48);
  Wire.write(0x00);                 // pointeur sur le registre température
  Wire.endTransmission(false);      // false = repeated START
  Wire.requestFrom(0x48, 2);
  int8_t msb = Wire.read();         // signé
  uint8_t lsb = Wire.read();
  return msb + ((lsb & 0x80) ? 0.5 : 0.0);
}
~~~`,5],
[3,'I2C ou SPI ?','',R`Une carte doit dialoguer avec : un **écran TFT** (rafraîchissement d’images, 20 Mbit/s), un **convertisseur analogique** rapide, et **trois capteurs** de température lents.
**Q.** a) Choisir un bus pour chaque périphérique et justifier. b) Compter les fils nécessaires si on mettait **tout** en SPI (5 esclaves) puis tout en I2C. c) Pourquoi l’I2C a-t-il besoin de résistances de pull-up et pas le SPI ?`,R`Débit et nombre de fils.`,R`SPI : 3 fils communs + 1 CS par esclave.`,R`a) Écran et CAN rapides → **SPI** (plusieurs MHz, full-duplex) ; capteurs lents → **I2C** (2 fils partagés, adressage, ACK).
b) Tout SPI : SCLK + MOSI + MISO + **5 CS** = **8 fils** (+ GND). Tout I2C : **2 fils** (SDA, SCL) + GND — mais l’écran serait trop lent.
c) En I2C, les sorties sont à **drain ouvert** : un composant peut seulement **tirer la ligne à 0** ; la **pull-up** ramène la ligne à 1 (et permet l’arbitrage/ACK). En SPI, les sorties sont **push-pull** (pilotent 0 et 1).`,4],
[3,'Badges RFID et base de données','',R`Un contrôle d’accès lit des badges **MIFARE 13,56 MHz** dont l’**UID fait 7 octets**, ex : [[04 A1 B2 C3 D4 E5 F6]]. Le système ouvre la porte si l’UID est dans la base.
**Q.** a) Quel type SQL pour stocker l’UID et pourquoi ? b) Écrire la requête de vérification. c) Pourquoi un système basé **uniquement** sur l’UID est-il vulnérable ? Contre-mesure ? d) Deux badges sont présentés en même temps : quel mécanisme permet de les lire ?`,R`7 octets = 14 caractères hexa.`,R`L’UID se lit sans secret : il se copie.`,R`a) [[VARCHAR(14)]] : \(7 \,\text{octets} \times 2\) caractères hexa = 14 ; un texte car c’est un identifiant (zéros en tête possibles).
b) [[SELECT COUNT(*) FROM Badge WHERE uid = '04A1B2C3D4E5F6' AND actif = 1;]]
c) L’UID est lu **en clair sans authentification** : il peut être **copié (clonage)** sur un badge vierge ou émulé par un smartphone. Contre-mesure : badges avec **authentification cryptographique** (ex : MIFARE DESFire, clé secrète, chiffrement AES) + double facteur (code).
d) L’**anticollision** du protocole ISO 14443 : le lecteur sélectionne les tags un par un {{cours:Cours sur le NFC-RFID}}.`,4],
[3,'4-20 mA → tension → CAN','',R`Le capteur −15 / 150 °C (4-20 mA) est relié à une résistance de **250 Ω** ; la tension est lue par un **CAN 10 bits** (0-5 V) d’Arduino.
a) Plage de tension aux bornes de la résistance ? b) Valeur numérique N pour **12 mA** \((N = U \times 1023 / 5)\) ? c) Résolution en °C par pas du CAN sur la plage utile ? d) Quel seuil logiciel détecte une coupure de boucle ?`,R`\(U = R \times I\).`,R`4 mA → 1 V ; 20 mA → 5 V.`,R`a) \(U = 250 \times 0{,}004\) = **1 V** à \(250 \times 0{,}020\) = **5 V**.
b) 12 mA → U = **3 V** → \(N = 3 \times 1023 / 5 = 613{,}8\) ≈ **614**.
c) Plage utile : N de ≈ 205 (1 V) à 1023 (5 V) → ≈ **818 pas** pour 165 °C → **≈ 0,2 °C par pas**.
d) Si N < ≈ **190** (< 0,93 V, soit < 3,7 mA) → **défaut capteur / boucle coupée** (marge sous 4 mA).`,5],
[3,'RS232 ou RS485 ?','',R`Une station de pompage doit relier **un automate** à **cinq débitmètres** situés de **80 à 350 m** du local technique, près de moteurs puissants.
**Q.** a) Le RS232 convient-il ? Donner 3 raisons. b) Proposer l’architecture (bus, topologie, terminaisons, protocole, adressage). c) Faut-il un convertisseur côté automate s’il n’a qu’un port RS232 ?`,R`Distance, multipoint, bruit.`,R`RS232 : ≈ 15 m, 2 équipements, non différentiel.`,R`a) **Non** : RS232 = **point à point** (2 équipements), **≈ 15 m** max, signaux **non différentiels** sensibles aux parasites des moteurs.
b) **RS485 2 fils**, topologie **bus** (chaînage d’un débitmètre à l’autre, pas d’étoile), **120 Ω aux deux extrémités**, câble **paire torsadée blindée**, protocole **Modbus RTU** maître = automate, esclaves = débitmètres **adresses 1 à 5**.
c) **Oui** : un **convertisseur RS232/RS485** (gestion du sens half-duplex).`,4],
[3,'Décoder un oscillogramme série','',R`À l’oscilloscope, sur une ligne TX au repos à 1, on relève (durée d’un bit = **104 µs**) la séquence de niveaux suivante, bit par bit :
[[0 1 1 0 0 1 1 0 0 1]]
**Q.** a) Vitesse de transmission ? b) Identifier start, données, stop (8N1). c) Quel octet (hexa) et quel caractère ASCII ?`,R`1 / 104 µs.`,R`Les données sont LSB d’abord.`,R`a) 1 / 104 µs ≈ **9600 bauds**.
b) **0** = start ; données (b0 → b7) = **1 1 0 0 1 1 0 0** ; **1** = stop.
c) Remis dans l’ordre b7 → b0 : **0011 0011** = **0x33** = 51 → caractère **'3'** (ASCII 0x30 + 3) {{cours:2 - La table ASCII}}.`,4],
[3,'Adressage des registres Modbus','@modbus',R`Le superviseur doit : (1) lire la vitesse et le courant mesurés ; (2) mettre le moteur en marche ; (3) lire la consigne et la rampe.
Pour chacun, donner la **fonction**, l’**adresse de départ (offset hexa)** et la **quantité**, puis écrire la trame (2) complète sans CRC (FC05 : valeur ON = [[FF 00]]).`,R`30001 → offset 0 ; 00001 → offset 0 ; 40001 → offset 0.`,R`Le chiffre de tête (0, 1, 3, 4) indique le type, il n’est pas transmis.`,R`| Besoin | Fonction | Départ | Quantité |
|---|---|---|---|
| (1) vitesse + courant | **04** (input registers) | 0x0000 (30001) | 2 |
| (2) marche | **05** (écrire un coil) | 0x0000 (00001) | 1 (valeur FF 00) |
| (3) consigne + rampe | **03** (holding) | 0x0000 (40001) | 2 |
Trame (2) : [[07 05 00 00 FF 00]] + CRC.
> Piège : le préfixe 3/4/0 **n’est jamais placé sur le bus** {{cours:Le protocole Modbus}}.`,4]
]});
