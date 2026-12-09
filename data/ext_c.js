/* ===================== EXERCICES SUPPLÉMENTAIRES (lot C) : bus, physique, systèmes ===================== */
REV.more('bus',[
[2,'Lire une trame Modbus FC01','',R`Requête : [[11 01 00 13 00 0A]] + CRC ; réponse : [[11 01 02 CD 01]] + CRC.
**Q.** a) Décoder la requête. b) Quels coils sont à 1 ?`,R`FC01 = lire des coils ; la réponse donne des bits, le 1er octet contient les 8 premiers coils (bit 0 = premier).`,R`0xCD = 1100 1101.`,R`a) Esclave **0x11 = 17**, fonction **01** (lire des coils), départ **0x0013 = 19** (coil 00020), quantité **0x000A = 10** coils.
b) 2 octets de données : **0xCD** = 1100 1101 → coils 20 à 27 (bit 0 = coil 20) : à 1 les bits 0, 2, 3, 6, 7 → coils **20, 22, 23, 26, 27** ; **0x01** → bit 0 = coil **28** à 1 (coil 29 à 0).`,3],
[2,'Nombre maximal d’esclaves','',R`Un bus Modbus RTU doit relier **80 capteurs** répartis dans une usine.
**Q.** a) Est-ce possible avec Modbus ? b) Quelle contrainte RS485 impose un matériel supplémentaire ? Lequel et combien ?`,R`247 adresses mais 32 nœuds par segment.`,R`Le maître compte aussi.`,R`a) **Oui** : Modbus adresse jusqu’à **247** esclaves.
b) Un segment RS485 standard accepte **32 nœuds** (charges unitaires). 80 + 1 maître = 81 nœuds → **3 segments** (32 + 32 + 17) reliés par **2 répéteurs** RS485 (ou transceivers à 1/8 de charge qui autorisent 256 nœuds).`,2],
[2,'Câbler un bus I2C','',R`Une carte Arduino Uno doit lire un capteur de température (0x48), un écran OLED (0x3C) et une horloge RTC (0x68) en I2C.
**Q.** a) Indiquer le câblage (broches Uno). b) Combien de résistances de pull-up ? Où ? c) Que se passe-t-il si deux composants ont la même adresse ?`,R`SDA = A4, SCL = A5, bus partagé.`,R`Deux pull-up au total, une par ligne.`,R`a) Les 3 modules sur le **même bus** : **SDA → A4**, **SCL → A5**, + **5 V** et **GND** communs.
b) **Deux** résistances (≈ 4,7 kΩ) : une sur **SDA**, une sur **SCL**, vers le +5 V (souvent déjà présentes sur les modules : attention à ne pas en mettre trop en parallèle).
c) **Conflit d’adresse** : les deux répondent en même temps → données corrompues. Il faut changer l’adresse (cavalier/broche d’adresse) ou utiliser un **multiplexeur I2C**.`,3],
[2,'Débit utile en 8E1','',R`Une liaison série transmet **19 200 bauds**, format **8E1**.
**Q.** a) Bits par caractère ? b) Caractères par seconde ? c) Débit utile en bit/s et en ko/s ? d) Efficacité ?`,R`Start + 8 + parité + stop.`,R`8 utiles sur 11.`,R`a) **11 bits**. b) 19 200 / 11 ≈ **1745 caractères/s**. c) \(1745 \times 8\) ≈ **13 964 bit/s** ≈ **1,75 ko/s**. d) 8 / 11 ≈ **72,7 %**.`,2],
[2,'SPI : chronogramme et modes','',R`{{hors}} Un convertisseur SPI fonctionne en **mode 0** : horloge au repos à 0 (CPOL = 0), données lues sur le **front montant** (CPHA = 0). Le maître envoie l’octet **0xA6**, MSB en premier.
**Q.** a) Donner la suite de bits sur MOSI. b) Combien de fronts d’horloge pour 1 octet ? c) À quoi sert CS pendant l’échange ?`,R`0xA6 = 1010 0110.`,R`8 bits → 8 coups d’horloge.`,R`a) MSB d’abord : **1 0 1 0 0 1 1 0**.
b) **8 coups d’horloge** (8 fronts montants de lecture).
c) **CS** (actif à 0) **sélectionne** l’esclave pendant tout l’échange : il passe à 0 avant le 1er bit et revient à 1 après le dernier ; les autres esclaves (CS à 1) ignorent l’horloge.`,2],
[3,'Concevoir une trame série propriétaire','',R`On conçoit un protocole simple entre une carte capteur et une passerelle : [[STX (0x02) | ID (1 o) | TEMP (2 o, signé, 0,1 °C) | HUM (1 o, %) | CHK (XOR de ID à HUM) | ETX (0x03)]].
**Q.** a) Construire la trame pour ID = 5, −4,5 °C, 63 % (en hexa). b) Longueur et durée à 9600 8N1. c) Pourquoi un octet de données égal à 0x03 pose-t-il problème ?`,R`−45 sur 16 bits signés = 0xFFD3.`,R`[[CHK = 05 ^ FF ^ D3 ^ 3F]].`,R`a) −4,5 °C → **−45** → 0xFFD3 ; 63 % → **0x3F**.
[[0x05 ^ 0xFF = 0xFA]] ; [[^ 0xD3 = 0x29]] ; [[^ 0x3F = 0x16]] → CHK = **0x16**.
Trame : [[02 05 FF D3 3F 16 03]]
b) **7 octets** : \(7 \times 10 = 70\,\text{bits}\) → \(70 / 9600 \approx 7{,}3\,\text{ms}\).
c) Le récepteur pourrait le prendre pour la **fin de trame** (ETX) : il faut se fier à la **longueur fixe**, ou utiliser un mécanisme d’**échappement** (byte stuffing).`,5],
[3,'Diagnostic RS485 à l’oscilloscope','',R`Sur un bus RS485 de 800 m à 19 200 bit/s, les trames du dernier esclave sont souvent erronées. L’oscilloscope montre des **rebonds (oscillations) sur chaque front**. Le premier nœud a une résistance de 120 Ω, le dernier n’en a pas ; le câble est une paire non torsadée.
**Q.** Diagnostiquer (2 causes) et corriger. Pourquoi le problème touche-t-il surtout l’esclave du bout ?`,R`Réflexions en bout de ligne ; immunité au bruit.`,R`Terminaison manquante ; câble inadapté.`,R`Causes : 1) **terminaison manquante** au dernier nœud → le signal se **réfléchit** au bout de la ligne (rebonds) ; 2) **paire non torsadée** (et sans blindage) → mauvaise réjection du bruit de mode commun.
Corrections : **120 Ω aux deux extrémités**, **paire torsadée blindée** (blindage relié à la terre en un point), éventuellement résistances de **polarisation** du bus.
L’esclave du bout est au plus **loin** et au point où la **réflexion** est la plus forte.`,4],
[3,'Modbus : écriture de plusieurs coils (FC15)','',R`On veut, sur l’esclave **4**, mettre les coils **1 à 10** (00001 à 00010) dans l’état : 1,0,1,1,0,0,1,0,1,1 (coil 1 en premier).
**Q.** Construire la requête FC15 (0x0F) sans CRC : adresse, fonction, départ, quantité, nombre d’octets, données.`,R`Les bits sont rangés du coil de plus petite adresse (bit 0) vers le plus grand.`,R`8 premiers coils → octet 1 ; coils 9-10 → octet 2.`,R`- Départ : coil 1 → offset **00 00** ; quantité **00 0A** (10) ; **2** octets de données.
- Octet 1 (coils 1 à 8, coil 1 = bit 0) : bits b7…b0 = coil8…coil1 = 0,1,0,0,1,1,0,1 → **0100 1101 = 0x4D**.
- Octet 2 (coils 9-10) : bit0 = 1, bit1 = 1 → **0x03**.
Trame : [[04 0F 00 00 00 0A 02 4D 03]] + CRC.`,5],
[3,'NFC : quelle technologie de badge ?','',R`Un campus hésite entre : (A) badges **125 kHz** lisant seulement un identifiant ; (B) badges **13,56 MHz MIFARE DESFire EV2** (AES, authentification mutuelle) ; (C) **smartphone NFC** avec application.
**Q.** Comparer la sécurité, le coût et le confort, puis recommander. Quelle donnée personnelle est traitée (RGPD) ?`,R`Un identifiant seul se clone.`,R`DESFire = clé secrète, chiffrement AES.`,R`- (A) 125 kHz : **pas cher** mais **clonable** en quelques secondes (identifiant lu en clair) → **déconseillé**.
- (B) DESFire EV2 : **authentification mutuelle AES**, données chiffrées, anti-clonage ; coût moyen ; confort bon.
- (C) Smartphone : pratique, mais dépend de la **batterie**, des modèles de téléphone et de l’application.
Recommandation : **B** (éventuellement + C en complément). Données personnelles : **identifiant du badge lié à la personne** et **historique des passages** → durée de conservation limitée, information des usagers.`,4],
[3,'Conversion en cascade','',R`Un automate lit un registre de **16 bits signé** : **0xFC18**.
**Q.** a) Valeur décimale (complément à 2) ? b) Si le registre est en dixièmes de bar, pression ? c) Écrire 0xFC18 en binaire et expliquer le complément à 2. d) Quel registre pour **+100,0** (dixièmes) ?`,R`0xFC18 = 64 536 − 65 536.`,R`Complément à 2 : inverser les bits et ajouter 1.`,R`a) 0xFC18 = 64 536 → 64 536 − 65 536 = **−1000**.
b) **−100,0 bar** (valeur négative : à vérifier, sans doute une erreur de capteur ou un offset).
c) **1111 1100 0001 1000** : bit de poids fort à 1 → négatif. Valeur absolue : inverser (0000 0011 1110 0111) + 1 = 0000 0011 1110 1000 = **1000**.
d) +1000 → **0x03E8**.`,4]
]);

REV.more('phys',[
[2,'Lire un oscillogramme','',R`Sur l’écran : calibre vertical **2 V/div**, base de temps **0,5 ms/div**. Un signal sinusoïdal occupe **6 divisions crête à crête** et une période fait **4 divisions**.
**Q.** Calculer Vpp, l’amplitude, la valeur efficace, la période et la fréquence.`,R`Divisions × calibre.`,R`\(U_{\text{eff}} = A/\sqrt{2}\).`,R`Vpp = \(6 \times 2\) = **12 V** ; A = **6 V** ; \(U_{\text{eff}} = 6/\sqrt{2}\) ≈ **4,24 V** ; \(T = 4 \times 0{,}5\) = **2 ms** ; \(f = 1/0{,}002\) = **500 Hz**.`,2],
[2,'Puissance d’un amplificateur en dB','',R`Un amplificateur reçoit **2 mW** et délivre **2 W**.
**Q.** a) Gain en puissance (rapport et dB) ? b) Puissances d’entrée et de sortie en dBm ? Vérifier la cohérence.`,R`\(G = 10\log(P_s/P_e)\).`,R`2 mW ≈ 3 dBm.`,R`a) Rapport 2 / 0,002 = **1000** → \(G = 10\log(1000)\) = **30 dB**.
b) \(P_e = 10\log(2)\) ≈ **3 dBm** ; \(P_s = 10\log(2000)\) ≈ **33 dBm**. Cohérent : 3 + 30 = 33 dBm.`,2],
[2,'Résolution d’un CAN 12 bits','',R`Un microcontrôleur a un CAN **12 bits**, Vref = **3,3 V**. Il mesure un capteur de pression **0-3,3 V pour 0-10 bar**.
**Q.** a) Quantum en mV ? b) Résolution en bar ? c) Valeur N pour 6,5 bar ?`,R`\(q = 3{,}3 / 4096\).`,R`6,5 bar → 2,145 V.`,R`a) \(q = 3{,}3 / 4096\) ≈ **0,806 mV**.
b) 10 bar / 4096 ≈ **0,0024 bar** (2,4 mbar) par pas.
c) 6,5 bar → \(6{,}5/10 \times 3{,}3 = 2{,}145 \,\text{V}\) → \(N = 2{,}145 / 0{,}000806\) ≈ **2662** \((= 0{,}65 \times 4096)\).`,2],
[2,'Pertes d’une liaison fibre multimode','',R`Liaison fibre **multimode** à 850 nm sur **500 m** : atténuation **3 dB/km**, **2 connecteurs** à 0,5 dB. Émetteur **−5 dBm**.
**Q.** Puissance reçue ? Pourquoi ne pas utiliser cette fibre sur 20 km ?`,R`Pertes = \(\alpha \times L\) + connecteurs.`,R`\(0{,}5 \,\text{km} \times 3\).`,R`Pertes = \(3 \times 0{,}5 + 2 \times 0{,}5 = 1{,}5 + 1\) = **2,5 dB** → Prx = −5 − 2,5 = **−7,5 dBm**.
Sur 20 km : 60 dB d’atténuation, et surtout la **dispersion modale** limite fortement la bande passante → utiliser de la **monomode** (1310/1550 nm, ≈ 0,2-0,35 dB/km) {{cours:Fibre optique}}.`,2],
[2,'Débitmètre à effet Hall','',R`Un débitmètre donne **\(f = 7{,}5 \times Q\)** (f en Hz, Q en L/min).
**Q.** a) Débit pour f = 45 Hz ? b) Fréquence pour 12 L/min ? c) Nombre d’impulsions par litre ?`,R`\(Q = f / 7{,}5\).`,R`\(1 \,\text{L/min} = 7{,}5 \,\text{Hz}\) pendant 60 s.`,R`a) \(Q = 45 / 7{,}5\) = **6 L/min**.
b) \(f = 7{,}5 \times 12\) = **90 Hz**.
c) À 1 L/min : 7,5 impulsions/\(s \times 60 \,\text{s}\) = **450 impulsions par litre**.`,2],
[3,'Filtre RC passe-haut','',R`Un filtre RC a la sortie prise **aux bornes de R** : R = 10 kΩ, C = 1 µF. Il sert à supprimer la composante continue d’un signal audio.
**Q.** a) Type de filtre et fréquence de coupure ? b) Gain (dB) à 50 Hz et à 1 kHz ? (\(|T| = \dfrac{f/f_c}{\sqrt{1 + (f/f_c)^{2}}}\)) c) Que devient une composante continue de 2,5 V ?`,R`\(f_c = \dfrac{1}{2\pi RC}\).`,R`fc ≈ 15,9 Hz.`,R`a) **Passe-haut** ; \(f_c = 1/(2\pi \times 10^{4} \times 10^{-6})\) ≈ **15,9 Hz**.
b) 50 Hz : \(f/f_c \approx 3{,}14\) → |T| ≈ \(3{,}14/3{,}30 \approx 0{,}953\) → **≈ −0,4 dB**. 1 kHz : \(f/f_c \approx 62{,}8\) → |T| ≈ 1 → **≈ 0 dB**.
c) Une tension continue (f = 0) est **bloquée** par le condensateur : |T| = 0 → elle **disparaît** en sortie.`,4],
[3,'Shannon et LoRa','',R`Un signal LoRa occupe **125 kHz** de bande et peut être reçu avec un S/N de **−15 dB** (sous le bruit !).
**Q.** a) Calculer la capacité de Shannon. b) LoRa en SF12 transmet environ **250 bit/s** : est-ce cohérent ? c) Pourquoi peut-on recevoir un signal plus faible que le bruit ?`,R`\(S/N = 10^{-1{,}5}\).`,R`\(\log_2(1{,}0316)\).`,R`a) \(S/N = 10^{-1{,}5} \approx 0{,}0316\) → \(C = 125\,000 \times \log_2(1{,}0316) \approx 125\,000 \times 0{,}0449\) ≈ **5,6 kbit/s**.
b) **Oui** : 250 bit/s < 5,6 kbit/s (on reste sous la limite théorique, avec une grande marge pour la robustesse).
c) LoRa **étale** chaque bit sur un long « chirp » (étalement de spectre) : le récepteur **corrèle** le signal sur une longue durée, ce qui le fait ressortir du bruit — au prix d’un **débit très faible**.`,4],
[3,'Bilan énergétique d’un capteur sur pile','',R`Un capteur LoRa consomme **40 mA** pendant **1,5 s** à chaque émission, toutes les **10 min**, et **5 µA** en veille. Pile de **2400 mAh**.
**Q.** a) Charge consommée par heure (émissions + veille) en mAh. b) Autonomie théorique en jours. c) Effet de passer à une émission toutes les 5 min ?`,R`\(Q = I \times t\) (t en heures).`,R`6 émissions par heure.`,R`a) Émissions : \(6 \times 40 \,\text{mA} \times 1{,}5 \,\text{s} = 360 \,\text{mA}\cdot s = 360/3600\) = **0,1 mAh** ; veille : \(0{,}005 \,\text{mA} \times 1 \,\text{h}\) = **0,005 mAh** → **0,105 mAh/h**.
b) \(2400 / 0{,}105 \approx 22\,857 \,\text{h}\) ≈ **952 jours** (≈ 2,6 ans, en théorie ; en réalité moins : autodécharge, froid).
c) 12 émissions/h : \(0{,}2 + 0{,}005 = 0{,}205 \,\text{mAh}/h\) → ≈ **488 jours** : l’autonomie est presque **divisée par 2**.`,4],
[3,'Mesure de puissance PWM sur une LED','',R`Une LED (Vf = 2 V) en série avec R = 150 Ω est alimentée en PWM **5 V**, rapport cyclique **60 %**.
**Q.** a) Courant pendant l’état haut ? b) Courant moyen ? c) Puissance moyenne dans la LED et dans R ? d) Pourquoi la luminosité semble-t-elle continue ?`,R`\(I = (5 - 2) / 150\) pendant l’état haut.`,R`Moyenne = \(\alpha \times I\).`,R`a) \(I = (5 - 2) / 150\) = **20 mA**.
b) \(I_{\text{moy}} = 0{,}6 \times 20\) = **12 mA**.
c) LED : \(2 \,\text{V} \times 20 \,\text{mA} \times 0{,}6\) = **24 mW** ; R : \(R\cdot I^{2} \times \alpha = 150 \times 0{,}02^{2} \times 0{,}6\) = **36 mW**.
d) La fréquence PWM (≈ 490 Hz) est **trop rapide pour l’œil** (persistance rétinienne) : on perçoit la **moyenne** {{cours:Fiche savoir n°3}}.`,4],
[3,'Incertitude d’un débit calculé','',R`On mesure un volume V = **20,0 L** (incertitude **±0,2 L**) en un temps t = **80,0 s** (incertitude **±0,5 s**).
**Q.** a) Débit en L/min. b) Incertitude relative du débit (somme quadratique des incertitudes relatives). c) Écrire le résultat.`,R`\(Q = V / t \times 60\).`,R`\(\sqrt{(0{,}2/20)^{2} + (0{,}5/80)^{2}}\).`,R`a) \(Q = 20{,}0 / 80{,}0 \times 60\) = **15,0 L/min**.
b) \(u(V)/V = 0{,}2/20 = 1{,}0 \,\%\) ; \(u(t)/t = 0{,}5/80 \approx 0{,}625 \,\%\) → \(u(Q)/Q = \sqrt{1{,}0^{2} + 0{,}625^{2}}\) ≈ **1,18 %**.
c) \(u(Q) \approx 0{,}0118 \times 15 \approx 0{,}18\) → **Q = 15,0 ± 0,2 L/min** {{cours:Mesures et incertitudes}}.`,3]
]);

REV.more('sys',[
[2,'Lire les droits d’un fichier','',R`~~~text
-rwxr-x--- 1 www-data devs 4096 Dec  9 10:12 deploy.sh
drwxrws--- 2 root     devs 4096 Dec  9 10:10 projet
~~~
**Q.** a) Qui peut exécuter [[deploy.sh]] ? b) Que signifie le **s** dans [[rws]] du dossier projet ? c) Écrire le chmod octal du fichier.`,R`Propriétaire, groupe, autres.`,R`s à la place du x du groupe = setgid.`,R`a) Le propriétaire **www-data** (rwx) et les membres du groupe **devs** (r-x) ; les autres **non**.
b) **setgid** sur un dossier : les fichiers créés dedans **héritent du groupe devs**.
c) rwx r-x --- = **750** ([[chmod 750 deploy.sh]]).`,2],
[2,'Services systemd','',R`**Q.** Écrire les commandes pour : a) voir si MariaDB tourne ; b) le démarrer ; c) le lancer automatiquement au démarrage ; d) lire ses 50 dernières lignes de journal ; e) savoir quel processus écoute sur le port 3306.`,R`systemctl, journalctl, ss.`,R`enable pour le démarrage automatique.`,R`a) [[systemctl status mariadb]] · b) [[sudo systemctl start mariadb]] · c) [[sudo systemctl enable mariadb]] · d) [[journalctl -u mariadb -n 50]] · e) [[sudo ss -tlnp | grep 3306]].`,2],
[2,'Hiérarchie Active Directory','',R`L’entreprise **delta.local** rachète une filiale qui a son domaine **beta.local**. On veut un annuaire commun mais chaque entité garde ses administrateurs.
**Q.** Domaine enfant, nouvel arbre ou nouvelle forêt ? Justifier avec les notions du cours.`,R`Un nom de domaine différent = un arbre différent.`,R`Même forêt = schéma et catalogue global partagés.`,R`beta.local n’est **pas un sous-domaine** de delta.local : ce sera un **nouvel arbre** dans la **même forêt** (si l’on veut un annuaire commun : schéma et **catalogue global** partagés, relations d’approbation automatiques). Chaque **domaine** garde ses propres utilisateurs et administrateurs. Une **forêt séparée** + approbation serait choisie si l’on voulait une **isolation** totale {{cours:CIEL1-U6-02-active-directory}}.`,2],
[2,'Branches Git','',R`~~~bash
git switch -c correctif-seuil
# modification de config.py
git add config.py
git commit -m "Corrige le seuil d'alerte (28 °C)"
git switch main
git merge correctif-seuil
git push
~~~
**Q.** Expliquer chaque commande. Pourquoi travailler sur une branche ?`,R`Créer, enregistrer, revenir, fusionner, envoyer.`,R`switch -c = créer et basculer.`,R`1. Crée la branche **correctif-seuil** et bascule dessus. 2. Prépare le fichier (index). 3. Enregistre un **commit** avec un message. 4. Revient sur **main**. 5. **Fusionne** le correctif dans main. 6. **Envoie** main sur le dépôt distant.
Branche : on travaille **sans casser main**, on peut faire relire (merge request) et tester (CI) avant de fusionner.`,2],
[2,'Hyperviseur : dimensionner un hôte','',R`Un hôte Proxmox a **64 Go de RAM** et **16 cœurs**. VM prévues : AD (4 Go, 2 vCPU), fichiers (8 Go, 2 vCPU), ERP (16 Go, 4 vCPU), supervision (4 Go, 2 vCPU), GLPI (4 Go, 2 vCPU). On garde **8 Go** pour l’hyperviseur.
**Q.** a) RAM et vCPU totaux ? b) Reste-t-il de quoi ajouter une VM de 16 Go ? c) Pourquoi peut-on attribuer plus de vCPU que de cœurs, mais il faut être prudent avec la RAM ?`,R`Additionne.`,R`64 − 8 = 56 Go disponibles.`,R`a) RAM : 4 + 8 + 16 + 4 + 4 = **36 Go** ; vCPU : 2 + 2 + 4 + 2 + 2 = **12**.
b) 56 − 36 = **20 Go** libres → **oui** pour 16 Go (reste 4 Go de marge).
c) Les vCPU sont **partagés dans le temps** (les VM n’utilisent pas toutes leur CPU en même temps) ; la **RAM**, elle, est réellement occupée : la surallouer provoque du **swap** et un effondrement des performances.`,3],
[3,'Script de supervision ping + journal','',R`Écrire un script Bash qui lit une liste d’IP dans [[equipements.txt]] (une par ligne), ping chacune une fois, écrit dans [[supervision.log]] la date, l’IP et UP/DOWN, et **envoie un message** ([[logger]]) si au moins un équipement est DOWN.`,R`while read ip ; do … done < fichier ; compteur de pannes.`,R`logger -p user.warning "message".`,R`~~~bash
#!/bin/bash
LOG="supervision.log"
pannes=0
while read -r ip; do
    [ -z "$ip" ] && continue                 # ignorer les lignes vides
    if ping -c 1 -W 1 "$ip" > /dev/null 2>&1; then
        etat="UP"
    else
        etat="DOWN"
        pannes=$((pannes + 1))
    fi
    echo "$(date '+%F %T') $ip $etat" >> "$LOG"
done < equipements.txt
if [ "$pannes" -gt 0 ]; then
    logger -p user.warning "Supervision : $pannes équipement(s) DOWN"
fi
~~~`,5],
[3,'GPO qui ne s’applique pas','',R`Une GPO « Lecteur P: Compta » est **liée à l’OU Compta**, filtrée sur le groupe **GG_Comptables**. Léa (membre du groupe, compte dans l’OU **Utilisateurs** par défaut) n’a pas le lecteur P:.
**Q.** Donner deux causes possibles, puis la démarche de diagnostic (commandes).`,R`Où est le compte ? Le filtrage ? La mise à jour de stratégie ?`,R`gpupdate /force ; gpresult /r.`,R`Causes : 1) le **compte de Léa n’est pas dans l’OU Compta** (il est resté dans « Utilisateurs », un conteneur où l’on ne lie pas de GPO) → la GPO ne la vise pas ; 2) la stratégie n’est **pas encore appliquée** (Léa doit se **reconnecter**, appartenance au groupe prise en compte à l’ouverture de session).
Démarche : sur le poste, [[gpupdate /force]] puis [[gpresult /r]] (liste des GPO appliquées ou **filtrées**) ; côté AD, vérifier l’**OU** du compte et le **filtrage de sécurité** ; déplacer le compte dans l’OU Compta.`,4],
[3,'Plan de sauvegarde et calcul de volume','',R`Serveur de **500 Go**, ~**4 %** modifiés par jour. Stratégie : complète le **dimanche**, **différentielle** chaque autre jour ; rétention **4 semaines**.
**Q.** a) Taille de la différentielle du samedi (on suppose que les modifications ne se recoupent pas) ? b) Volume total d’une semaine, puis des 4 semaines ? c) Comparer avec des incrémentales.`,R`Une différentielle grossit chaque jour.`,R`Différentielle du jour \(n = n \times 4 \,\%\).`,R`a) \(4 \,\% \times 500 = 20 \,\text{Go}\) par jour ; samedi = 6ᵉ jour → **120 Go**.
b) Semaine : 500 + (20 + 40 + 60 + 80 + 100 + 120) = 500 + 420 = **920 Go** ; 4 semaines : **3 680 Go**.
c) Incrémentales : \(500 + 6 \times 20\) = **620 Go**/semaine (2 480 Go pour 4 semaines) → **moins de place**, mais la restauration exige la complète **et toutes** les incrémentales (plus long, plus fragile).`,4],
[3,'EBIOS : de la source de risque à la mesure','',R`Clinique (dossiers patients). Couple SR/OV : **cybercriminel / extorsion par rançongiciel**.
**Q.** a) Décrire un **scénario stratégique** (chemin d’attaque via l’écosystème) et un **scénario opérationnel** (étapes techniques). b) Proposer une mesure par étape du scénario opérationnel.`,R`Atelier 3 = chemin par les partenaires ; atelier 4 = étapes techniques.`,R`Connaître → Rentrer → Trouver → Exploiter.`,R`a) **Stratégique** : le cybercriminel compromet le **prestataire de maintenance** qui a un accès VPN, puis atteint les **serveurs** et chiffre les dossiers pour exiger une rançon.
**Opérationnel** : 1) **hameçonnage** d’un technicien du prestataire → vol d’identifiants VPN ; 2) connexion VPN ; 3) **déplacement latéral** vers le contrôleur de domaine ; 4) **chiffrement** des serveurs et des sauvegardes connectées.
b) 1) **MFA** sur le VPN + sensibilisation ; 2) VPN **par certificat**, accès limité au strict nécessaire (ACL) et journalisé ; 3) **segmentation**, comptes admin dédiés, EDR ; 4) **sauvegarde hors ligne** (3-2-1-1-0) et **tests de restauration** {{cours:CIEL2-U4.1-EBIOS-PIA}}.`,5],
[3,'Pipeline CI d’une API','',R`{{hors}} Fichier [[.gitlab-ci.yml]] :
~~~text
stages: [test, build, deploy]
tests:
  stage: test
  script:
    - pip install -r requirements.txt
    - pytest --maxfail=1
image:
  stage: build
  script:
    - docker build -t registre.local/api:$CI_COMMIT_SHORT_SHA .
    - docker push registre.local/api:$CI_COMMIT_SHORT_SHA
prod:
  stage: deploy
  script:
    - ssh deploy@srv-api "docker pull registre.local/api:$CI_COMMIT_SHORT_SHA && docker compose up -d"
  when: manual
  only: [main]
~~~
**Q.** a) Décrire ce qui se passe à chaque push. b) Que se passe-t-il si un test échoue ? c) Pourquoi le déploiement est-il [[manual]] et limité à [[main]] ? d) Une faiblesse de sécurité à surveiller ?`,R`3 étapes enchaînées ; une étape qui échoue arrête la suite.`,R`La clé SSH de déploiement est un secret.`,R`a) **test** : installe les dépendances et lance **pytest** ; **build** : construit l’**image Docker** étiquetée par le commit et l’envoie au **registre** ; **deploy** : sur le serveur, récupère l’image et relance le service.
b) Le pipeline **s’arrête** : pas d’image, pas de déploiement → un code cassé n’atteint pas la production.
c) **Déploiement continu contrôlé** : un humain valide la mise en production, et seulement depuis la branche **principale** relue.
d) Le **secret SSH** de déploiement (et l’accès au registre) doit être stocké dans les **variables protégées** de GitLab, limité au compte [[deploy]] (droits minimaux) — sinon un pipeline modifié par un attaquant pourrait l’exfiltrer {{cours:U5 - Environnements de développement}}.`,5]
]);
