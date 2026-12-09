/* ===================== WI-FI ===================== */
REV.add('wifi',{
name:'Wi-Fi : conception & sécurité',abbr:'WIFI',color:'#f472b6',cov:'hors',
desc:'Bandes 2,4 / 5 GHz, canaux, normes, contrôleur WLC, band steering, load balancing, WPA2 / WPA3, 802.1X, choix et placement des points d’accès, bilan de liaison. Presque absent de tes cours (seuls WPA, 802.1X et le Wi-Fi invité y apparaissent).',
fiche:[
{h:'Bandes, canaux et normes',cov:'hors',
simple:R`{{hors}}
Le Wi-Fi, c’est **une conversation par radio**. Il utilise deux « autoroutes » principales :
- **2,4 GHz** : une **route de campagne étroite** mais qui va **loin** et traverse bien les murs. Problème : seulement **3 voies qui ne se gênent pas** (canaux **1, 6, 11**) et beaucoup de voisins bruyants (Bluetooth, micro-ondes).
- **5 GHz** : une **autoroute large** (beaucoup de canaux, gros débit), mais qui porte **moins loin** et traverse **moins bien** les murs.
Un **canal**, c’est **une voie** sur l’autoroute : deux points d’accès proches sur la **même voie** ou sur des **voies qui se chevauchent** se brouillent.`,
exam:R`- « **Justifier le choix de la bande** » → densité d’utilisateurs, débit, portée, interférences.
- « **Proposer un plan de canaux** » → canaux non chevauchants (1/6/11 en 2,4 GHz), deux AP voisins jamais sur le même canal.
- « **Calculer la fréquence centrale** du canal n » → 2,4 GHz : \(f = 2407 + 5n\) (MHz) ; 5 GHz : \(f = 5000 + 5n\) (MHz).`,
memo:R`| | 2,4 GHz | 5 GHz |
|---|---|---|
| Portée / murs | ++ | + |
| Débit | + | ++ |
| Canaux sans chevauchement | 3 (1, 6, 11) | ≈ 19 en Europe (36, 40, 44, 48, …) |
| Interférences | fortes (Bluetooth, micro-ondes, voisins) | faibles |
| Largeur de canal | 20 MHz (espacement 5 MHz) | 20 / 40 / 80 / 160 MHz |
| Norme | Nom commercial | Bandes | Débit max théorique |
|---|---|---|---|
| 802.11n | Wi-Fi 4 | 2,4 et 5 GHz | 600 Mbit/s |
| 802.11ac | Wi-Fi 5 | 5 GHz | 6,9 Gbit/s |
| 802.11ax | Wi-Fi 6 / 6E | 2,4, 5 (et 6 GHz pour 6E) | 9,6 Gbit/s |
| 802.11be | Wi-Fi 7 | 2,4, 5, 6 GHz | ≈ 46 Gbit/s |
- Le Wi-Fi est **half-duplex** et **partagé** (CSMA/CA) : le débit réel ≈ **la moitié** du débit affiché, **divisé** entre les clients.`,
pieges:R`!! Canaux 1 et 2 en 2,4 GHz : seulement 5 MHz d’écart pour des canaux larges de 20 MHz → ils **se chevauchent** (pire que le même canal).
!! « 5 GHz porte plus loin » : **faux**, plus la fréquence est haute, plus l’affaiblissement est grand.`},
{h:'Contrôleur WLC, band steering, load balancing',cov:'hors',
simple:R`{{hors}}
Le **contrôleur Wi-Fi (WLC)**, c’est **le chef d’orchestre** : au lieu de régler 40 points d’accès un par un, on règle **un seul** contrôleur, qui **pousse** la configuration (SSID, sécurité, VLAN) à tous les **AP légers** (dialogue **CAPWAP**). Il choisit aussi automatiquement **les canaux et la puissance** (RRM), gère l’**itinérance** (roaming) et repère les **AP pirates**.
- **Band steering** = **orienter** les appareils **bi-bandes** vers le **5 GHz** (moins encombré), en laissant le 2,4 GHz aux vieux appareils. Comme un agent qui dirige les voitures rapides vers l’autoroute.
- **Load balancing** (équilibrage de charge) = **répartir les clients** entre plusieurs AP : si un AP est plein, le contrôleur oriente le nouveau client vers un AP voisin moins chargé. Comme ouvrir une autre caisse au supermarché.`,
exam:R`- « **Justifier l’intérêt d’un contrôleur** » → gestion centralisée, cohérence de config, RRM (canaux/puissance auto), roaming rapide, supervision, détection d’AP pirates.
- « **Expliquer le band steering / load balancing** à l’aide de la doc constructeur » → reformuler simplement + dire **quand** il agit (seuil de clients, client bi-bande).`,
memo:R`| Fonction | Ce que ça fait | Bénéfice |
|---|---|---|
| Gestion centralisée | config poussée aux AP via CAPWAP (UDP 5246/5247) | cohérence, gain de temps |
| RRM | choix auto des canaux et puissances | moins d’interférences |
| Band steering | pousse les clients bi-bandes vers 5 GHz | 2,4 GHz désengorgé, meilleur débit |
| Load balancing | refuse/retarde l’association sur un AP surchargé | charge répartie |
| Roaming | passage d’un AP à l’autre sans coupure | téléphonie Wi-Fi, mobilité |
| WIPS / rogue AP | détecte les faux points d’accès | sécurité |
- Une borne gère confortablement ≈ **25-30 clients actifs par radio**.`},
{h:'Sécurité Wi-Fi : WPA2, WPA3, 802.1X',cov:'part',
simple:R`- **WEP** : cadenas en plastique, cassé en quelques minutes. **WPA (TKIP)** : obsolète.
- **WPA2** (AES-CCMP) : bon cadenas. En mode **Personnel (PSK)**, **tout le monde partage le même mot de passe** — comme le code d’une porte d’immeuble donné à tous. Si un employé part, il faut changer le code pour tous.
- **WPA3** : remplace le PSK par **SAE** (« poignée de main de Dragonfly »), qui empêche l’attaque par **dictionnaire hors ligne** (un pirate qui a capturé l’échange ne peut plus tester des millions de mots de passe chez lui). Protection des trames de gestion (PMF) obligatoire.
- **Mode Entreprise (802.1X)** : **chaque personne a son propre badge** (identifiant + mot de passe, ou **certificat**), vérifié par un **serveur RADIUS**. On peut couper un seul utilisateur. Ton cours : 802.1X = authentification réseau (filaire/Wi-Fi), avec certificat possible, sur la même PKI que HTTPS {{cours:CIEL2-U4-2-PKI}}.`,
exam:R`- « **Choisir et justifier le mode de sécurité** » pour un SSID (personnel/visiteurs/objets connectés).
- « **Identifier les rôles 802.1X** » sur un schéma : **supplicant** (client), **authentificateur** (AP ou switch), **serveur d’authentification** (RADIUS).
- « **Expliquer l’intérêt de WPA3** par rapport à WPA2 ».`,
memo:R`| Mode | Authentification | Usage |
|---|---|---|
| WPA2/WPA3-Personnel | clé partagée (PSK / SAE) | maison, petits réseaux, objets connectés isolés |
| WPA2/WPA3-Entreprise | 802.1X + RADIUS (EAP) | salariés |
| Portail captif + isolation | page web, CGU | invités |
| Rôle 802.1X | Qui ? |
|---|---|
| Supplicant | le poste / smartphone |
| Authentificateur | le point d’accès (ou le switch) |
| Serveur d’authentification | RADIUS (UDP **1812** auth, **1813** accounting) relié à l’annuaire (AD) |
- **EAP-TLS** : certificat **client et serveur** (le plus sûr) ; **PEAP-MSCHAPv2** : identifiant/mot de passe dans un tunnel TLS.`,
pieges:R`!! Masquer le SSID ou filtrer les MAC n’est **pas** une vraie sécurité (une MAC se falsifie facilement).
!! L’authentificateur (AP) **ne vérifie pas** lui-même le mot de passe : il **relaie** vers le RADIUS.`},
{h:'Choisir et placer les points d’accès',cov:'hors',
simple:R`Placer des AP, c’est **placer des lampadaires** dans un parking : il faut que **toute la surface soit éclairée**, que les zones des lampadaires **se recouvrent un peu** (pour passer de l’un à l’autre sans trou noir = **roaming**), mais pas trop (sinon ils se gênent).
Démarche : **étude de site** (site survey) → zones à couvrir, obstacles (béton, métal, eau), nombre d’utilisateurs → choix des AP (normes, bi-bande, PoE, antennes) → placement **au plafond**, au centre des zones → plan de canaux → mesure de validation.`,
exam:R`« **Justifier le nombre et l’emplacement des AP** » : couverture (rayon de cellule), **recouvrement ≈ 15-20 %** pour le roaming, **capacité** (clients par AP), signal cible (≈ **−67 dBm** pour voix/vidéo, −70 dBm pour données), alimentation **PoE**.`,
memo:R`| Obstacle | Atténuation typique à 2,4 GHz |
|---|---|
| Cloison plâtre | 3 dB |
| Vitre | 2-3 dB |
| Mur brique | 6-8 dB |
| Mur béton | 10-15 dB |
| Métal / ascenseur | > 20 dB |
| Norme PoE | Puissance côté switch (PSE) | Puissance disponible (PD) |
|---|---|---|
| 802.3af | 15,4 W | 12,95 W |
| 802.3at (PoE+) | 30 W | 25,5 W |
| 802.3bt | 60 / 90 W | 51 / 71 W |`,
pieges:R`!! Mettre plus de puissance n’améliore pas tout : le **client** (smartphone) émet faiblement, la liaison montante reste limitée.
!! Oublier la **capacité** : un amphi de 200 étudiants demande plusieurs AP même s’il est petit.`},
{h:'Bilan de liaison radio',cov:'part',
simple:R`Le bilan de liaison, c’est **un compte en banque de décibels** : on part de la **puissance émise** (dBm), on **ajoute les gains** des antennes (dBi) et on **retire les pertes** (distance, murs, câbles). Ce qui reste est la **puissance reçue**, qui doit être **au-dessus de la sensibilité** du récepteur. Le surplus s’appelle la **marge**. Voir aussi le thème Physique (dB, dBm) {{cours:Gain d’un système}}.`,
memo:R`- **Prx (dBm) = Ptx + Gtx + Grx − Pertes (espace libre + murs + câbles)**
- **Pertes en espace libre** : \(\text{FSPL}_{\text{dB}} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44\)
- Doubler la distance → **+6 dB** de pertes. Passer de 2,4 à 5 GHz → **≈ +6,4 dB**.
- Marge = Prx − sensibilité (doit être > 0, idéalement ≥ 10 dB).`}
],
docs:{
lycee:['Dossier — Couverture Wi-Fi d’un lycée',R`- Bâtiment de 3 étages, chaque étage : couloir central de **\(80 \,\text{m} \times 3 \,\text{m}\)**, 16 salles de **\(10 \,\text{m} \times 8 \,\text{m}\)** (8 de chaque côté), murs en **brique** entre salles.
- Jusqu’à **35 élèves** par salle, chacun avec un ordinateur portable bi-bande. Les enseignants utilisent des téléphones Wi-Fi (VoIP).
- Le DSI veut : un SSID **« LYCEE-PERSO »** (personnels, authentification par compte AD), un SSID **« LYCEE-ELEVES »**, un SSID **« INVITES »** (Internet seulement).
- Extrait de doc constructeur de l’AP retenu : *« Bi-bande 2,4/5 GHz 802.11ax, PoE+ 802.3at (consommation max 21 W), 2 radios, recommandé : 30 clients actifs par radio. Le contrôleur prend en charge le **band steering** (les clients bi-bandes sont orientés vers 5 GHz) et le **client load balancing** (au-delà d’un seuil de clients, l’AP retarde la réponse aux nouvelles demandes d’association pour qu’un AP voisin les accepte). »*`]
},
ex:[
/* 🟢 5 */
[1,'2,4 GHz ou 5 GHz ?','',R`Compléter avec **2,4 GHz** ou **5 GHz** : a) meilleure portée ; b) plus de canaux sans chevauchement ; c) plus perturbée par les micro-ondes et le Bluetooth ; d) débit plus élevé ; e) traverse mieux les murs.`,R`Basse fréquence = loin mais encombré ; haute fréquence = rapide mais court.`,R`Les micro-ondes chauffent à 2,45 GHz.`,R`a) **2,4** · b) **5** · c) **2,4** · d) **5** · e) **2,4**.`,1],
[1,'Vocabulaire Wi-Fi','',R`Définir en une ligne : **SSID**, **BSSID**, **point d’accès (AP)**, **contrôleur (WLC)**.`,R`Le nom, l’adresse, l’antenne, le chef.`,R`Le BSSID est une adresse MAC.`,R`- **SSID** : le **nom** du réseau Wi-Fi affiché (ex : LYCEE-PERSO).
- **BSSID** : l’**adresse MAC** de la radio de l’AP qui diffuse ce SSID (un même SSID a plusieurs BSSID).
- **AP** : équipement qui relie les clients radio au réseau filaire (pont couche 2).
- **WLC** : équipement qui **gère de façon centralisée** tous les AP (config, canaux, sécurité, roaming).`,1],
[1,'Normes et noms commerciaux','',R`Associer : 802.11n · 802.11ac · 802.11ax ↔ Wi-Fi 4 · Wi-Fi 5 · Wi-Fi 6. Laquelle fonctionne **uniquement** en 5 GHz ?`,R`Ordre chronologique.`,R`ac = 5 GHz seulement.`,R`802.11n = **Wi-Fi 4** ; 802.11ac = **Wi-Fi 5** (**5 GHz uniquement**) ; 802.11ax = **Wi-Fi 6** (2,4 et 5 GHz ; 6E ajoute 6 GHz).`,1],
[1,'Personnel ou Entreprise ?','',R`Quelle est la différence entre **WPA2-Personnel** et **WPA2-Entreprise** ? Lequel choisir pour 300 salariés ?`,R`Un mot de passe pour tous, ou un identifiant par personne ?`,R`Entreprise = 802.1X + RADIUS.`,R`- **Personnel (PSK)** : **une clé partagée** par tous.
- **Entreprise (802.1X)** : **identifiants individuels** (compte AD ou certificat) vérifiés par un **serveur RADIUS**.
Pour 300 salariés : **Entreprise** → traçabilité, révocation d’un seul compte, pas de clé à changer quand quelqu’un part.`,2],
[1,'Canaux sans chevauchement','',R`En 2,4 GHz, quels canaux utiliser pour 3 AP voisins ? Pourquoi pas 1, 2 et 3 ?`,R`Combien de canaux d’écart faut-il ?`,R`Canaux espacés de 5 MHz, larges de 20-22 MHz.`,R`**1, 6 et 11**. Les canaux sont espacés de **5 MHz** mais occupent **20-22 MHz** : 1, 2 et 3 se **chevauchent** et se brouillent. Il faut **5 canaux d’écart** (25 MHz) pour qu’ils ne se recouvrent pas.`,1],
/* 🟠 10 */
[2,'Fréquence d’un canal','',R`a) Calculer la fréquence centrale des canaux **1, 6 et 11** (2,4 GHz) puis du canal **36** (5 GHz). b) Vérifier que les canaux 1 et 6 (largeur 20 MHz) ne se chevauchent pas.`,R`f = 2407 + 5n en 2,4 GHz ; f = 5000 + 5n en 5 GHz.`,R`Un canal de 20 MHz s’étend de f − 10 à f + 10.`,R`a) Canal 1 : 2407 + 5 = **2412 MHz** ; canal 6 : 2407 + 30 = **2437 MHz** ; canal 11 : 2407 + 55 = **2462 MHz** ; canal 36 : 5000 + 180 = **5180 MHz**.
b) Canal 1 : 2402 → 2422 MHz ; canal 6 : 2427 → 2447 MHz. 2422 < 2427 → **pas de chevauchement** (5 MHz de garde).`,2],
[2,'Justifier un contrôleur WLC','@lycee',R`**Q1.** Le lycée prévoit une quarantaine d’AP. Justifier l’intérêt d’un **contrôleur Wi-Fi** (3 arguments).`,R`Imagine reconfigurer 40 AP à la main.`,R`Config centralisée, réglage auto radio, roaming, sécurité.`,R`1. **Configuration centralisée** : SSID, sécurité et VLAN définis **une fois** et poussés aux 40 AP (CAPWAP) → cohérence, gain de temps.
2. **Gestion radio automatique (RRM)** : canaux et puissances ajustés pour limiter les interférences entre salles.
3. **Fonctions avancées** : **band steering**, **load balancing**, **roaming** rapide (indispensable pour la **VoIP** des enseignants), détection d’**AP pirates**, supervision.`,3],
[2,'Expliquer le band steering','@lycee',R`**Q2.** Expliquer avec tes mots le **band steering** décrit dans la doc et son intérêt pour le lycée. Pourquoi ne fonctionne-t-il pas avec un vieux smartphone 2,4 GHz seulement ?`,R`Reformule la doc : qui est envoyé où, et pourquoi c’est mieux.`,R`Il ne s’applique qu’aux clients bi-bandes.`,R`Le contrôleur **oriente les clients bi-bandes vers la bande 5 GHz** (par exemple en retardant les réponses sur 2,4 GHz). Intérêt : la 5 GHz offre **plus de canaux et plus de débit** ; les 35 portables par salle (tous bi-bandes) **désengorgent** la 2,4 GHz.
Un appareil **mono-bande 2,4 GHz** ne peut pas aller en 5 GHz : il reste en 2,4 GHz (le band steering ne l’empêche pas de se connecter).`,2],
[2,'Expliquer le load balancing','@lycee',R`**Q3.** En salle 104, l’AP-104 a déjà **30 clients** sur sa radio 5 GHz ; l’AP-105 (salle voisine) en a 8. Un 31ᵉ élève arrive. Que se passe-t-il avec le **client load balancing** ?`,R`Reprends la phrase de la doc sur le seuil.`,R`Au-delà du seuil, l’AP retarde la réponse.`,R`L’AP-104 a atteint le **seuil recommandé (30 clients/radio)** : il **retarde sa réponse** à la demande d’association du 31ᵉ client. Le portable reçoit entre-temps la réponse de l’**AP-105**, moins chargé, et s’y associe. → **Charge répartie**, meilleur débit pour tous.`,2],
[2,'Rôles 802.1X','',R`Schéma : *Portable* —(Wi-Fi)— *Point d’accès* —(Ethernet)— *Serveur NPS (RADIUS)* —— *Contrôleur de domaine AD*.
**Q.** Nommer le rôle 802.1X de chaque élément et les protocoles entre eux.`,R`Qui demande, qui relaie, qui décide ?`,R`EAP entre client et AP (EAPoL), RADIUS entre AP et serveur.`,R`| Élément | Rôle |
|---|---|
| Portable | **Supplicant** |
| Point d’accès | **Authentificateur** (relaie, ouvre le « port » si accepté) |
| Serveur NPS | **Serveur d’authentification RADIUS** |
| AD | annuaire des comptes interrogé par RADIUS |
Protocoles : **EAP sur EAPoL** (client ↔ AP), **RADIUS** UDP **1812** (AP ↔ serveur).`,3],
[2,'WPA3 vs WPA2','',R`Citer **deux** améliorations de **WPA3-Personnel** par rapport à **WPA2-Personnel** et expliquer l’attaque qu’elles empêchent.`,R`Que peut faire un pirate qui a enregistré la connexion d’un client en WPA2-PSK ?`,R`SAE remplace l’échange PSK ; PMF protège les trames de gestion.`,R`1. **SAE** (Simultaneous Authentication of Equals) remplace la poignée de main PSK : un pirate qui capture l’échange **ne peut plus faire d’attaque par dictionnaire hors ligne** (en WPA2, il capture le 4-way handshake et teste des millions de mots de passe chez lui). SAE apporte aussi la **confidentialité persistante** (forward secrecy).
2. **PMF obligatoire** (Protected Management Frames) : empêche les **trames de désauthentification falsifiées** (attaque qui déconnecte les clients).`,2],
[2,'Plan de canaux dans un couloir','',R`6 AP sont alignés dans un couloir (AP1 à AP6, chacun entend ses deux voisins). Proposer un plan de canaux **2,4 GHz** qui évite que deux voisins partagent un canal.`,R`Tu n’as que 3 canaux : répète un motif.`,R`1, 6, 11, 1, 6, 11.`,R`AP1 **1** · AP2 **6** · AP3 **11** · AP4 **1** · AP5 **6** · AP6 **11**.
Deux AP sur le même canal (AP1 et AP4) sont séparés par deux autres AP : leur signal est assez atténué. En 5 GHz, on dispose de bien plus de canaux (36, 40, 44, 48, 52…).`,2],
[2,'SSID, VLAN et pare-feu','@lycee',R`**Q4.** Proposer, pour les trois SSID : le VLAN associé, le mode de sécurité et, pour INVITES, la règle de filtrage pfSense.`,R`Un SSID = un VLAN = un sous-réseau. Les invités ne doivent voir qu’Internet.`,R`Ton cours pfSense, cas du Wi-Fi invité.`,R`| SSID | VLAN | Sécurité |
|---|---|---|
| LYCEE-PERSO | 10 | **WPA3/WPA2-Entreprise** (802.1X, comptes AD via RADIUS) |
| LYCEE-ELEVES | 20 | WPA2/3-Entreprise (comptes élèves) |
| INVITES | 30 | portail captif + **isolation des clients** |
pfSense, interface INVITES : **Pass** TCP/UDP vers WAN ports **80, 443** (+ DNS 53) ; **aucune règle vers le LAN** ; tout le reste est bloqué par la règle implicite finale. Les invités sont isolés **parce qu’aucune règle** ne leur ouvre le LAN {{cours:CIEL2-U4-3-Pfsense §9}}.`,4],
[2,'Pertes en espace libre','',R`Calculer les **pertes en espace libre** à **2,4 GHz** (2400 MHz) pour **50 m**.
\(\text{FSPL}_{\text{dB}} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44\)`,R`Remplace d = 0,05 km et f = 2400 MHz.`,R`\(20\log(0{,}05) \approx -26{,}02\) ; \(20\log(2400) \approx 67{,}60\).`,R`\(\text{FSPL} = 20\log(0{,}05) + 20\log(2400) + 32{,}44\)
= −26,02 + 67,60 + 32,44 ≈ **74,0 dB**.`,2],
[2,'Débit réel par élève','@lycee',R`**Q5.** La radio 5 GHz d’un AP affiche **1200 Mbit/s** (débit PHY). On estime le débit réel à **50 %** du débit PHY. Quel débit moyen par élève si **30** élèves téléchargent en même temps ? Est-ce suffisant pour une vidéo HD (5 Mbit/s) ?`,R`Le support radio est partagé entre tous.`,R`\(1200 \times 0{,}5 / 30\).`,R`Débit réel ≈ \(1200 \times 0{,}5\) = **600 Mbit/s** partagés → 600 / 30 = **20 Mbit/s** par élève. **Oui**, suffisant pour une vidéo HD (5 Mbit/s).`,2],
/* 🔴 10 */
[3,'Bilan de liaison complet','',R`AP : puissance **20 dBm**, antenne **3 dBi**. Portable : antenne **2 dBi**, sensibilité **−82 dBm** à 54 Mbit/s. Distance **100 m** en 2,4 GHz (pertes en espace libre **80 dB**), **2 murs en brique** de 6 dB chacun.
**Q.** a) Calculer la puissance reçue. b) Calculer la marge. c) La liaison respecte-t-elle l’objectif **−67 dBm** pour la VoIP ?`,R`Additionne les gains, retire toutes les pertes.`,R`Prx = 20 + 3 + 2 − 80 − 12.`,R`a) \(P_{\text{rx}} = 20 + 3 + 2 - 80 - 2 \times 6\) = **−67 dBm**.
b) Marge = −67 − (−82) = **15 dB** ✓ (≥ 10 dB).
c) **Tout juste** (−67 dBm = la limite). Un mur de plus ou une personne devant et ce n’est plus le cas → ajouter un AP plus près ou éviter un mur.`,4],
[3,'Pourquoi plus d’AP en 5 GHz ?','',R`a) Calculer les pertes en espace libre à **100 m** pour **2400 MHz** puis **5200 MHz**. b) De combien de dB la 5 GHz perd-elle en plus ? c) En déduire pourquoi un déploiement 5 GHz demande plus d’AP.`,R`Même formule, deux fréquences.`,R`\(20\log(0{,}1) = -20\) ; \(20\log(2400) \approx 67{,}60\) ; \(20\log(5200) \approx 74{,}32\).`,R`a) 2,4 GHz : −20 + 67,60 + 32,44 ≈ **80,0 dB** ; 5,2 GHz : −20 + 74,32 + 32,44 ≈ **86,8 dB**.
b) Écart ≈ **6,7 dB** \((= 20\log(5200/2400))\).
c) À puissance égale, le signal 5 GHz est ≈ 4,7 fois plus faible \((10^{6{,}7/10})\) et traverse moins bien les murs → **cellules plus petites** → **plus d’AP**, mais aussi **plus de canaux** pour les placer sans interférence.`,4],
[3,'Dimensionner un étage','@lycee',R`**Q6.** Dimensionner le nombre d’AP pour **un étage** : a) critère de **capacité** (35 élèves par salle, 2 radios × 30 clients par AP) ; b) critère de **couverture** (une cellule 5 GHz couvre ≈ 2 salles à cause des murs en brique) ; c) conclure et proposer un placement.`,R`Calcule les deux critères et garde le plus exigeant.`,R`16 salles × 35 = 560 clients.`,R`a) Capacité : \(16 \times 35\) = **560 clients** ; un AP accepte \(2 \times 30 = 60\) clients → \(560 / 60 \approx 9{,}3\) → **10 AP minimum**.
b) Couverture : 16 salles / 2 = **8 AP**.
c) On retient le critère le plus contraignant : la **capacité** → mieux vaut **1 AP par salle (16 AP)**, au plafond, au centre des salles, en **5 GHz** prioritaire (band steering), puissance réduite pour limiter le recouvrement, canaux 5 GHz alternés. Les couloirs sont couverts par débordement des salles (≈ 15-20 % de recouvrement pour le roaming VoIP).
> Plusieurs réponses justifiées sont acceptées : l’important est **le calcul de capacité** et sa **comparaison** avec la couverture.`,6],
[3,'802.1X EAP-TLS et PKI','',R`Le DSI veut authentifier les PC du personnel en **EAP-TLS**.
**Q.** a) Quels certificats faut-il, et signés par qui ? b) Que doit faire le PC pour faire confiance au serveur RADIUS ? c) Un portable est volé : que faire ? Comparer avec un Wi-Fi WPA2-PSK.`,R`EAP-TLS = authentification mutuelle par certificats.`,R`Révocation (CRL) d’un seul certificat.`,R`a) Un certificat **serveur** pour le RADIUS et un certificat **client/machine** pour chaque PC, tous émis par la **CA de l’entreprise** (ex : AD CS, déployés par GPO) {{cours:CIEL2-U4-2-PKI}}.
b) Avoir le certificat de la **CA racine** dans son **magasin de confiance** et vérifier le nom du serveur RADIUS (sinon risque de faux AP).
c) On **révoque le certificat** du portable volé (il rejoint la **CRL**) : seul ce PC perd l’accès. En **WPA2-PSK**, il faudrait **changer la clé partagée** sur tous les appareils.`,4],
[3,'Capture EAPOL et attaque hors ligne','',R`Une capture Wi-Fi d’un réseau **WPA2-PSK** montre :
~~~text
1 AP → Client   EAPOL Key (Message 1 of 4)  ANonce
2 Client → AP   EAPOL Key (Message 2 of 4)  SNonce, MIC
3 AP → Client   EAPOL Key (Message 3 of 4)  GTK chiffrée, MIC
4 Client → AP   EAPOL Key (Message 4 of 4)  MIC
~~~
**Q.** a) Nommer cet échange et son but. b) Expliquer pourquoi un attaquant qui l’a capturé peut tenter de retrouver le mot de passe. c) Quelles deux solutions ?`,R`Avec les nonces et le MIC, on peut tester un mot de passe candidat.`,R`Attaque par dictionnaire hors ligne.`,R`a) Le **4-way handshake** : il prouve que les deux connaissent la clé (PMK dérivée du mot de passe) et génère les **clés de session** (PTK, GTK) sans envoyer le mot de passe.
b) Avec ANonce, SNonce, les MAC et le **MIC**, l’attaquant peut **tester hors ligne** des millions de mots de passe : pour chacun il recalcule le MIC et compare. Un mot de passe faible tombe vite.
c) 1) **WPA3-SAE** (résiste aux attaques hors ligne) ; 2) **WPA2/3-Entreprise** (802.1X, identifiants individuels) — à défaut, une phrase de passe **longue** (≥ 16-20 caractères).`,4],
[3,'AP pirate (evil twin)','',R`Le WLC signale un AP inconnu diffusant le SSID **« LYCEE-PERSO »** avec un BSSID qui n’appartient pas au parc, en **WPA2-Personnel**, alors que le vrai réseau est en Entreprise.
**Q.** a) Quel est le danger ? b) Comment le mode Entreprise **bien configuré** protège-t-il les utilisateurs ? c) Deux autres actions.`,R`Un faux réseau avec le même nom attire les clients.`,R`Le client vérifie le certificat du serveur RADIUS.`,R`a) **Evil twin** : les utilisateurs se connectent au faux AP ; l’attaquant voit/modifie leur trafic (homme du milieu) ou vole des identifiants.
b) En 802.1X, le poste **vérifie le certificat du serveur RADIUS** (CA de confiance + nom attendu) : il **refuse** de s’authentifier auprès d’un faux réseau qui ne peut pas présenter ce certificat. Le profil WPA2-Personnel du faux AP ne correspond pas au profil Entreprise déployé.
c) **Localiser et retirer** l’AP (WIPS du contrôleur, triangulation) ; **sensibiliser** les utilisateurs ; activer **PMF** ; contrôle d’accès **802.1X sur les prises filaires** pour empêcher le branchement d’AP pirates.`,4],
[3,'Budget PoE d’un switch','',R`Un switch PoE+ 24 ports a un budget PoE de **370 W**. Les AP sont alimentés en **802.3at** (le switch réserve 30 W par port de classe 4) ; la doc indique une consommation max réelle de **21 W**.
**Q.** a) Combien d’AP peut-on alimenter si le switch réserve la puissance de classe ? b) Et s’il alloue selon la consommation réelle (LLDP) ? c) Il faut 16 AP par étage : conclure.`,R`Divise le budget par la puissance par AP.`,R`370 / 30 et 370 / 21.`,R`a) \(370 / 30 \approx 12{,}3\) → **12 AP**.
b) \(370 / 21 \approx 17{,}6\) → **17 AP**.
c) Avec réservation de classe, **un switch ne suffit pas** pour 16 AP : soit allocation dynamique (LLDP) → 17 ≥ 16 ✓ (mais peu de marge), soit **deux switchs** / un switch au budget supérieur.`,4],
[3,'Rayon de cellule pour la VoIP','',R`AP 5 GHz (5200 MHz) : **Ptx = 17 dBm**, antenne **4 dBi** ; téléphone : antenne **0 dBi**. Objectif VoIP : **Prx ≥ −67 dBm**. On prévoit **12 dB** de pertes dues aux murs.
**Q.** Calculer la distance maximale (en espace libre + murs).`,R`Trouve la perte en espace libre maximale autorisée, puis isole d.`,R`FSPL max = 17 + 4 + 0 − 12 + 67 = 76 dB.`,R`- Pertes totales max : 17 + 4 + 0 − (−67) = **88 dB** ; murs 12 dB → **FSPL max = 76 dB**.
- \(20\log(d) = 76 - 32{,}44 - 20\log(5200) = 76 - 32{,}44 - 74{,}32\) = **−30,76**
- \(d = 10^{-30{,}76/20} = 10^{-1{,}538}\) ≈ **0,029 km ≈ 29 m**.
→ Cellules VoIP d’environ **30 m** de rayon : il faut des AP rapprochés.`,5],
[3,'Sécuriser trois usages','',R`Une usine veut : (1) Wi-Fi des **salariés** ; (2) **capteurs IoT** qui ne savent faire que WPA2-PSK ; (3) **visiteurs**.
**Q.** Proposer pour chacun : mode de sécurité, VLAN/isolement, filtrage. Justifier.`,R`Le niveau de sécurité dépend de ce que l’appareil sait faire et de ce qu’il doit atteindre.`,R`Moindre privilège : chaque usage dans sa zone.`,R`| Usage | Sécurité | Réseau / filtrage |
|---|---|---|
| Salariés | **WPA3/WPA2-Entreprise** 802.1X (EAP-TLS ou PEAP) | VLAN salariés, accès LAN selon matrice de flux |
| IoT | **WPA2-PSK long et unique**, si possible WPA3 | **VLAN IoT isolé** : seul flux autorisé = vers le serveur de supervision (ex : MQTT 8883), pas d’Internet, pas de LAN |
| Visiteurs | portail captif, **isolation des clients** | VLAN invité → **Internet seulement** (80/443/53), aucune règle vers le LAN |
Justification : le PSK IoT est un point faible → on **limite ce qu’il peut atteindre** (segmentation, moindre privilège).`,4],
[3,'Wi-Fi invités : sous-réseau + DHCP + règles','',R`Le Wi-Fi invités d’un hall d’exposition doit accueillir jusqu’à **400** appareils simultanés, qui restent en moyenne 2 h.
**Q.** a) Choisir un sous-réseau privé et son masque. b) Proposer une durée de bail DHCP et justifier. c) Écrire les règles pfSense (interface INVITES) en liste blanche.`,R`\(2^{n} - 2 \geq 400\) (+ passerelle).`,R`\(2^{9} - 2 = 510\).`,R`a) 400 + 1 (passerelle) → 9 bits → **/23** (510 hôtes), ex : **10.30.0.0/23** (10.30.0.1 → 10.30.1.254).
b) Bail **court (1 à 2 h)** : les visiteurs partent, les adresses doivent être **libérées vite** pour les nouveaux (avec un bail de 8 jours, l’étendue serait épuisée).
c) Règles (ordre) :
| N° | Action | Source | Destination | Port |
|---|---|---|---|---|
| 1 | Pass | INVITES net | pfSense (DNS) | 53 TCP/UDP |
| 2 | Block | INVITES net | réseaux privés (RFC 1918) | any |
| 3 | Pass | INVITES net | any (WAN) | 80, 443 TCP |
| 4 | Block (défaut) | any | any | any |
La règle 2 **avant** la 3 empêche d’atteindre le LAN par le 443.`,5]
]});
