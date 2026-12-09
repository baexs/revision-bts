/* ===================== ADRESSAGE IP & ROUTAGE ===================== */
REV.add('ip',{
name:'Adressage IPv4, masques & routage',abbr:'IP',color:'#60a5fa',cov:'cours',
desc:'Binaire, masques CIDR ↔ décimal, adresse réseau, broadcast, plage, nombre d’hôtes, sous-réseaux (FLSM/VLSM), tables de routage, route par défaut. Tes cours : « Adresses IPv4 & masques », « Le Subnetting », « Le routage », fiche n°11.',
fiche:[
{h:'Le binaire au service des masques',cov:'cours',
simple:R`Une adresse IPv4, c’est **4 octets** (4 nombres de 0 à 255) {{cours:4.2 Adresses IPv4}}. Chaque octet, c’est **8 interrupteurs** (bits) qui valent, de gauche à droite : **128 64 32 16 8 4 2 1**. Pour écrire un nombre en binaire, on **allume** les interrupteurs dont la somme donne le nombre — comme payer **avec les pièces les plus grosses d’abord**.
Exemple : **192** = 128 + 64 → [[11000000]] ; **168** = 128 + 32 + 8 → [[10101000]].
Le **masque**, c’est une **règle** posée sur l’adresse : les bits à **1** disent « cette partie = le nom de la rue (le **réseau**) », les bits à **0** disent « cette partie = le numéro de la maison (l’**hôte**) ». Les 1 sont **toujours collés à gauche**.
La notation **CIDR** [[/25]] = **nombre de bits à 1** dans le masque.`,
exam:R`- « **Donner le masque en notation décimale** » → convertir [[/n]] en 4 octets.
- « **Convertir en binaire** l’adresse … » (souvent pour configurer des **switchs DIP** ou justifier un calcul).
- « **Justifier** que deux machines sont dans le même réseau » → faire le **ET logique** adresse ET masque pour les deux et comparer.`,
memo:R`| Bits à 1 dans l’octet | Valeur de l’octet |
|---|---|
| 0 | 0 |
| 1 | 128 |
| 2 | 192 |
| 3 | 224 |
| 4 | 240 |
| 5 | 248 |
| 6 | 252 |
| 7 | 254 |
| 8 | 255 |
| CIDR | Masque décimal | Hôtes |
|---|---|---|
| /8 | 255.0.0.0 | 16 777 214 |
| /16 | 255.255.0.0 | 65 534 |
| /20 | 255.255.240.0 | 4 094 |
| /21 | 255.255.248.0 | 2 046 |
| /22 | 255.255.252.0 | 1 022 |
| /23 | 255.255.254.0 | 510 |
| /24 | 255.255.255.0 | 254 |
| /25 | ==255.255.255.128== | 126 |
| /26 | 255.255.255.192 | 62 |
| /27 | 255.255.255.224 | 30 |
| /28 | 255.255.255.240 | 14 |
| /29 | 255.255.255.248 | 6 |
| /30 | 255.255.255.252 | 2 |
++ Astuce : la suite **128, 192, 224, 240, 248, 252, 254, 255** se retrouve en **ajoutant** 128, 64, 32, 16, 8, 4, 2, 1.`,
pieges:R`!! /25 ne donne **pas** 255.255.255.25 ! Le 4ᵉ octet a **1 bit** à 1 → **128**.
!! Coquille dans ton cours : « la notation CIDR = le nombre d’**hôtes** ». Non : c’est le nombre de bits du **réseau** (bits à 1 du masque).
!! Un octet écrit en binaire a **toujours 8 chiffres** : 5 = [[00000101]].`,
exemples:R`Ton cours {{cours:4.2 Adresses IPv4}} : 192.168.1.1/24 →
~~~text
@    11000000.10101000.00000001.00000001
Mask 11111111.11111111.11111111.00000000
ET   11000000.10101000.00000001.00000000  = 192.168.1.0 (réseau)
Hôtes : 2^8 = 256 - 2 = 254
~~~`},
{h:'Réseau, broadcast, plage, nombre d’hôtes',cov:'cours',
simple:R`Imagine une **rue** : l’**adresse réseau** est le **panneau de la rue** (la toute première adresse, tous les bits d’hôte à 0), le **broadcast** est le **haut-parleur** qui parle à toute la rue (la toute dernière adresse, tous les bits d’hôte à 1). Entre les deux, ce sont les **maisons** : la **plage** d’adresses utilisables.
**Méthode rapide du « pas »** (ou nombre magique) :
1. Trouve l’**octet intéressant** (celui où le masque n’est ni 255 ni 0).
2. **Pas = 256 − valeur du masque** dans cet octet (ex : /26 → 256 − 192 = **64**).
3. Les réseaux commencent aux **multiples du pas** : 0, 64, 128, 192.
4. Ton adresse tombe dans un bloc : son début = **réseau**, sa fin (début suivant − 1) = **broadcast**.
5. **Nombre d’hôtes** \(= 2^{\text{bits à 0}} - 2\) (on retire réseau et broadcast).`,
exam:R`« **Déterminer l’adresse du réseau, l’adresse de diffusion, la première et la dernière adresse utilisable et le nombre d’hôtes** » : présente un **tableau**, montre le calcul (binaire ou pas), et **conclus**. « **Vérifier que le plan d’adressage permet de connecter N équipements** » → compare N au nombre d’hôtes (sans oublier la passerelle, les imprimantes, les serveurs…).`,
memo:R`| Élément | Règle | Ex : 192.168.1.130/26 |
|---|---|---|
| Masque | /26 → 255.255.255.192 | pas = 64 |
| Réseau | multiple du pas ≤ 130 | **192.168.1.128** |
| Broadcast | réseau + pas − 1 | **192.168.1.191** |
| 1ʳᵉ adresse | réseau + 1 | 192.168.1.129 |
| Dernière | broadcast − 1 | 192.168.1.190 |
| Hôtes | \(2^{6} - 2\) | **62** |`,
pieges:R`!! Oublier le **− 2** dans le nombre d’hôtes (sauf /31 point-à-point et /32 hôte unique).
!! Donner comme adresse de PC l’adresse **réseau** ou **broadcast**.
!! Sur un masque /17 à /23, l’octet intéressant est le **3ᵉ** : le broadcast se termine alors par **.255** dans le 4ᵉ octet (ex : 172.20.47.255).
!! Coquille dans ton cours : le broadcast de 192.15.47.5/24 est **192.15.47.255** (et non 192.15.45.255).`,
exemples:R`Cours {{cours:4.2 Adresses IPv4}} : 192.16.8.133/29 → réseau **192.16.8.128**, broadcast **192.16.8.135**, plage **.129 à .134**, **6 hôtes** \((2^{3} - 2)\).`},
{h:'Découper en sous-réseaux (FLSM et VLSM)',cov:'cours',
simple:R`Découper un réseau, c’est **diviser un immeuble en appartements** {{cours:6 - Le Subnetting}}. On **emprunte** des bits à la partie hôte pour numéroter les sous-réseaux.
- **FLSM** (même taille partout) : n bits empruntés → **\(2^{n}\) sous-réseaux**.
- **VLSM** (tailles différentes) : on part du **plus gros besoin** et on descend ; chaque sous-réseau commence juste **après le broadcast du précédent**.
Pour un besoin de **H machines**, cherche le plus petit n tel que **\(2^{n} - 2 \geq H\)** → masque **/(32 − n)**.
Intérêts (ton cours) : réduire les domaines de broadcast, sécuriser (isoler serveurs, imprimantes…), économiser des adresses, déléguer la gestion.`,
exam:R`« **Proposer un plan d’adressage** » : tableau **Sous-réseau | Adresse réseau/CIDR | Masque décimal | Plage | Broadcast | Nb d’hôtes**. Justifier chaque masque par le nombre de machines (avec marge éventuelle). Les liaisons entre routeurs sont en **/30** (2 adresses).`,
memo:R`| Besoin (hôtes) | Bits d’hôte | Masque |
|---|---|---|
| 2 | 2 | /30 |
| 3 à 6 | 3 | /29 |
| 7 à 14 | 4 | /28 |
| 15 à 30 | 5 | /27 |
| 31 à 62 | 6 | /26 |
| 63 à 126 | 7 | /25 |
| 127 à 254 | 8 | /24 |
| 255 à 510 | 9 | /23 |
- Nombre de sous-réseaux /m dans un /n : **\(2^{m - n}\)**. Ex : /28 dans un /24 → \(2^{4} = 16\).`,
pieges:R`!! En VLSM, commencer par les **petits** réseaux crée des trous et des chevauchements : **toujours du plus grand au plus petit**.
!! Deux sous-réseaux ne doivent **jamais se chevaucher** (192.168.1.0/25 et 192.168.1.64/26 se chevauchent !).
!! Coquille dans ton cours : les 4 sous-réseaux de 37.1.1.0/24 sont en **/26** (pas /24).`,
exemples:R`Cours {{cours:6 - Le Subnetting}}, schéma 2 (172.16.0.0/16) :
| Besoin | Masque | Réseau | Plage | Broadcast |
|---|---|---|---|---|
| 240 | /24 | 172.16.0.0 | .0.1 → .0.254 | 172.16.0.255 |
| 60 | /26 | 172.16.1.0 | .1.1 → .1.62 | 172.16.1.63 |
| 16 | /27 | 172.16.1.64 | .1.65 → .1.94 | 172.16.1.95 |
| 8 | /28 | 172.16.1.96 | .1.97 → .1.110 | 172.16.1.111 |
Plage → réseau (méthode du cours) : 172.16.48.1 à 172.16.55.254 → 48 = 00110000 et 55 = 00110111 ont **5 bits communs** → 16 + 5 = **/21** = 255.255.248.0 → réseau **172.16.48.0**.`},
{h:'Tables de routage',cov:'cours',
simple:R`Un routeur, c’est **un aiguilleur** à un carrefour {{cours:3 - Le routage}}. Sa **table de routage** est le **panneau indicateur** : « pour aller vers tel réseau, passe par telle porte ».
Chaque ligne contient : **réseau de destination**, **masque**, **passerelle** (le prochain routeur = *next hop*), **interface** de sortie.
- **Réseau directement connecté** (code **C** chez Cisco) : le routeur a **une patte dedans** → **pas de passerelle** (« Connected » / « On-link »). Il livre le paquet **lui-même**.
- **Route statique** (code **S**) : ajoutée à la main ; la passerelle est l’adresse du **routeur voisin**, qui doit être **dans un réseau directement connecté**.
- **Route par défaut** [[0.0.0.0/0]] : « pour **tout le reste**, va par là » (souvent vers Internet). C’est la flèche « Toutes directions » des panneaux.
Quand plusieurs lignes correspondent, le routeur prend **la plus précise** (le **masque le plus long**).`,
exam:R`- « **Compléter la table de routage du routeur R1** » → 1) lister **tous les réseaux** du schéma, 2) marquer ceux où R1 a une interface (**connectés, sans passerelle**), 3) pour les autres, passerelle = **IP du voisin du côté de R1**, 4) simplifier avec une **route par défaut** si possible.
- « **Justifier** l’absence de passerelle » → réseau directement connecté.
- « **Expliquer pourquoi le ping échoue** » → souvent une **route de retour** manquante sur l’autre routeur, ou une mauvaise passerelle sur un PC.
- « **Écrire la commande** » → Cisco : [[ip route RÉSEAU MASQUE PASSERELLE]] ; Linux : [[ip route add 10.0.0.0/24 via 192.168.1.2]].`,
memo:R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| réseau où le routeur a une patte | /x | **— (Connected)** | son IP dans ce réseau |
| réseau lointain | /x | IP du **routeur voisin** | IP locale côté voisin |
| 0.0.0.0 | /0 (0.0.0.0) | routeur vers Internet | IP locale côté Internet |
Procédure de ton cours : 1. identifier réseaux et masques ; 2. identifier les IP des interfaces ; 3. créer une entrée ; 4. compléter ; 5. simplifier.
Distances administratives {{cours:Fiche savoir n°11}} : connecté **0**, statique **1**, EIGRP 90, OSPF **110**, RIP **120** (plus petit = préféré).`,
pieges:R`!! Mettre une passerelle sur un réseau **directement connecté**.
!! Mettre comme passerelle **sa propre adresse** ou l’adresse d’un routeur **non voisin**.
!! Oublier que le routeur d’en face doit connaître **le chemin du retour**.
!! Sur un PC, la passerelle par défaut doit être **dans le même réseau** que le PC.`,
exemples:R`Exemple : table complète de R3 (même méthode que ton cours {{cours:3 - Le routage}}, autre plan d’adressage) :
| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 172.20.13.0 | /24 | Connected | 172.20.13.3 |
| 172.20.17.0 | /24 | Connected | 172.20.17.1 |
| 172.20.15.0 | /24 | Connected | 172.20.15.1 |
| 172.20.12.0 | /24 | 172.20.13.1 (R1) | 172.20.13.3 |
| 172.20.16.0 | /24 | 172.20.13.2 (R2) | 172.20.13.3 |
| 172.20.14.0 | /24 | 172.20.15.2 (R4) | 172.20.15.1 |
| 0.0.0.0 | /0 | 172.20.15.2 (R4) | 172.20.15.1 |
Routage dynamique (fiche n°11) : **RIP v1** classful, broadcast, 15 sauts max ; **RIP v2** classless (transmet les masques), multicast 224.0.0.9, authentification ; **OSPF** à état de liens, aire 0 = backbone.`},
{h:'Classes, adresses privées et spéciales',cov:'cours',
simple:R`Les **adresses privées** sont comme des **numéros de poste internes** d’une entreprise : utilisables à l’intérieur, mais **pas joignables depuis Internet** (il faut le NAT de la box). Les **publiques** sont comme le numéro de téléphone officiel.`,
memo:R`| Plage privée (RFC 1918) | Ancienne classe |
|---|---|
| 10.0.0.0/8 | A |
| 172.16.0.0/12 (172.16 → 172.31) | B |
| 192.168.0.0/16 | C |
| Classe | 1ᵉʳ octet | Masque par défaut |
|---|---|---|
| A | 1 – 126 | /8 |
| B | 128 – 191 | /16 |
| C | 192 – 223 | /24 |
| D | 224 – 239 | multicast |
| E | 240 – 255 | réservée (tests IETF) |
- **127.0.0.0/8** : boucle locale (127.0.0.1 = localhost).
- **169.254.0.0/16** : APIPA (le PC n’a pas trouvé de serveur DHCP).
- IPv4 : 4 octets (2³² adresses) ; IPv6 : \(16 \,\text{octets} (2^{128})\).`,
pieges:R`!! 172.32.x.x n’est **pas** privée (la plage s’arrête à 172.31.255.255).
!! Un octet > 255 (192.168.300.1) = adresse **invalide**.`}
],
docs:{
pme:['Schéma réseau — PME « Atelier Delta »',R`~~~text
          LAN Bureaux                         LAN Atelier
       192.168.10.0/24                     192.168.20.0/24
   PC (DHCP) ... imprimante             automates, PC supervision
            |                                    |
      G0/0 .254                            G0/0 .254
         [ R1 ] G0/1 10.0.0.1/30 ---- 10.0.0.2/30 G0/1 [ R2 ] G0/2 203.0.113.2/30 ---- Box FAI 203.0.113.1
~~~
- R1 : G0/0 = 192.168.10.254/24 ; G0/1 = 10.0.0.1/30.
- R2 : G0/0 = 192.168.20.254/24 ; G0/1 = 10.0.0.2/30 ; G0/2 = 203.0.113.2/30 vers la box du FAI (203.0.113.1).`]
},
ex:[
/* 🟢 8 */
[1,'CIDR → masque décimal','',R`Donner le masque en notation décimale pointée : /8, /16, /24, /25, /26, /27, /28, /30.`,R`Transforme le « nombre de bits à 1 » en 4 nombres de 0 à 255.`,R`Chaque groupe de 8 bits à 1 donne 255. Pour le reste : 1 bit = 128, 2 = 192, 3 = 224, 4 = 240, 6 = 252.`,R`| CIDR | Masque |
|---|---|
| /8 | 255.0.0.0 |
| /16 | 255.255.0.0 |
| /24 | 255.255.255.0 |
| /25 | **255.255.255.128** |
| /26 | 255.255.255.192 |
| /27 | 255.255.255.224 |
| /28 | 255.255.255.240 |
| /30 | 255.255.255.252 |
Ex : /25 = \(24 \,\text{bits} (3 \times 255)\) + **1 bit** dans le 4ᵉ octet = 10000000 = **128**.`,2],
[1,'Masque décimal → CIDR','',R`Donner la notation CIDR de : 255.255.255.192 · 255.255.240.0 · 255.255.255.252 · 255.255.248.0 · 255.254.0.0.`,R`Compte les bits à 1.`,R`255 = 8 bits ; 192 = 2 ; 240 = 4 ; 252 = 6 ; 248 = 5 ; 254 = 7.`,R`- 255.255.255.192 → 24 + 2 = **/26**
- 255.255.240.0 → 16 + 4 = **/20**
- 255.255.255.252 → 24 + 6 = **/30**
- 255.255.248.0 → 16 + 5 = **/21**
- 255.254.0.0 → 8 + 7 = **/15**`,2],
[1,'Décimal → binaire','',R`Convertir l’adresse **192.168.1.130** en binaire (4 octets).`,R`Chaque nombre devient 8 chiffres 0/1.`,R`130 = 128 + 2.`,R`- 192 = 128 + 64 → [[11000000]]
- 168 = 128 + 32 + 8 → [[10101000]]
- 1 → [[00000001]]
- 130 = 128 + 2 → [[10000010]]
Résultat : [[11000000.10101000.00000001.10000010]]`,1],
[1,'Nombre d’hôtes','',R`Combien d’hôtes peut-on adresser dans un réseau /24, /27, /30 et /22 ?`,R`Compte les bits à 0 et applique \(2^{n} - 2\).`,R`Bits d’hôte = 32 − CIDR.`,R`| CIDR | Bits d’hôte | Calcul | Hôtes |
|---|---|---|---|
| /24 | 8 | \(2^{8} - 2\) | **254** |
| /27 | 5 | \(2^{5} - 2\) | **30** |
| /30 | 2 | \(2^{2} - 2\) | **2** |
| /22 | 10 | \(2^{10} - 2\) | **1022** |
On retire 2 : l’adresse **réseau** et l’adresse de **broadcast**.`,1],
[1,'Privée, publique, spéciale ?','',R`Classer : 10.3.4.5 · 172.20.1.1 · 172.32.0.1 · 192.168.300.1 · 8.8.8.8 · 127.0.0.1 · 169.254.10.10.`,R`Compare aux plages privées 10/8, 172.16/12, 192.168/16.`,R`172.16/12 va de 172.16 à 172.31.`,R`- 10.3.4.5 → **privée** (10/8)
- 172.20.1.1 → **privée** (172.16 → 172.31)
- 172.32.0.1 → **publique** (hors plage)
- 192.168.300.1 → **invalide** (300 > 255)
- 8.8.8.8 → **publique** (DNS de Google)
- 127.0.0.1 → **boucle locale** (localhost)
- 169.254.10.10 → **APIPA** : le poste n’a pas obtenu d’adresse DHCP`,2],
[1,'Même réseau ?','',R`PC1 = 192.168.4.10/24 et PC2 = 192.168.5.10/24. Ces deux postes sont-ils dans le même réseau ? Justifie ta réponse.`,R`Calcule l’adresse réseau de chacun.`,R`Avec /24, le réseau = les 3 premiers octets.`,R`- PC1 : 192.168.4.10 ET 255.255.255.0 = **192.168.4.0**
- PC2 : 192.168.5.10 ET 255.255.255.0 = **192.168.5.0**
Adresses réseau **différentes** ⇒ **pas le même réseau** : il faut un **routeur** pour qu’ils communiquent {{cours:3 - Le routage}}.`,1],
[1,'Classe d’une adresse','',R`À quelle classe appartient **150.47.12.9** ? Quel est son masque par défaut ?`,R`Regarde le premier octet.`,R`Classe B : 128 à 191.`,R`150 est entre 128 et 191 → **classe B**, masque par défaut **255.255.0.0 (/16)**.
(Même méthode que dans ton cours {{cours:4.2 Adresses IPv4}}.)`,1],
[1,'Rôle de la passerelle par défaut','',R`Expliquer en une phrase le rôle de la **passerelle par défaut** configurée sur un PC, et donner sa contrainte d’adressage.`,R`Quand le PC s’en sert-il ?`,R`Le PC compare l’adresse de destination à son propre réseau.`,R`La passerelle par défaut est **l’adresse du routeur** à qui le PC envoie **tous les paquets destinés à un autre réseau** que le sien (sinon il les livre directement).
Contrainte : elle doit appartenir **au même réseau** que le PC (sinon le PC ne peut pas la joindre en ARP).`,1],
/* 🟠 16 */
[2,'Calcul complet en /24','',R`Soit l’adresse **192.18.45.50** avec le masque **255.255.255.0**. Donner : la notation CIDR, l’adresse réseau, l’adresse de broadcast, la plage et le nombre d’hôtes.`,R`Remplis un tableau avec les 5 informations.`,R`Masque 255.255.255.0 = /24 : le dernier octet est la partie hôte.`,R`| Élément | Valeur |
|---|---|
| CIDR | **192.18.45.50/24** |
| Réseau | **192.18.45.0** |
| Broadcast | **192.18.45.255** |
| Plage | 192.18.45.1 → 192.18.45.254 |
| Hôtes | \(2^{8} - 2\) = **254** |
(Activité 3 de ton cours.)`,3],
[2,'Calcul complet en /26','',R`Un hôte possède l’adresse **192.150.20.98** et le masque **255.255.255.192**. Donner l’adresse réseau, le broadcast, la plage et le nombre d’hôtes.`,R`Utilise le « pas » dans le 4ᵉ octet.`,R`Pas = 256 − 192 = 64 → blocs 0, 64, 128, 192.`,R`98 est dans le bloc **64 → 127**.
| Élément | Valeur |
|---|---|
| Réseau | **192.150.20.64** |
| Broadcast | **192.150.20.127** |
| Plage | 192.150.20.65 → 192.150.20.126 |
| Hôtes | \(2^{6} - 2\) = **62** |
Vérification binaire : 98 = 0110 0010 ; ET 1100 0000 = 0100 0000 = **64**.`,3],
[2,'Masque /17 en décimal','',R`Soit **83.47.201.36/17**. Donner le masque en décimal, puis l’adresse réseau et le broadcast.`,R`/17 = 16 bits + 1 bit dans le 3ᵉ octet.`,R`Pas = 128 dans le 3ᵉ octet.`,R`- Masque : **255.255.128.0**
- 3ᵉ octet : 201 est dans le bloc **128 → 255** ⇒ réseau **83.47.128.0**
- Broadcast : **83.47.255.255**
- Hôtes : \(2^{15} - 2\) = **32 766**`,3],
[2,'Calcul complet en /29','',R`Soit **192.16.8.133/29**. Donner l’adresse réseau, le broadcast, la plage d’adresses et le nombre d’hôtes, en justifiant par le calcul binaire.`,R`Fais le ET logique sur le dernier octet.`,R`/29 → 255.255.255.248 ; pas = 8.`,R`133 = [[10000101]] ; masque = [[11111000]] ; ET = [[10000000]] = **128**.
| Élément | Valeur |
|---|---|
| Réseau | **192.16.8.128** |
| Broadcast | 128 + 8 − 1 = **192.16.8.135** |
| Plage | **192.16.8.129 → 192.16.8.134** |
| Hôtes | \(2^{3} - 2\) = **6** |`,3],
[2,'Découper un /24 en 4','',R`L’entreprise dispose de **192.168.10.0/24** et veut **4 sous-réseaux de même taille**. Donner pour chacun : adresse/CIDR, masque, plage, broadcast.`,R`Combien de bits emprunter pour faire 4 sous-réseaux ?`,R`\(4 = 2^{2}\) → 2 bits → /26, pas de 64.`,R`2 bits empruntés → **/26 (255.255.255.192)**, 62 hôtes chacun.
| SR | Réseau | Plage | Broadcast |
|---|---|---|---|
| 1 | 192.168.10.0/26 | .1 → .62 | .63 |
| 2 | 192.168.10.64/26 | .65 → .126 | .127 |
| 3 | 192.168.10.128/26 | .129 → .190 | .191 |
| 4 | 192.168.10.192/26 | .193 → .254 | .255 |`,3],
[2,'Retrouver le réseau à partir d’une plage','',R`Les équipements utilisent la plage **192.168.10.10 → 192.168.10.50**. Donner le **plus petit** réseau qui la contient : adresse, CIDR, masque décimal, broadcast.`,R`Compare en binaire le premier et le dernier octet qui changent.`,R`10 = 00001010, 50 = 00110010.`,R`10 = 00**0**01010 et 50 = 00**1**10010 : seuls les **2 premiers bits** sont communs → 24 + 2 = **/26**.
- Masque : **255.255.255.192**
- Réseau : 10 ET 192 = **192.168.10.0**
- Broadcast : **192.168.10.63**
(Méthode et solution de ton cours {{cours:6 - Le Subnetting}}.)`,3],
[2,'Choisir le masque','',R`Un atelier doit connecter **50 équipements** (automates, PC, caméras) + la passerelle. Quel est le masque le plus petit adapté ? Combien d’adresses restent libres ?`,R`Trouve le plus petit \(2^{n} - 2\) qui dépasse 51.`,R`\(2^{5} - 2 = 30\) (trop petit) ; \(2^{6} - 2 = 62\).`,R`Besoin : 50 + 1 (passerelle) = **51 adresses**.
- 5 bits : 30 < 51 ✗ ; **6 bits : 62 ≥ 51 ✓**
- Masque **/26 = 255.255.255.192**
- Adresses libres : 62 − 51 = **11**.`,2],
[2,'Table de routage Paris / Angers','',R`~~~text
LAN Paris 192.168.1.0/24 — (.254) [R-Paris] 10.0.0.1/8 ====== 10.0.0.2/8 [R-Angers] (.254) — LAN Angers 192.168.2.0/24
~~~
Compléter la table de routage des **deux** routeurs (destination, masque, passerelle, interface).`,R`Pour chaque routeur : 2 réseaux connectés + 1 réseau distant.`,R`La passerelle vers le LAN distant = l’IP du routeur d’en face sur le lien 10.0.0.0/8.`,R`**R-Paris**
| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 192.168.1.0 | /24 | Connected | 192.168.1.254 |
| 10.0.0.0 | /8 | Connected | 10.0.0.1 |
| 192.168.2.0 | /24 | **10.0.0.2** | 10.0.0.1 |
**R-Angers**
| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 192.168.2.0 | /24 | Connected | 192.168.2.254 |
| 10.0.0.0 | /8 | Connected | 10.0.0.2 |
| 192.168.1.0 | /24 | **10.0.0.1** | 10.0.0.2 |
(Activité 2 Packet Tracer de ton cours.)`,4],
[2,'Pourquoi pas de passerelle ?','@pme',R`Dans la table de R1, la ligne **192.168.10.0/24** n’a **pas de passerelle** (« Connected »). **Justifier.** Quelles autres lignes de R1 sont dans ce cas ?`,R`R1 a-t-il une patte dans ce réseau ?`,R`Un réseau où le routeur a une interface est « directement connecté ».`,R`R1 possède une **interface (G0/0 = 192.168.10.254)** dans 192.168.10.0/24 : le réseau est **directement connecté**. R1 livre lui-même les paquets aux machines (après une requête ARP), **sans passer par un autre routeur** → pas de passerelle.
Même cas : **10.0.0.0/30** (interface G0/1 = 10.0.0.1).`,2],
[2,'Route par défaut sur R1','@pme',R`**Q.** Écrire la table de routage **complète et simplifiée** de R1 (on veut qu’il joigne l’atelier et Internet).`,R`Tout ce qui n’est pas chez R1 passe par R2 : une seule ligne peut suffire.`,R`0.0.0.0/0 via 10.0.0.2.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 192.168.10.0 | /24 | Connected | 192.168.10.254 |
| 10.0.0.0 | /30 | Connected | 10.0.0.1 |
| 0.0.0.0 | /0 | **10.0.0.2** | 10.0.0.1 |
La **route par défaut** couvre à la fois 192.168.20.0/24 **et** Internet : tout passe par R2 → **simplification** (étape 5 de la méthode du cours).`,3],
[2,'Commandes Cisco de routes statiques','@pme',R`Écrire les commandes Cisco à saisir sur **R2** (mode configuration) pour qu’il joigne le LAN Bureaux et Internet.`,R`[[ip route réseau masque passerelle]].`,R`Vers Bureaux : via R1 (10.0.0.1). Vers Internet : via la box (203.0.113.1).`,R`~~~cisco
R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.0.1
R2(config)# ip route 0.0.0.0 0.0.0.0 203.0.113.1
~~~
- Masque en **décimal** dans la commande Cisco.
- La passerelle est l’adresse du **voisin**, dans un réseau directement connecté à R2.`,3],
[2,'Lire une table Linux','',R`Sortie de [[ip route]] sur un serveur :
~~~text
default via 192.168.1.254 dev eth0
10.10.0.0/16 via 192.168.1.250 dev eth0
192.168.1.0/24 dev eth0 proto kernel scope link src 192.168.1.20
~~~
Par où partent les paquets vers **8.8.8.8**, **10.10.5.5** et **192.168.1.77** ?`,R`Cherche la ligne la plus précise qui contient chaque destination.`,R`« scope link » = réseau directement connecté.`,R`- 8.8.8.8 → aucune route précise → **route par défaut** via **192.168.1.254**.
- 10.10.5.5 → dans 10.10.0.0/16 → via **192.168.1.250**.
- 192.168.1.77 → dans 192.168.1.0/24, réseau **directement connecté** (« scope link ») → envoyé **directement**, sans passerelle (ARP sur 192.168.1.77).`,2],
[2,'Adresses valides dans un /27','',R`Réseau **172.16.1.64/27**. Parmi : 172.16.1.64 · 172.16.1.70 · 172.16.1.94 · 172.16.1.95 · 172.16.1.96, lesquelles peut-on donner à un PC ?`,R`Calcule la plage utilisable.`,R`Pas = 32 : 64 → 95.`,R`/27 → pas 32 → réseau **.64**, broadcast **.95**, plage **.65 → .94**.
- .64 ✗ (adresse **réseau**)
- **.70 ✓**
- **.94 ✓** (dernière utilisable, souvent prise par la passerelle)
- .95 ✗ (**broadcast**)
- .96 ✗ (autre sous-réseau)`,2],
[2,'Deux /25 voisins','',R`PC1 = **10.0.4.20/25**, PC2 = **10.0.4.130/25**. PC1 peut-il joindre PC2 sans routeur ? Justifier.`,R`Calcule le réseau des deux avec un pas de 128.`,R`/25 → blocs 0-127 et 128-255.`,R`- PC1 : 20 dans le bloc 0 → réseau **10.0.4.0/25**
- PC2 : 130 dans le bloc 128 → réseau **10.0.4.128/25**
Réseaux **différents** ⇒ PC1 envoie le paquet à **sa passerelle** : sans routeur, pas de communication.`,2],
[2,'Masque /21 et réseau','',R`Donner le masque décimal de **/21**, puis l’adresse réseau, le broadcast et le nombre d’hôtes de **172.16.53.7/21**.`,R`L’octet intéressant est le 3ᵉ.`,R`/21 → 3ᵉ octet = 248, pas = 8.`,R`- Masque : **255.255.248.0**
- 3ᵉ octet : pas de 8 → blocs …, 48, 56… ; 53 est dans **48 → 55**
- Réseau : **172.16.48.0** ; broadcast : **172.16.55.255**
- Hôtes : \(2^{11} - 2\) = **2046**`,3],
[2,'Agréger des routes','',R`Un routeur a 4 routes : 192.168.20.0/24, 192.168.21.0/24, 192.168.22.0/24, 192.168.23.0/24, toutes via **10.0.0.2**. Les remplacer par **une seule** route.`,R`Trouve le plus grand réseau qui contient exactement ces 4 réseaux.`,R`20 = 000101 00 ; 23 = 000101 11 → 6 bits communs.`,R`20 = [[00010100]], 23 = [[00010111]] : **6 bits communs** dans le 3ᵉ octet → 16 + 6 = **/22**.
Route unique : **192.168.20.0/22 (255.255.252.0) via 10.0.0.2**, qui couvre 192.168.20.0 → 192.168.23.255.
(Cours : plage 192.168.20.10 → 192.168.23.250 = 192.168.20.0/22.)`,3],
/* 🔴 17 */
[3,'Plan VLSM complet','',R`L’entreprise dispose de **192.168.50.0/24**. Besoins : Production **100** hôtes, Bureaux **50**, Wi-Fi invités **25**, Serveurs **10**, liaison routeur-routeur **2**.
Établir le plan d’adressage VLSM (réseau/CIDR, masque décimal, plage, broadcast).`,R`Trie les besoins du plus grand au plus petit, choisis le masque de chacun et enchaîne les blocs.`,R`100 → /25 ; 50 → /26 ; 25 → /27 ; 10 → /28 ; 2 → /30.`,R`| SR | Besoin | Réseau | Masque | Plage | Broadcast |
|---|---|---|---|---|---|
| Production | 100 | 192.168.50.0/25 | 255.255.255.128 | .1 → .126 | .127 |
| Bureaux | 50 | 192.168.50.128/26 | 255.255.255.192 | .129 → .190 | .191 |
| Wi-Fi | 25 | 192.168.50.192/27 | 255.255.255.224 | .193 → .222 | .223 |
| Serveurs | 10 | 192.168.50.224/28 | 255.255.255.240 | .225 → .238 | .239 |
| Liaison | 2 | 192.168.50.240/30 | 255.255.255.252 | .241 → .242 | .243 |
- 100 : \(2^{7} - 2 = 126\) ✓ ; 50 : \(2^{6} - 2 = 62\) ✓ ; 25 : \(2^{5} - 2 = 30\) ✓ ; 10 : \(2^{4} - 2 = 14\) ✓ ; 2 : \(2^{2} - 2 = 2\) ✓.
- Reste libre : 192.168.50.244 → .255.`,6],
[3,'Sous-réseaux PUIS tables de routage','',R`On découpe **192.168.100.0/24** : LAN A (**100** hôtes) derrière R1, LAN B (**50** hôtes) derrière R2, et une liaison **/30** entre R1 et R2. R2 est aussi relié à Internet par 203.0.113.2/30 (FAI = 203.0.113.1). Chaque routeur prend la **première** adresse utilisable de son LAN ; sur la liaison, R1 prend la première.
a) Donner les 3 sous-réseaux. b) Compléter les tables de R1 et R2.`,R`VLSM du plus grand au plus petit, puis tables (connectés, statiques, défaut).`,R`A → /25 ; B → /26 ; liaison → /30 à partir de .192.`,R`a) LAN A **192.168.100.0/25** (R1 = .1) ; LAN B **192.168.100.128/26** (R2 = .129) ; liaison **192.168.100.192/30** (R1 = .193, R2 = .194).
b) **R1**
| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 192.168.100.0 | /25 | Connected | 192.168.100.1 |
| 192.168.100.192 | /30 | Connected | 192.168.100.193 |
| 0.0.0.0 | /0 | 192.168.100.194 | 192.168.100.193 |
**R2**
| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 192.168.100.128 | /26 | Connected | 192.168.100.129 |
| 192.168.100.192 | /30 | Connected | 192.168.100.194 |
| 203.0.113.0 | /30 | Connected | 203.0.113.2 |
| 192.168.100.0 | /25 | 192.168.100.193 | 192.168.100.194 |
| 0.0.0.0 | /0 | 203.0.113.1 | 203.0.113.2 |
> R1 : la route par défaut couvre LAN B **et** Internet. R2 : il lui faut **la route de retour** vers LAN A.`,6],
[3,'Correspondance la plus longue','',R`Table d’un routeur :
| Destination | Passerelle |
|---|---|
| 10.0.0.0/8 | A |
| 10.1.0.0/16 | B |
| 10.1.2.0/24 | C |
| 0.0.0.0/0 | D |
Vers quelle passerelle partent les paquets destinés à **10.1.2.5**, **10.1.3.5**, **10.200.0.1** et **172.16.0.1** ? Justifier.`,R`Plusieurs lignes peuvent correspondre : laquelle gagne ?`,R`Le masque le plus long (le plus précis) gagne.`,R`Règle : **longest prefix match** (la route la plus précise).
- 10.1.2.5 : correspond à /8, /16 **et /24** → **C**
- 10.1.3.5 : /8 et **/16** (pas le /24 : 3 ≠ 2) → **B**
- 10.200.0.1 : seulement **/8** → **A**
- 172.16.0.1 : aucune sauf la route par défaut → **D**`,3],
[3,'Trouver l’erreur de configuration','',R`Un PC ne joint plus Internet. Sa configuration :
~~~text
Adresse IP . . . : 192.168.1.70
Masque . . . . . : 255.255.255.192
Passerelle . . . : 192.168.1.1
~~~
Le routeur a l’adresse 192.168.1.1/26 sur ce LAN. **Q.** Diagnostiquer et proposer deux corrections possibles.`,R`Le PC et sa passerelle sont-ils dans le même sous-réseau ?`,R`/26 → blocs 0-63 et 64-127.`,R`- PC : 70 dans le bloc **64 → 127** ⇒ réseau **192.168.1.64/26**.
- Passerelle : 1 dans le bloc **0 → 63** ⇒ réseau **192.168.1.0/26**.
Le PC estime que sa passerelle est **sur un autre réseau** : il ne peut pas la joindre (pas d’ARP) → pas d’Internet.
**Corrections** : 1) donner au PC une adresse de **192.168.1.2 à 192.168.1.62** ; ou 2) si le PC doit rester dans .64/26, ajouter sur le routeur une interface (ou sous-interface) en **192.168.1.126/26** et la mettre comme passerelle.`,4],
[3,'Plage sur deux octets','',R`Donner le réseau, le CIDR, le masque et le broadcast du plus petit réseau contenant la plage **10.5.200.10 → 10.6.15.250**.`,R`Le premier octet qui change est le 2ᵉ.`,R`5 = 00000101 ; 6 = 00000110.`,R`5 = [[000001]]01 et 6 = [[000001]]10 : **6 bits communs** dans le 2ᵉ octet → 8 + 6 = **/14**.
- Masque : **255.252.0.0**
- Réseau : 5 ET 252 = 4 → **10.4.0.0**
- Broadcast : 4 + 4 − 1 = 7 → **10.7.255.255**
(Solution de ton cours {{cours:6 - Le Subnetting}}.)`,4],
[3,'Broadcast en /20','',R`Soit **172.20.37.200/20**. Donner masque, réseau, broadcast, plage et nombre d’hôtes. Peut-on attribuer **172.20.40.0** à un PC de ce réseau ?`,R`L’octet intéressant est le 3ᵉ.`,R`/20 → 255.255.240.0 → pas de 16.`,R`- Masque **255.255.240.0** ; pas 16 dans le 3ᵉ octet : 37 ∈ **32 → 47**
- Réseau **172.20.32.0** ; broadcast **172.20.47.255**
- Plage **172.20.32.1 → 172.20.47.254** ; hôtes \(2^{12} - 2\) = **4094**
- **172.20.40.0 : OUI** ! Elle se termine par 0 mais ce n’est **ni** l’adresse réseau (172.20.32.0) **ni** le broadcast : c’est un hôte valide.`,4],
[3,'Combien de sous-réseaux ?','',R`On découpe **10.0.0.0/8** en sous-réseaux **/12**.
a) Combien de sous-réseaux ? b) Combien d’hôtes par sous-réseau ? c) Donner l’adresse et le broadcast du **3ᵉ** sous-réseau.`,R`Bits empruntés = 12 − 8.`,R`Pas = 16 dans le 2ᵉ octet.`,R`a) 12 − 8 = 4 bits → \(2^{4}\) = **16 sous-réseaux**.
b) Bits d’hôte = 32 − 12 = 20 → \(2^{20} - 2\) = **1 048 574 hôtes**.
c) Pas de 16 dans le 2ᵉ octet : 10.0.0.0, 10.16.0.0, **10.32.0.0/12** → broadcast **10.47.255.255**.`,3],
[3,'Table du cours simplifiée (R1)','',R`Topologie de ton cours :
~~~text
R1 : 172.20.12.1 (LAN 172.20.12.0/24) et 172.20.13.1 (172.20.13.0/24)
R2 : 172.20.13.2 et 172.20.16.1 (LAN 172.20.16.0/24)
R3 : 172.20.13.3, 172.20.17.1 (LAN 172.20.17.0/24), 172.20.15.1 (172.20.15.0/24)
R4 : 172.20.15.2, 172.20.14.1 (LAN 172.20.14.0/24), lien vers Internet
~~~
Écrire la table de R1 **la plus courte possible** permettant de joindre tous les réseaux et Internet.`,R`Seul R2 est « à part » : tout le reste passe par R3.`,R`2 connectés + 1 route vers 172.20.16.0 + 1 route par défaut.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 172.20.12.0 | /24 | Connected | 172.20.12.1 |
| 172.20.13.0 | /24 | Connected | 172.20.13.1 |
| 172.20.16.0 | /24 | 172.20.13.2 (R2) | 172.20.13.1 |
| 0.0.0.0 | /0 | 172.20.13.3 (R3) | 172.20.13.1 |
La route par défaut via R3 couvre **172.20.17.0, 172.20.15.0, 172.20.14.0 et Internet** (R3 sait les atteindre).`,4],
[3,'Plan DHCP d’un VLAN','',R`VLAN 20 = **192.168.20.0/25**. La passerelle est la **première** adresse ; les adresses **.2 à .10** sont réservées aux serveurs et imprimantes (IP fixes).
Donner les paramètres de l’étendue DHCP : plage distribuée, masque, passerelle, broadcast, nombre d’adresses distribuables.`,R`Calcule la plage du /25 puis retire ce qui est fixe.`,R`/25 → .0 à .127.`,R`- Réseau 192.168.20.0/25 → utilisables **.1 → .126**, broadcast **.127**.
- Passerelle : **192.168.20.1** ; fixes : .2 → .10.
- **Étendue DHCP : 192.168.20.11 → 192.168.20.126**, masque **255.255.255.128**, option routeur 192.168.20.1.
- Distribuables : 126 − 11 + 1 = **116 adresses**.`,4],
[3,'ET logique sur un /19','',R`Démontrer par le calcul binaire l’adresse réseau de **172.30.95.12/19**, puis donner broadcast, plage et nombre d’hôtes.`,R`Écris le 3ᵉ octet de l’adresse et du masque en binaire.`,R`/19 → 3ᵉ octet du masque = 224 = 11100000.`,R`Masque **255.255.224.0**. 3ᵉ octet : 95 = [[01011111]] ; ET [[11100000]] = [[01000000]] = **64**.
- Réseau : **172.30.64.0**
- Broadcast : 64 + 32 − 1 = 95 → **172.30.95.255**
- Plage : **172.30.64.1 → 172.30.95.254**
- Hôtes : \(2^{13} - 2\) = **8190**`,4],
[3,'Piège : broadcast ou hôte ?','',R`Dans le réseau **192.168.0.0/23**, dire si chaque adresse peut être donnée à un PC : 192.168.0.255 · 192.168.1.0 · 192.168.1.255 · 192.168.2.1.`,R`Calcule la vraie plage du /23 : elle s’étend sur deux valeurs du 3ᵉ octet.`,R`/23 → pas de 2 dans le 3ᵉ octet : 0 et 1.`,R`/23 → 255.255.254.0 → réseau **192.168.0.0**, broadcast **192.168.1.255**, plage **192.168.0.1 → 192.168.1.254**.
- 192.168.0.255 → **OUI** (hôte valide, malgré le .255)
- 192.168.1.0 → **OUI** (hôte valide, malgré le .0)
- 192.168.1.255 → **NON** : broadcast
- 192.168.2.1 → **NON** : autre réseau`,3],
[3,'Le ping qui ne revient pas','@pme',R`R1 contient seulement ses réseaux connectés et [[0.0.0.0/0 via 10.0.0.2]]. R2 contient seulement ses réseaux connectés et [[0.0.0.0/0 via 203.0.113.1]]. Un PC des Bureaux (192.168.10.5) ping un automate de l’Atelier (192.168.20.8) : **échec**.
**Q.** Suivre le paquet aller et retour, trouver la cause, corriger.`,R`L’aller arrive-t-il ? Et la réponse, où part-elle ?`,R`Sur R2, 192.168.10.0/24 n’est pas connu : il utilise sa route par défaut.`,R`- **Aller** : PC → R1 (passerelle) → route par défaut → R2 → 192.168.20.0/24 connecté → l’automate reçoit l’**echo request** ✓.
- **Retour** : l’automate répond à 192.168.10.5 → R2 **ne connaît pas** 192.168.10.0/24 → il utilise sa route par défaut → **part vers la box FAI** ✗ (perdu).
**Cause** : route de **retour** manquante sur R2.
**Correction** : [[R2(config)# ip route 192.168.10.0 255.255.255.0 10.0.0.1]]`,4],
[3,'Chevauchement de sous-réseaux','',R`Un administrateur a créé : VLAN 10 = **192.168.1.0/25** et VLAN 20 = **192.168.1.64/26**. Les pings entre VLAN sont aléatoires.
**Q.** Expliquer le problème et proposer une adresse correcte pour le VLAN 20.`,R`Écris la plage de chacun.`,R`/25 va de .0 à .127.`,R`- VLAN 10 : 192.168.1.0/25 → **.0 à .127**
- VLAN 20 : 192.168.1.64/26 → **.64 à .127** → **entièrement inclus** dans le VLAN 10 !
Les deux VLAN ont des adresses communes : le routeur ne sait pas où envoyer → routage instable. Règle à retenir (voir ton cours pfSense) : **chaque VLAN a son propre sous-réseau, et un sous-réseau n’appartient qu’à un VLAN** {{cours:CIEL2-U4-3-Pfsense}}.
**Correction** : VLAN 20 = **192.168.1.128/26** (.129 → .190, broadcast .191).`,3],
[3,'Masques génériques (wildcard) pour ACL','',R`Les ACL Cisco utilisent le **masque inversé** (wildcard). Donner le wildcard de /24, /20, /27, /30, puis écrire l’ACL standard n°10 qui autorise **10.1.16.0/20**.`,R`Wildcard = 255.255.255.255 − masque.`,R`/20 = 255.255.240.0.`,R`| CIDR | Masque | Wildcard |
|---|---|---|
| /24 | 255.255.255.0 | **0.0.0.255** |
| /20 | 255.255.240.0 | **0.0.15.255** |
| /27 | 255.255.255.224 | **0.0.0.31** |
| /30 | 255.255.255.252 | **0.0.0.3** |
~~~cisco
access-list 10 permit 10.1.16.0 0.0.15.255
~~~
Dans le wildcard, **0 = doit correspondre**, **255 = peut varier** {{cours:NAT PAT}}.`,3],
[3,'Masque en hexadécimal','',R`Une documentation d’automate indique le masque **0xFFFFFF80** et l’adresse **0xC0A80A85**.
**Q.** Convertir en décimal pointé, donner le CIDR et l’adresse du réseau.`,R`Chaque paire de chiffres hexadécimaux = 1 octet.`,R`C0 = 192, A8 = 168, 0A = 10, 85 = 133, 80 = 128.`,R`- Masque : FF.FF.FF.80 → **255.255.255.128 = /25**
- Adresse : C0.A8.0A.85 → **192.168.10.133**
- 133 ∈ bloc **128 → 255** → réseau **192.168.10.128/25**, broadcast **192.168.10.255**.
Rappel : 0x85 = \(8 \times 16 + 5\) = **133** ; 0x80 = **128**.`,3],
[3,'ARP + routage : que voit-on dans la trame ?','',R`~~~text
A : 192.168.0.30/24, MAC AA:AA:AA:AA:AA:AA, passerelle 192.168.0.254
Routeur : 192.168.0.254 (MAC RR:RR:RR:RR:RR:RR) | 192.168.1.254
Serveur : 192.168.1.10/24, MAC SS:SS:SS:SS:SS:SS
~~~
A envoie une requête au serveur ; sa table ARP est vide.
**Q.** a) Quelle requête ARP A émet-il (adresse demandée, MAC destination) ? b) Donner IP src/dst et MAC src/dst de la trame qui sort de A. c) Qu’est-ce qui change à la sortie du routeur ?`,R`A compare l’IP du serveur à son réseau : direct ou via la passerelle ?`,R`Les adresses IP restent de bout en bout ; les MAC changent à chaque saut.`,R`a) Serveur hors de 192.168.0.0/24 ⇒ A cherche la MAC de **sa passerelle** : « Qui a **192.168.0.254** ? », envoyée en **broadcast FF:FF:FF:FF:FF:FF**.
b) | IP src | IP dst | MAC src | MAC dst |
|---|---|---|---|
| 192.168.0.30 | **192.168.1.10** | AA:… | **RR:…** (routeur) |
c) À la sortie du routeur : **IP inchangées**, mais **MAC src = MAC du routeur côté 192.168.1.0**, **MAC dst = SS:…** (serveur). {{cours:2 - Le modèle OSI TCP — ARP}}`,4],
[3,'Combien de /28 et lesquels ?','',R`On découpe **192.168.5.0/24** en **/28**.
a) Nombre de sous-réseaux et d’hôtes par sous-réseau. b) Dans quel sous-réseau se trouve **192.168.5.200** ? Donner sa plage et son broadcast. c) Ce sous-réseau suffit-il pour 15 caméras + 1 enregistreur ?`,R`Pas de 16 dans le dernier octet.`,R`\(200 / 16 = 12{,}5\) → bloc commençant à 192.`,R`a) 28 − 24 = 4 bits → **16 sous-réseaux** de \(2^{4} - 2\) = **14 hôtes**.
b) Blocs de 16 : …, 176, **192**, 208… → réseau **192.168.5.192/28**, plage **.193 → .206**, broadcast **.207**.
c) 15 + 1 = 16 > 14 → **NON** : il faut un **/27** (30 hôtes).`,3]
]});
