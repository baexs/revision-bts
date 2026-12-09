/* ===================== SUJETS BLANCS 3 et 4 ===================== */
REV.blancs.push({
id:3,color:'#fb923c',
title:'Laiterie BioLait — Supervision d’une ligne de conditionnement',
pitch:'Modbus TCP / RTU, ASA et segmentation IT/OT, Wireshark, C++ et masques de bits, débitmètre, filtres, 4-20 mA, SQL de production.',
ctx:R`La coopérative **BioLait** modernise sa ligne de conditionnement de lait en bouteilles d’1 L. La ligne comprend une **remplisseuse**, une **boucheuse** et une **étiqueteuse**, pilotées chacune par un **automate** (API) communiquant en **Modbus TCP**. Huit **variateurs** de pompes plus anciens sont sur un bus **RS485 / Modbus RTU**, raccordé au réseau par une **passerelle Modbus TCP ↔ RTU**.
Un **serveur de supervision (SCADA)** interroge les automates et enregistre la production dans une base de données. Un **pare-feu Cisco ASA** sépare le **réseau de gestion (IT)** du **réseau industriel (OT)** et d’une **DMZ** où se trouve le serveur d’historisation consulté par les responsables qualité.
Vous êtes technicien(ne) chargé(e) de l’intégration.`,
docOrder:['res','mb','var','mes'],
docs:{
res:['DT1 — Zones réseau et pare-feu ASA',R`| Zone | Interface ASA | security-level | Réseau |
|---|---|---|---|
| IT (bureaux) | inside | 100 | 192.168.1.0/24 |
| OT (ligne) | ot | 80 | 10.20.0.0/26 |
| DMZ (historisation) | dmz | 50 | 172.30.0.0/28 |
| Internet | outside | 0 | 203.0.113.8/29 |
Équipements OT : SCADA **10.20.0.10**, automates **10.20.0.21 / .22 / .23**, passerelle Modbus **10.20.0.30**. Serveur d’historisation (MariaDB, port 3306) : **172.30.0.5**. Le switch OT est relié à l’ASA par un **trunk** (VLAN 20 = OT, VLAN 30 = caméras qualité).`],
mb:['DT2 — Table Modbus de la remplisseuse (esclave Unit ID 1)',R`| Adresse | Type | Contenu |
|---|---|---|
| 00001 | coil | marche (1) / arrêt (0) |
| 30001 | input | compteur de bouteilles (mot de poids fort) |
| 30002 | input | compteur de bouteilles (mot de poids faible) |
| 30003 | input | **mot d’état** (voir ci-dessous) |
| 40001 | holding | consigne de cadence (bouteilles/min) |
**Mot d’état 30003** : bit 0 = prêt ; bit 1 = en marche ; bit 2 = manque bouteilles ; bit 3 = défaut surchauffe pompe ; bit 4 = défaut surintensité ; bits 8 à 15 = **code du dernier défaut**.`],
var:['DT3 — Variateurs de pompes (Modbus RTU)',R`Bus RS485, **19 200 bit/s, 8E1**, adresses **1 à 8** réglées par interrupteurs DIP (interrupteur 1 = bit 0). Registre **40001** = consigne de vitesse en tr/min (écriture fonction 06). Temps de réponse d’un variateur : **3 ms**. Silence inter-trames : **3,5 caractères**.`],
mes:['DT4 — Mesures physiques de la remplisseuse',R`- **Débitmètre** à impulsions : **120 impulsions par litre** ; la carte de comptage accepte au plus 1 kHz. Entrée filtrée par un **RC passe-bas** (R = 10 kΩ, C = 10 nF) contre les parasites des variateurs (≈ 50 kHz).
- **Capteur de pression** de la cuve : 4-20 mA pour **0 à 10 bar**.
- **Pompe doseuse** de nettoyage pilotée en **PWM 0/24 V**.`]
},
parts:{1:'Partie A — Modélisation',5:'Partie B — Réseau industriel et sécurité',13:'Partie C — Communication et programmation',20:'Partie D — Données de production',24:'Partie E — Physique et instrumentation'},
q:[
['uml',2,'Déploiement de la ligne','@res',R`**Q1.** Décrire le diagramme de déploiement : nœuds, artefacts principaux, liens avec protocoles et cardinalités (SCADA, automates, passerelle, variateurs, serveur d’historisation).`,R`Un SCADA, 3 automates, 1 passerelle, 8 variateurs.`,R`Écrire le protocole sur chaque lien.`,R`| Lien | Cardinalités | Support / protocole |
|---|---|---|
| SCADA — Automate | 1 — 3 | Ethernet, **Modbus TCP** (502) |
| SCADA — Passerelle | 1 — 1 | Ethernet, Modbus TCP |
| Passerelle — Variateur | 1 — 1..8 | **RS485, Modbus RTU** |
| SCADA — Historisation | 1 — 1 | Ethernet, MySQL (3306) via l’ASA |
Artefacts : logiciel SCADA (sur le serveur), base MariaDB (sur l’historisation), programmes automates.`,3],
['uml',3,'Séquence de supervision','',R`**Q2.** Le SCADA interroge en boucle les 3 automates (lecture du mot d’état). **Si** un bit de défaut est à 1, il enregistre une alarme dans la base ; **en plus**, **seulement si** c’est un défaut de surintensité, il envoie un e-mail à la maintenance. Écrire la séquence.`,R`loop contenant opt contenant opt (ou alt).`,R`Deux conditions imbriquées.`,R`~~~uml
loop [toutes les 2 s, pour chaque automate]
  SCADA -> Automate : lire(30003)
  Automate --> SCADA : motEtat
  opt [bit 3 ou bit 4 = 1]
    SCADA -> BDD : INSERT alarme
    opt [bit 4 = 1 (surintensité)]
      SCADA -> Messagerie : envoyerMail(maintenance)
    end
  end
end
~~~`,4],
['uml',2,'Classes d’actionneurs','',R`**Q3.** Une **Vanne** et une **Pompe** sont des **Actionneurs** : tous ont un repère (texte) et une méthode [[arreter()]]. La vanne a une ouverture (0-100 %), la pompe une vitesse (tr/min). Proposer le diagramme de classes.`,R`Classe mère + deux filles.`,R`Triangle côté Actionneur.`,R`~~~uml
class Actionneur {
  # repere : string
  + arreter() : void
}
class Vanne {
  - ouverture : int
  + setOuverture(pct : int) : void
}
class Pompe {
  - vitesse : int
  + setVitesse(v : int) : void
}
Vanne --|> Actionneur
Pompe --|> Actionneur
~~~`,2],
['uml',1,'Exigence et composant','@mes',R`**Q4.** Exigence id=4.2 : « Le volume de chaque bouteille est contrôlé à ±5 mL ». Quel composant la **satisfait** ? Proposer le cas de test qui la **vérifie**.`,R`Qui mesure le volume ?`,R`satisfy / verify.`,R`- **«satisfy»** : le **débitmètre** (et le programme de comptage) réalise la mesure du volume.
- **«verify»** : peser 50 bouteilles remplies (densité connue) et vérifier que **100 %** sont à 1000 ± 5 mL.`,1],
['ip',1,'Adresses du réseau OT','@res',R`**Q5.** Pour 10.20.0.0/26 : nombre d’hôtes, plage, broadcast. Les adresses des équipements OT sont-elles valides ?`,R`/26 → 6 bits.`,R`Plage .1 → .62.`,R`\(2^{6} - 2\) = **62** hôtes ; plage **10.20.0.1 → 10.20.0.62** ; broadcast **10.20.0.63**. Les adresses .10, .21-.23, .30 sont **dans la plage** → valides.`,1],
['secu',2,'Flux autorisés par défaut sur l’ASA','@res',R`**Q6.** Sans aucune ACL, dire si ces flux sont autorisés : a) poste IT → SCADA ; b) SCADA → historisation DMZ ; c) historisation → SCADA ; d) Internet → historisation. Que pensez-vous du flux a ?`,R`Haut → bas : autorisé ; bas → haut : refusé.`,R`IT 100, OT 80, DMZ 50, outside 0.`,R`a) 100 → 80 : **autorisé** · b) 80 → 50 : **autorisé** · c) 50 → 80 : **refusé** · d) 0 → 50 : **refusé**.
Le flux a est **dangereux** : n’importe quel poste bureautique (phishing…) pourrait joindre les automates → il faut une **ACL restrictive** sur inside (seuls quelques postes d’ingénierie, ports utiles).`,3],
['secu',3,'ACL pour l’historisation','@res',R`**Q7.** Écrire la configuration ASA qui : autorise **uniquement** le SCADA à écrire dans la base de l’historisation (TCP 3306) ; autorise le réseau IT à consulter l’interface web de l’historisation (HTTPS) ; interdit tout autre flux depuis l’OT.`,R`Une ACL appliquée en entrée sur l’interface ot ; une sur inside.`,R`access-list … extended permit tcp host … host … eq 3306.`,R`~~~cisco
access-list OT_IN extended permit tcp host 10.20.0.10 host 172.30.0.5 eq 3306
access-list OT_IN extended deny ip any any
access-group OT_IN in interface ot
access-list IT_IN extended permit tcp 192.168.1.0 255.255.255.0 host 172.30.0.5 eq 443
access-list IT_IN extended deny ip any 10.20.0.0 255.255.255.192
access-group IT_IN in interface inside
~~~
(Sur l’ASA, les masques s’écrivent en **décimal**. Penser à autoriser aussi les autres sorties utiles de l’IT, ex : Internet.)`,5],
['proto',3,'Écriture suspecte dans Wireshark','@mb',R`**Q8.** Capture sur le switch OT :
~~~text
192.168.1.57:51002 → 10.20.0.21:502  Modbus/TCP  Query: Trans 12; Unit 1; Func 5: Write Single Coil  Ref 0  Value 0x0000
10.20.0.21:502 → 192.168.1.57:51002  Modbus/TCP  Response: Trans 12; Unit 1; Func 5: Write Single Coil
~~~
a) Que s’est-il passé ? b) Pourquoi Modbus est-il vulnérable ? c) Deux mesures.`,R`Coil 00001 = marche/arrêt ; valeur 0x0000 = OFF.`,R`Modbus n’a ni authentification ni chiffrement.`,R`a) Un **poste bureautique (192.168.1.57)** a envoyé une **écriture du coil 00001 à 0** → il a **arrêté la remplisseuse**, et l’automate a **accepté** (réponse en écho).
b) **Modbus n’a ni authentification ni chiffrement** : tout équipement qui atteint le port 502 peut lire et **écrire**.
c) **ACL ASA** : seul le SCADA (et un poste d’ingénierie identifié) peut joindre le port 502 ; **segmentation** stricte IT/OT, journalisation et sonde de détection (IDS industriel) ; à terme **Modbus/TCP Security** (TLS).`,5],
['proto',2,'Trunk vers l’ASA','@res',R`**Q9.** Écrire la configuration du port **g0/24** du switch OT relié à l’ASA (VLAN 20 et 30) et d’un port **fa0/5** où est branché l’automate 10.20.0.21.`,R`trunk + allowed vlan ; access + vlan 20.`,R`switchport mode …`,R`~~~cisco
interface g0/24
 switchport mode trunk
 switchport trunk allowed vlan 20,30
interface fa0/5
 switchport mode access
 switchport access vlan 20
~~~`,2],
['proto',2,'Le NAT protège-t-il l’OT ?','',R`**Q10.** Un collègue affirme : « Les automates ont des adresses privées derrière le NAT, ils sont donc inaccessibles depuis Internet, pas besoin de pare-feu. » Nuancer.`,R`NAT ≠ filtrage.`,R`Attaques venant de l’intérieur, redirections de ports.`,R`Le PAT empêche les connexions **entrantes non sollicitées** tant qu’aucune **redirection de port** n’existe, mais : 1) une **machine interne compromise** (poste IT, clé USB, phishing) peut attaquer les automates **de l’intérieur** ; 2) une redirection de port ou un accès de télémaintenance mal configuré les expose ; 3) le NAT ne **filtre pas** les flux sortants. Le NAT **n’est pas un pare-feu** : il faut une **segmentation** et des **règles explicites**.`,2],
['ip',3,'Routage sur un switch de niveau 3','@res',R`**Q11.** L’ASA est remplacé côté OT par un switch L3 qui route entre VLAN 20 (10.20.0.62) et VLAN 30 (10.20.0.126/26 → réseau 10.20.0.64/26), et rejoint l’ASA par un lien 10.99.0.0/30 (switch .2, ASA .1). Écrire sa table de routage.`,R`Deux réseaux connectés pour les VLAN, un pour le lien, une route par défaut.`,R`Passerelle par défaut = 10.99.0.1.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 10.20.0.0 | /26 | Connected | Vlan20 (10.20.0.62) |
| 10.20.0.64 | /26 | Connected | Vlan30 (10.20.0.126) |
| 10.99.0.0 | /30 | Connected | 10.99.0.2 |
| 0.0.0.0 | /0 | **10.99.0.1** (ASA) | 10.99.0.2 |`,4],
['secu',2,'Sauvegarde des programmes automates','',R`**Q12.** Les programmes des automates n’existent que dans les automates et sur le portable de l’intégrateur. Proposer une politique de sauvegarde (règle 3-2-1-1-0) et préciser l’intérêt d’une copie hors ligne.`,R`3 copies, 2 supports, 1 hors site, 1 hors ligne, 0 erreur.`,R`Rançongiciels.`,R`- Après chaque modification : export des programmes vers le **serveur de fichiers** (copie 2), réplication vers un **stockage hors site/cloud** (copie 3), **clé ou disque déconnecté** mis au coffre (hors ligne).
- **Tests** : rechargement d’un programme sur un automate de test (0 erreur).
- Hors ligne : un **rançongiciel** ne peut ni chiffrer ni effacer cette copie → redémarrage de la ligne possible {{cours:CIEL1-U5-ServInf-03}}.`,2],
['bus',3,'Requête Modbus TCP','@mb',R`**Q13.** Écrire en hexadécimal la requête Modbus TCP complète (MBAP + PDU) par laquelle le SCADA lit les **3 input registers** 30001 à 30003 de la remplisseuse, avec l’identifiant de transaction **0x0007**.`,R`MBAP : transaction, protocole 0, longueur, unit ID.`,R`PDU = 04 00 00 00 03 (5 octets) → longueur = 6.`,R`[[00 07 00 00 00 06 01 04 00 00 00 03]]
- 00 07 transaction ; 00 00 protocole Modbus ; 00 06 = 6 octets suivent (unit ID + PDU) ; 01 unit ID ; 04 lire input registers ; 00 00 départ (30001) ; 00 03 trois registres. **Pas de CRC** en TCP.`,3],
['bus',2,'Commande d’un variateur','@var',R`**Q14.** Écrire (sans CRC) la trame Modbus RTU qui règle le variateur **5** à **1500 tr/min**.`,R`Fonction 06, registre 40001 → offset 0.`,R`1500 = 0x05DC.`,R`[[05 06 00 00 05 DC]] + CRC — \(1500 = 5 \times 256 + 220\) = **0x05DC**.`,2],
['bus',3,'Temps de cycle du bus RS485','@var',R`**Q15.** Calculer le temps nécessaire pour envoyer une consigne (trame de 8 octets, réponse en écho de 8 octets) aux **8 variateurs** successivement.`,R`8E1 → 11 bits ; durée caractère à 19 200 bit/s.`,R`Requête + silence + 3 ms + réponse + silence.`,R`Caractère = 11 / 19 200 ≈ **0,573 ms** ; silence 3,5 car. ≈ **2,0 ms**.
Par variateur : \(8 \times 0{,}573 (4{,}58) + 2{,}0 + 3 + 8 \times 0{,}573 (4{,}58) + 2{,}0\) ≈ **16,2 ms**.
Pour 8 variateurs : ≈ **130 ms**.`,4],
['bus',1,'Adresse par interrupteurs DIP','@var',R`**Q16.** Positionner les interrupteurs DIP du variateur pour l’adresse **6**, puis pour l’adresse **22**.`,R`Interrupteur 1 = bit 0.`,R`6 = 110 ; 22 = 10110.`,R`- 6 = **0000 0110** → interrupteurs **2 et 3** sur ON.
- 22 = **0001 0110** → interrupteurs **2, 3 et 5** sur ON.`,1],
['prog',3,'Décoder le mot d’état','@mb',R`**Q17.** Le mot d’état vaut **0x2A19**. a) Décoder l’état de la remplisseuse et le code de défaut. b) Écrire en C++ les instructions qui extraient le code défaut et testent les défauts.`,R`Octet faible 0x19 = 0001 1001 ; octet fort 0x2A.`,R`(mot >> 8) & 0xFF ; mot & (1 << 3).`,R`a) 0x19 = **0001 1001** → bit 0 **prêt** = 1 ; bit 1 marche = 0 (**arrêtée**) ; bit 2 = 0 ; bit 3 **surchauffe** = 1 ; bit 4 **surintensité** = 1. Code défaut = 0x2A = **42**.
b)
~~~cpp
uint16_t mot = 0x2A19;
uint8_t code = (mot >> 8) & 0xFF;              // 42
bool surchauffe   = mot & (1 << 3);           // true
bool surintensite = (mot >> 4) & 1;           // true
bool enMarche     = mot & (1 << 1);           // false
~~~`,5],
['prog',3,'Classe Vanne en C++','',R`**Q18.** Écrire la classe [[Vanne]] (héritant de [[Actionneur]] qui possède un constructeur [[Actionneur(std::string repere)]] et une méthode virtuelle [[arreter()]]) : attribut privé [[ouverture]] ; mutateur qui **borne** entre 0 et 100 ; redéfinition de [[arreter()]] qui ferme la vanne.`,R`class Vanne : public Actionneur ; appel du constructeur parent.`,R`override.`,R`~~~cpp
class Vanne : public Actionneur {
  private:
    int ouverture;                        // en %
  public:
    Vanne(std::string repere) : Actionneur(repere), ouverture(0) {}
    void setOuverture(int pct) {
        if (pct < 0) pct = 0;
        if (pct > 100) pct = 100;
        ouverture = pct;
    }
    int getOuverture() const { return ouverture; }
    void arreter() override { setOuverture(0); }   // arrêter = fermer
};
~~~`,4],
['prog',2,'Compteur sur deux registres','@mb',R`**Q19.** Le compteur de bouteilles est sur 32 bits réparti dans 30001 (poids fort) et 30002 (poids faible). Lecture : 30001 = **0x0001**, 30002 = **0x86A0**. a) Valeur du compteur ? b) Écrire l’expression Python qui la calcule.`,R`fort × 65 536 + faible.`,R`0x86A0 = 34 464.`,R`a) \(1 \times 65\,536 + 0\)x86A0 (34 464) = **100 000** bouteilles.
b) [[compteur = (fort << 16) | faible]]`,2],
['sql',2,'Table de production','',R`**Q20.** Écrire la requête de création de la table **Lot** : numéro de lot (texte de 12 caractères, clé), date et heure de début, nombre de bouteilles, volume moyen en mL (une décimale), référence de la ligne (clé étrangère vers **Ligne(idLigne)**).`,R`CHAR/VARCHAR(12), DATETIME, INT, DECIMAL(5,1).`,R`FOREIGN KEY … REFERENCES Ligne(idLigne).`,R`~~~sql
CREATE TABLE Lot (
  numLot VARCHAR(12) PRIMARY KEY,
  debut DATETIME NOT NULL,
  nbBouteilles INT,
  volumeMoyen DECIMAL(5,1),
  idLigne INT NOT NULL,
  FOREIGN KEY (idLigne) REFERENCES Ligne(idLigne)
);
~~~`,3],
['sql',3,'Production journalière','',R`**Q21.** Afficher pour **chaque jour** de décembre 2026 le **nombre total de bouteilles** et le **volume moyen** des lots, uniquement pour les jours où l’on a produit **plus de 50 000 bouteilles**.`,R`GROUP BY DATE(debut), HAVING SUM(...).`,R`WHERE avant GROUP BY, HAVING après.`,R`~~~sql
SELECT DATE(debut) AS jour,
       SUM(nbBouteilles) AS total,
       AVG(volumeMoyen) AS volMoyen
FROM Lot
WHERE debut >= '2026-12-01' AND debut < '2027-01-01'
GROUP BY DATE(debut)
HAVING SUM(nbBouteilles) > 50000
ORDER BY jour;
~~~`,4],
['web',2,'API du MES','',R`**Q22.** Le logiciel qualité interroge [[GET https://mes.biolait.local/api/lots?date=2026-12-09]] et reçoit :
~~~json
[{"numLot": "L2612090001", "nb": 18000, "rejets": 54},
 {"numLot": "L2612090002", "nb": 21000, "rejets": 210}]
~~~
a) Taux de rejet de chaque lot ? b) Écrire la boucle Python qui affiche les lots dont le taux dépasse 0,5 %.`,R`rejets / nb × 100.`,R`for lot in data: …`,R`a) Lot 1 : 54 / 18 000 = **0,3 %** ; lot 2 : 210 / 21 000 = **1,0 %**.
b)
~~~python
for lot in data:
    taux = lot["rejets"] / lot["nb"] * 100
    if taux > 0.5:
        print(lot["numLot"], round(taux, 2), "%")
~~~
→ affiche **L2612090002 1.0 %**.`,3],
['web',1,'Méthodes et codes','',R`**Q23.** Associer : créer un lot · lire un lot · corriger le nombre de rejets d’un lot · supprimer un lot de test → méthode HTTP et code de succès.`,R`CRUD.`,R`POST 201, GET 200, PATCH 200, DELETE 204.`,R`Créer : **POST /lots → 201** · Lire : **GET /lots/{num} → 200** · Corriger : **PATCH /lots/{num} → 200** · Supprimer : **DELETE /lots/{num} → 204**.`,1],
['phys',1,'Débit de remplissage','@mes',R`**Q24.** a) Combien d’impulsions pour remplir une bouteille d’1 L ? b) La fréquence des impulsions vaut **200 Hz** : débit en L/s et en L/min ?`,R`\(K = 120\) impulsions par litre.`,R`\(Q = f / K\).`,R`a) **120 impulsions**.
b) \(Q = 200 / 120\) ≈ **1,67 L/s** = **100 L/min**.`,1],
['phys',3,'Filtre anti-parasites','@mes',R`**Q25.** a) Calculer la fréquence de coupure du filtre RC. b) Atténuation (en dB) d’un parasite à **50 kHz** ? c) Le signal utile (≤ 300 Hz, voir Q24) est-il affecté ?`,R`\(f_c = \dfrac{1}{2\pi RC}\) ; |T| = \(1/\sqrt{1 + (f/f_c)^{2}}\).`,R`\(2\pi \times 10^{4} \times 10^{-8} \approx 6{,}28\cdot 10^{-4}\).`,R`a) \(f_c = 1 / (2\pi \times 10\,000 \times 10\cdot 10^{-9})\) ≈ **1592 Hz**.
b) \(f/f_c \approx 31{,}4\) → |T| ≈ \(1/31{,}4 \approx 0{,}0318\) → G ≈ **−30 dB** (parasite divisé par ≈ 31 en tension).
c) À 300 Hz : \(f/f_c \approx 0{,}19\) → |T| ≈ 0,983 → **−0,15 dB** : **pas affecté**.`,4],
['phys',2,'Capteur de pression','@mes',R`**Q26.** Le capteur de pression délivre **15,2 mA**. Quelle pression ? Quel courant correspond à **2,5 bar** ?`,R`\(P = (I - 4)/16 \times 10\).`,R`Inverse : \(I = 4 + P/10 \times 16\).`,R`\(P = (15{,}2 - 4) / 16 \times 10 = 11{,}2/16 \times 10\) = **7 bar**.
2,5 bar → \(I = 4 + 0{,}25 \times 16\) = **8 mA**.`,2],
['phys',2,'Pompe doseuse en PWM','@mes',R`**Q27.** La pompe doseuse (24 V) est commandée avec un rapport cyclique de **40 %**. Calculer la tension moyenne et la tension efficace.`,R`\(V_{\text{moy}} = \alpha\cdot V\) ; \(V_{\text{eff}} = V\cdot \sqrt{\alpha}\).`,R`\(\sqrt{0{,}4} \approx 0{,}632\).`,R`\(V_{\text{moy}} = 0{,}4 \times 24\) = **9,6 V** ; \(V_{\text{eff}} = 24 \times \sqrt{0{,}4}\) ≈ **15,2 V**.`,2]
]});

REV.blancs.push({
id:4,color:'#34d399',
title:'Domaine skiable Les Crêtes — Remontées connectées et forfaits mains libres',
pitch:'LoRa et bilan de liaison, anémomètre, IPv6, VLAN, iptables, TLS 1.3 PSK, WebSocket, JWT, SQL des passages, UML, Python et tests.',
ctx:R`Le domaine skiable **Les Crêtes** (12 remontées mécaniques) modernise son exploitation :
- des **stations météo LoRa** au sommet des pylônes mesurent le **vent** (anémomètre à impulsions) et la **température** ; au-delà de **72 km/h** de vent, le télésiège doit être **fermé** ;
- les skieurs passent des **portiques** équipés de lecteurs RFID qui lisent leur **forfait mains libres** ;
- une **API REST** alimente l’application mobile (achat de forfaits, état des pistes en temps réel par **WebSocket**) et les écrans des gares.
Vous êtes technicien(ne) au service informatique du domaine.`,
docOrder:['res','lora','bdd','api'],
docs:{
res:['DT1 — Réseau du domaine',R`| VLAN | Usage | Réseau |
|---|---|---|
| 10 | Billetterie / administratif | 10.1.10.0/24 |
| 20 | Portiques RFID (40 portiques + 12 contrôleurs) | à définir |
| 30 | Wi-Fi public des restaurants d’altitude | 10.1.30.0/23 |
| 40 | Serveurs | 10.1.40.0/28 |
- Le serveur **API** (Linux, iptables) : **10.1.40.5**, interface **ens18**. Il reçoit aussi les trames de la **passerelle LoRa** (10.1.40.9) sur le port **UDP 1700**.
- Site public : **www.lescretes.fr**, IPv4 **185.20.3.10**, IPv6 **2001:0db8:0c12:0000:0000:0000:0000:000a**.`],
lora:['DT2 — Station météo LoRa',R`- Émetteur LoRa **868 MHz**, **14 dBm**, antenne **2 dBi**. Passerelle au sommet de la gare de départ, antenne **6 dBi**, à **8 km**. Sensibilité de la passerelle : **−130 dBm** (SF10).
- **Anémomètre** : 1 impulsion par seconde (1 Hz) = **2,4 km/h** de vent.
- **Girouette** : potentiomètre 0-3,3 V (0 à 360°) lu par un CAN **12 bits**, Vref = 3,3 V.
- **Trame utile** (5 octets, big-endian) : vent sur 2 octets (0,1 km/h) | température sur 2 octets **signés** (0,1 °C) | batterie sur 1 octet (%).`],
bdd:['DT3 — Base « remontees »',R`~~~text
Remontee (idRem PK INT, nom VARCHAR(30), type VARCHAR(15), etat VARCHAR(10))
Portique (idPortique PK INT, #idRem FK → Remontee)
Forfait (uid PK VARCHAR(24), type VARCHAR(15), dateDebut DATE, dateFin DATE, prix DECIMAL(6,2))
Passage (idPassage PK INT AUTO_INCREMENT, horodatage DATETIME, #uid FK → Forfait, #idPortique FK → Portique)
~~~`],
api:['DT4 — API et application mobile',R`- [[POST /auth]] → JWT valable 1 h ; [[POST /forfaits]] (achat) ; [[GET /remontees]] ; WebSocket [[wss://api.lescretes.fr/live]] (messages [[{"rem": 4, "etat": "ferme", "vent": 75.2}]]).
- Les écrans des gares utilisent une **clé API** en lecture seule.
- Les connexions de l’application au serveur passent en **TLS 1.3** ; l’application se reconnecte souvent (tunnels, zones blanches).`]
},
parts:{1:'Partie A — Analyse UML',5:'Partie B — Réseau et sécurité',13:'Partie C — Capteurs, liaison radio et physique',19:'Partie D — Données et API',25:'Partie E — Programmation'},
q:[
['uml',2,'Cas d’utilisation du portique','',R`**Q1.** « Pour **passer le portique**, le système **vérifie toujours** la validité du forfait. **Si** le forfait est expiré, le skieur **peut** le recharger en ligne depuis l’appli. Le **perchman** peut **forcer l’ouverture**. Un **moniteur** de ski est un skieur qui peut en plus **faire passer son groupe**. » Écrire le diagramme.`,R`include, extend, héritage, acteurs.`,R`Le triangle est côté Skieur.`,R`~~~uml
Skieur -- (Passer le portique)
(Passer le portique) ..> (Vérifier le forfait) : <<include>>
(Recharger en ligne) ..> (Passer le portique) : <<extend>>
Perchman -- (Forcer l'ouverture)
Moniteur --|> Skieur
Moniteur -- (Faire passer son groupe)
~~~`,3],
['uml',3,'Séquence d’un passage','',R`**Q2.** Le lecteur lit l’UID, demande au contrôleur [[verifier(uid)]] ; le contrôleur interroge la base. Trois cas : forfait **valide** → ouverture du tourniquet ; **expiré** → message « recharger » ; **inconnu** → LED rouge. Le lecteur **recommence** tant que le portique est en service. Écrire la séquence.`,R`Un loop contenant un alt à trois compartiments.`,R`alt [valide] / [expiré] / [else].`,R`~~~uml
loop [portique en service]
  Lecteur -> Controleur : verifier(uid)
  Controleur -> BDD : SELECT ... WHERE uid = ?
  BDD --> Controleur : forfait
  alt [forfait valide]
    Controleur -> Tourniquet : ouvrir()
  else [forfait expiré]
    Controleur -> Lecteur : afficher("recharger")
  else [inconnu]
    Controleur -> Lecteur : ledRouge()
  end
end
~~~`,4],
['uml',2,'Déploiement LoRa','@res',R`**Q3.** Compléter le déploiement : 12 stations météo, 1 passerelle LoRa, 1 serveur API. Cardinalités, supports et protocoles.`,R`Radio entre stations et passerelle, IP ensuite.`,R`UDP 1700 entre passerelle et serveur.`,R`| Lien | Cardinalités | Support / protocole |
|---|---|---|
| Station — Passerelle | 1..12 — 1 | radio **LoRa 868 MHz** |
| Passerelle — Serveur API | 1 — 1 | Ethernet, IP, **UDP 1700** |
| Serveur — Application mobile | 1 — 0..* | Internet, **HTTPS / WSS** |`,2],
['uml',3,'Classes de forfaits','@bdd',R`**Q4.** Un **Forfait** (uid, prix, dateDebut) a une méthode [[estValide(date)]]. Le **ForfaitJournee** est valable un jour ; le **ForfaitSaison** jusqu’à une date de fin et porte une photo. Proposer le diagramme de classes et dire où [[estValide]] est redéfinie.`,R`Une mère, deux filles, polymorphisme.`,R`Chaque type calcule sa validité différemment.`,R`~~~uml
class Forfait {
  # uid : string
  # prix : float
  # dateDebut : date
  + estValide(d : date) : bool
}
class ForfaitJournee {
  + estValide(d : date) : bool     ' d == dateDebut
}
class ForfaitSaison {
  - dateFin : date
  - photo : string
  + estValide(d : date) : bool     ' dateDebut <= d <= dateFin
}
ForfaitJournee --|> Forfait
ForfaitSaison --|> Forfait
~~~
[[estValide]] est **redéfinie** dans chaque fille (polymorphisme) : le contrôleur appelle la même méthode quel que soit le type de forfait.`,4],
['proto',1,'IPv6 du site public','@res',R`**Q5.** Écrire l’adresse IPv6 du site sous forme compressée. Quel enregistrement DNS faut-il créer ?`,R`Zéros en tête puis :: une seule fois.`,R`AAAA.`,R`[[2001:db8:c12::a]] ; enregistrement **AAAA** : [[www IN AAAA 2001:db8:c12::a]] (en plus du A 185.20.3.10).`,1],
['ip',1,'Sous-réseau des portiques','@res',R`**Q6.** Proposer pour le VLAN 20 le plus petit sous-réseau de **10.1.20.0** adapté (portiques + contrôleurs + passerelle).`,R`40 + 12 + 1.`,R`\(2^{6} - 2 = 62\).`,R`Besoin : 40 + 12 + 1 = **53** → 6 bits → **10.1.20.0/26** (255.255.255.192), plage .1 → .62, broadcast .63, passerelle par ex. **.62**.`,1],
['ip',3,'Table de routage du routeur central','@res',R`**Q7.** Le routeur central a une sous-interface dans chaque VLAN (dernière adresse utilisable) et une interface vers le FAI **185.20.3.1/29** (routeur = .2). Écrire sa table.`,R`/23 : dernière adresse utilisable 10.1.31.254 ; /28 : .14.`,R`5 réseaux connectés + défaut.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 10.1.10.0 | /24 | Connected | 10.1.10.254 |
| 10.1.20.0 | /26 | Connected | 10.1.20.62 |
| 10.1.30.0 | /23 | Connected | 10.1.31.254 |
| 10.1.40.0 | /28 | Connected | 10.1.40.14 |
| 185.20.3.0 | /29 | Connected | 185.20.3.2 |
| 0.0.0.0 | /0 | 185.20.3.1 | 185.20.3.2 |
> Piège : le VLAN 30 en /23 s’étend sur **10.1.30.0 → 10.1.31.255**.`,4],
['proto',2,'Pourquoi ces VLAN ?','@res',R`**Q8.** Justifier la séparation en 4 VLAN, en particulier pour le Wi-Fi public.`,R`Sécurité, broadcast, filtrage entre zones.`,R`Le public ne doit jamais atteindre billetterie ni portiques.`,R`- **Sécurité** : le **Wi-Fi public** (n’importe qui) est isolé ; le routeur/pare-feu n’autorise que **Internet** depuis ce VLAN → impossible d’atteindre la billetterie (paiements) ou les portiques.
- **Portiques** et **serveurs** : flux limités à ceux de la matrice (contrôleurs ↔ API).
- **Domaines de broadcast** plus petits, adressage lisible, QoS possible.`,2],
['secu',3,'Pare-feu du serveur API','@res',R`**Q9.** Écrire les règles iptables du **serveur API** : HTTPS (443) depuis partout ; trames de la passerelle LoRa (UDP 1700) **uniquement** depuis 10.1.40.9 ; SSH uniquement depuis le VLAN 10 ; politique par défaut restrictive.`,R`Le serveur est la destination : INPUT.`,R`-p udp --dport 1700 -s 10.1.40.9.`,R`~~~bash
iptables -P INPUT DROP
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -i ens18 -p tcp --dport 443 -j ACCEPT
iptables -A INPUT -i ens18 -p udp -s 10.1.40.9 --dport 1700 -j ACCEPT
iptables -A INPUT -i ens18 -p tcp -s 10.1.10.0/24 --dport 22 -j ACCEPT
~~~
Chaîne **INPUT** : les paquets sont **destinés au serveur** lui-même.`,4],
['secu',3,'TLS 1.3 et reconnexions de l’appli','@api',R`**Q10.** Capture d’une reconnexion de l’application :
~~~text
Client Hello : supported_versions (TLS 1.3), psk_key_exchange_modes (psk_dhe_ke),
               key_share (x25519), early_data, pre_shared_key (identité = ticket)
Server Hello : supported_versions (TLS 1.3), Cipher Suite TLS_CHACHA20_POLY1305_SHA256 (0x1303),
               key_share (x25519), pre_shared_key (Selected Identity: 0)
~~~
a) Démontrer TLS 1.3 avec PSK. b) Que signifie l’extension early_data ? Intérêt et risque pour l’appli ?`,R`supported_versions et pre_shared_key du Server Hello.`,R`early_data = 0-RTT.`,R`a) **supported_versions = TLS 1.3** dans le **Server Hello** ; suite **0x1303** propre à TLS 1.3 ; le serveur **accepte** la PSK (**pre_shared_key, Selected Identity: 0**) → **reprise de session**. key_share des deux côtés + psk_dhe_ke → confidentialité persistante.
b) **early_data = 0-RTT** : le client envoie des données **dès son premier message**, chiffrées avec la PSK → reconnexion **instantanée** (utile en montagne). Risque : ces données peuvent être **rejouées** par un attaquant → les limiter à des requêtes **sans effet** (GET de l’état des pistes), **jamais** un achat de forfait.`,5],
['secu',2,'Clé API ou token ?','@api',R`**Q11.** Pourquoi les écrans des gares utilisent-ils une **clé API en lecture seule**, alors que l’application mobile utilise un **JWT** par utilisateur ?`,R`Qui est identifié ?`,R`Application vs personne.`,R`- Écrans : ce sont des **applications** sans utilisateur ; une **clé API** identifie l’équipement, **en lecture seule** pour limiter les dégâts si elle fuit.
- Appli mobile : chaque **skieur** s’authentifie et reçoit un **token** à **durée limitée** (1 h) portant son identité → droits individuels (ses forfaits, ses achats), révocable, pas de secret commun dans l’appli.`,2],
['proto',1,'PAT du Wi-Fi public','',R`**Q12.** Les 400 appareils du Wi-Fi public sortent sur Internet avec une seule adresse publique. Quel mécanisme ? Comment le routeur sait-il à qui renvoyer chaque réponse ?`,R`NAT avec ports.`,R`Table de traduction.`,R`**PAT** (NAT overload) : chaque connexion reçoit un **port public différent** ; le routeur garde une **table de traduction** (IP privée:port ↔ IP publique:port) et renvoie la réponse à la bonne machine.`,1],
['phys',3,'Bilan de liaison LoRa','@lora',R`**Q13.** Calculer les pertes en espace libre \((\text{FSPL} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44)\), la puissance reçue et la marge. Conclure.`,R`\(20\log(8) \approx 18{,}06\) ; \(20\log(868) \approx 58{,}77\).`,R`Prx = Ptx + Gtx + Grx − FSPL.`,R`FSPL ≈ 18,06 + 58,77 + 32,44 ≈ **109,3 dB**.
Prx = 14 + 2 + 6 − 109,3 ≈ **−87,3 dBm**.
Marge = −87,3 − (−130) ≈ **42,7 dB** → liaison **très confortable** (absorbe le relief, la neige sur les antennes, la végétation).`,5],
['phys',2,'Vent et fermeture','@lora',R`**Q14.** a) On compte **50 impulsions en 5 s** : vitesse du vent ? b) À quelle fréquence d’impulsions faut-il fermer le télésiège ?`,R`\(1 \,\text{Hz} = 2{,}4 \,\text{km/h}\).`,R`72 / 2,4.`,R`a) 50 / 5 = **10 Hz** → \(10 \times 2{,}4\) = **24 km/h**.
b) 72 / 2,4 = **30 Hz** (30 impulsions par seconde).`,2],
['bus',3,'Décoder la trame LoRa','@lora',R`**Q15.** Trame reçue : [[00 F0 FF 9C 5A]]. Décoder vent, température et batterie. Écrire le décodage en Python.`,R`0x00F0, 0xFF9C (signé), 0x5A.`,R`int.from_bytes(..., "big", signed=True).`,R`- Vent : 0x00F0 = 240 → **24,0 km/h**
- Température : 0xFF9C = 65 436 − 65 536 = −100 → **−10,0 °C**
- Batterie : 0x5A = **90 %**
~~~python
def decoder(t):
    vent = int.from_bytes(t[0:2], "big") / 10
    temp = int.from_bytes(t[2:4], "big", signed=True) / 10
    batt = t[4]
    return vent, temp, batt

decoder(bytes.fromhex("00F0FF9C5A"))   # (24.0, -10.0, 90)
~~~`,4],
['phys',2,'Girouette et CAN','@lora',R`**Q16.** a) Quantum du CAN de la girouette ? b) Angle correspondant à N = 2048 ? c) Résolution angulaire ?`,R`\(q = 3{,}3 / 4096\).`,R`Angle = \(N / 4096 \times 360\).`,R`a) \(q = 3{,}3 / 4096\) ≈ **0,806 mV**.
b) 2048 → 1,65 V → **180°** (vent du sud).
c) 360 / 4096 ≈ **0,088°** par pas.`,2],
['phys',1,'Petites puissances en dBm','',R`**Q17.** Convertir en mW puis en W la puissance de −130 dBm (sensibilité de la passerelle).`,R`\(P = 10^{P_{\text{dBm}}/10}\,\text{mW}\).`,R`\(10^{-13} \,\text{mW}\).`,R`\(P = 10^{-130/10}\) = **\(10^{-13} \,\text{mW}\)** = **\(10^{-16} \,\text{W}\)** (0,1 femtowatt) : l’antenne capte des puissances incroyablement faibles.`,1],
['bus',2,'Bus des portiques','',R`**Q18.** Les 4 portiques d’une gare sont reliés à leur contrôleur par un bus de **600 m** dans un local avec moteurs. Choisir RS232 ou RS485 et préciser câblage et terminaisons.`,R`Distance + multipoint + bruit.`,R`RS485 : 1200 m, 32 nœuds, différentiel.`,R`**RS485** : 600 m < 1200 m, **multipoint** (4 portiques + contrôleur), **différentiel** robuste aux parasites des moteurs. Câble **paire torsadée blindée** en **bus** (pas d’étoile), **120 Ω** aux **deux extrémités**, half-duplex avec protocole maître/esclave (contrôleur maître). RS232 est point à point et limité à ≈ 15 m.`,2],
['sql',2,'Table des passages','@bdd',R`**Q19.** Écrire la requête de création de la table **Passage**.`,R`Deux clés étrangères, même type que les PK référencées.`,R`uid VARCHAR(24).`,R`~~~sql
CREATE TABLE Passage (
  idPassage INT PRIMARY KEY AUTO_INCREMENT,
  horodatage DATETIME NOT NULL,
  uid VARCHAR(24) NOT NULL,
  idPortique INT NOT NULL,
  FOREIGN KEY (uid) REFERENCES Forfait(uid),
  FOREIGN KEY (idPortique) REFERENCES Portique(idPortique)
);
~~~`,3],
['sql',3,'Fréquentation par remontée','@bdd',R`**Q20.** Afficher pour **chaque remontée** son nom et le nombre de passages du **9 décembre 2026**, de la plus fréquentée à la moins fréquentée.`,R`Passage → Portique → Remontee.`,R`DATE(horodatage) = '2026-12-09'.`,R`~~~sql
SELECT R.nom, COUNT(*) AS nbPassages
FROM Passage P
JOIN Portique Po ON P.idPortique = Po.idPortique
JOIN Remontee R ON Po.idRem = R.idRem
WHERE DATE(P.horodatage) = '2026-12-09'
GROUP BY R.idRem, R.nom
ORDER BY nbPassages DESC;
~~~`,4],
['sql',3,'Forfaits jamais utilisés','@bdd',R`**Q21.** Afficher l’UID et le type des forfaits **vendus mais jamais utilisés** (aucun passage).`,R`LEFT JOIN + IS NULL, ou NOT IN.`,R`Garder les forfaits sans partenaire dans Passage.`,R`~~~sql
SELECT F.uid, F.type
FROM Forfait F
LEFT JOIN Passage P ON P.uid = F.uid
WHERE P.idPassage IS NULL;
~~~
Variante : [[WHERE F.uid NOT IN (SELECT uid FROM Passage)]].`,4],
['sql',2,'Fermer une remontée','@bdd',R`**Q22.** Le vent dépasse 72 km/h sur la remontée n°4. Écrire la requête qui met son état à « ferme ». Pourquoi pas INSERT ?`,R`La remontée existe déjà.`,R`UPDATE … SET … WHERE idRem = 4.`,R`~~~sql
UPDATE Remontee SET etat = 'ferme' WHERE idRem = 4;
~~~
La ligne **existe déjà** : on **modifie** une colonne (UPDATE), on ne crée pas de nouvelle remontée.`,2],
['web',2,'WebSocket pour l’état des pistes','@api',R`**Q23.** Pourquoi l’application utilise-t-elle une **WebSocket** pour l’état des remontées plutôt que d’appeler [[GET /remontees]] toutes les 5 s ? Quel code HTTP accompagne l’ouverture de la WebSocket ?`,R`Push serveur vs polling.`,R`Upgrade → 101.`,R`La WebSocket est **persistante et bidirectionnelle** : le serveur **pousse** un message **dès qu’une remontée change d’état** (fermeture pour le vent) → information **immédiate** et **beaucoup moins de requêtes** (des milliers de smartphones × 12 requêtes/min sinon). Ouverture : requête HTTP **Upgrade: websocket** → réponse **101 Switching Protocols**.`,2],
['web',1,'Achat d’un forfait','@api',R`**Q24.** Quel code renvoie [[POST /forfaits]] : a) achat réussi ; b) body sans type de forfait ; c) token expiré ?`,R`Création, requête invalide, non authentifié.`,R`201 / 400 / 401.`,R`a) **201 Created** · b) **400 Bad Request** · c) **401 Unauthorized**.`,1],
['prog',3,'Fonction de décision + tests','@lora',R`**Q25.** Écrire la fonction Python [[decision(vents)]] qui reçoit la liste des vitesses (km/h) des 10 dernières minutes et renvoie [["FERMER"]] si la **moyenne** dépasse 72 km/h **ou** si une **rafale** dépasse 90 km/h, [["SURVEILLER"]] si la moyenne dépasse 60, sinon [["OUVERT"]]. Liste vide → [["INCONNU"]]. Écrire 4 tests pytest (dont un cas limite).`,R`sum/len, max, conditions dans le bon ordre.`,R`Tester 72 exactement (limite : « dépasse » = strictement supérieur).`,R`~~~python
def decision(vents):
    if not vents:
        return "INCONNU"
    moyenne = sum(vents) / len(vents)
    if moyenne > 72 or max(vents) > 90:
        return "FERMER"
    if moyenne > 60:
        return "SURVEILLER"
    return "OUVERT"

def test_calme():
    assert decision([20, 25, 30]) == "OUVERT"
def test_rafale():
    assert decision([40, 95, 40]) == "FERMER"
def test_limite_72():
    assert decision([72, 72, 72]) == "SURVEILLER"   # 72 ne dépasse pas 72
def test_vide():
    assert decision([]) == "INCONNU"
~~~`,5],
['prog',2,'États de la remontée en bits','',R`**Q26.** L’automate d’une remontée publie un octet d’état : bit 0 = en marche, bit 1 = vent fort, bit 2 = arrêt d’urgence, bit 3 = maintenance. a) Que vaut l’octet si la remontée est **en marche** avec **vent fort** ? b) Écrire en C les instructions qui **mettent** le bit maintenance à 1 et **effacent** le bit marche.`,R`Additionne les poids des bits à 1.`,R`|= (1 << 3) ; &= ~(1 << 0).`,R`a) bits 0 et 1 → 0000 0011 = **0x03**.
b)
~~~c
etat |= (1 << 3);    // maintenance = 1
etat &= ~(1 << 0);   // marche = 0
~~~
Résultat à partir de 0x03 : 0000 1010 = **0x0A**.`,2]
]});
