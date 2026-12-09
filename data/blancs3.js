/* ===================== SUJETS BLANCS 5 et 6 ===================== */
REV.blancs.push({
id:5,color:'#4ade80',
title:'Métropole Énergie — Réseau de bornes de recharge pour véhicules électriques',
pitch:'OCPP sur WebSocket, Modbus compteurs, découpage en /28, VPN 4G, iptables, TLS mutuel, SQL des sessions, UML, puissance et énergie.',
ctx:R`La métropole déploie **40 stations de recharge** (jusqu’à 8 bornes chacune) pour véhicules électriques. Chaque station possède un **routeur 4G** qui monte un **VPN** vers le centre de supervision, un **compteur d’énergie Modbus RTU** et des bornes AC 22 kW.
Les bornes dialoguent avec le **serveur central** selon le protocole **OCPP 1.6J** (messages JSON transportés par **WebSocket sécurisée**). Les usagers s’identifient avec un **badge RFID** ou l’**application mobile**, qui utilise une **API REST**. Les sessions de charge sont stockées dans une base **MariaDB**.
Vous êtes technicien(ne) dans l’équipe d’exploitation.`,
docOrder:['res','ocpp','cpt','bdd'],
docs:{
res:['DT1 — Architecture réseau',R`- Centre de supervision : VLAN 10 **10.40.10.0/24** ; serveur OCPP/API **10.40.10.20** (Linux, iptables, interface **ens18**) ; poste admin **10.40.10.50**.
- Les stations utilisent le bloc **10.41.0.0/16**, découpé en **/28** : un /28 par station (routeur 4G = **première** adresse, compteur = 2ᵉ, bornes ensuite).
- Le routeur central termine les tunnels VPN sur l’interface **tun0** (10.255.255.1) ; tous les réseaux 10.41.x.x sont joignables par ce tunnel.
- Les cartes SIM 4G reçoivent une **adresse privée de l’opérateur** (CGNAT), non joignable depuis Internet.`],
ocpp:['DT2 — Extrait OCPP 1.6J (JSON sur WebSocket)',R`URL : [[wss://ocpp.metropole-energie.fr/ocpp/<identifiant-borne>]]. Chaque borne s’authentifie par **certificat client** (TLS mutuel).
Format : appel [[[2, "<id-message>", "<Action>", {charge utile}]]] ; réponse [[[3, "<id-message>", {charge utile}]]].
~~~json
[2, "19223201", "BootNotification", {"chargePointVendor": "VoltA", "chargePointModel": "AC22"}]
[3, "19223201", {"status": "Accepted", "currentTime": "2026-12-09T08:00:00Z", "interval": 300}]
[2, "77", "StartTransaction", {"connectorId": 1, "idTag": "04A1B2C3", "meterStart": 125400, "timestamp": "2026-12-09T08:00:00Z"}]
[2, "95", "StopTransaction", {"transactionId": 3011, "meterStop": 140650, "timestamp": "2026-12-09T10:30:00Z"}]
~~~
[[meterStart]] / [[meterStop]] : index du compteur en **Wh**. Le serveur peut aussi **envoyer** des ordres à la borne (ex : [[RemoteStartTransaction]]).`],
cpt:['DT3 — Compteur d’énergie (Modbus RTU, esclave 1)',R`RS485, 9600 bit/s, 8N1.
| Registre | Type | Contenu |
|---|---|---|
| 30001-30002 | input (32 bits, poids fort d’abord) | énergie totale en Wh |
| 30003 | input | puissance instantanée en W |
| 30004 | input | tension en dixièmes de V |
Fonction de lecture : **04**.`],
bdd:['DT4 — Base « recharge »',R`~~~text
Station (idStation PK INT, nom VARCHAR(40), commune VARCHAR(40))
Borne (idBorne PK VARCHAR(20), puissanceMaxKw DECIMAL(4,1), #idStation FK → Station)
Usager (idTag PK VARCHAR(20), nom VARCHAR(40), email VARCHAR(80), abonne BOOLEAN)
Session (idSession PK INT AUTO_INCREMENT, debut DATETIME, fin DATETIME NULL, energieWh INT NULL,
         #idBorne FK → Borne, #idTag FK → Usager)
~~~
Tarif sans abonnement : **0,39 € / kWh**.`]
},
parts:{1:'Partie A — Analyse UML',4:'Partie B — Réseau et sécurité',10:'Partie C — Protocole OCPP et API',15:'Partie D — Compteur Modbus',17:'Partie E — Base de données',22:'Partie F — Physique'},
q:[
['uml',2,'Cas d’utilisation de la recharge','',R`**Q1.** « L’**usager** démarre une charge ; démarrer **impose toujours** de s’identifier, par **badge** ou par l’**application** (deux façons de s’identifier). Un usager **non abonné peut** devoir payer par CB à la borne. L’**opérateur** supervise les bornes. » Écrire le diagramme.`,R`include, généralisation de cas, extend.`,R`Le paiement n’arrive que « si non abonné ».`,R`~~~uml
Usager -- (Démarrer une charge)
(Démarrer une charge) ..> (S'identifier) : <<include>>
(S'identifier par badge) --|> (S'identifier)
(S'identifier par appli) --|> (S'identifier)
(Payer par CB) ..> (Démarrer une charge) : <<extend>>
Operateur -- (Superviser les bornes)
~~~
extend avec la condition « usager non abonné ».`,3],
['uml',3,'Séquence d’une session de charge','@ocpp',R`**Q2.** Écrire la séquence : la borne envoie StartTransaction, le serveur répond ; **tant que** le véhicule charge, la borne envoie [[MeterValues]] toutes les 60 s ; **si** la puissance chute sous 1 kW pendant la charge, le serveur envoie une alerte à l’opérateur ; à la fin, StopTransaction.`,R`Un loop contenant un opt.`,R`Garde du loop = tant que charge en cours.`,R`~~~uml
Borne -> Serveur : StartTransaction(idTag, meterStart)
Serveur --> Borne : transactionId, Accepted
loop [charge en cours, toutes les 60 s]
  Borne -> Serveur : MeterValues(puissance, énergie)
  Serveur --> Borne : ok
  opt [puissance < 1 kW]
    Serveur -> Operateur : alerte("baisse de puissance")
  end
end
Borne -> Serveur : StopTransaction(meterStop)
Serveur --> Borne : ok
~~~`,4],
['uml',1,'Cardinalités du déploiement','@res',R`**Q3.** Donner les cardinalités des liens Serveur central — Routeur 4G de station, et Routeur 4G — Borne.`,R`Une station = un routeur.`,R`40 stations, 8 bornes max.`,R`Serveur **1** —— **1..40** Routeurs 4G ; Routeur **1** —— **1..8** Bornes.`,1],
['ip',2,'Découpage en /28','@res',R`**Q4.** a) Combien de sous-réseaux /28 contient 10.41.0.0/16 ? b) Combien d’hôtes par /28 ? c) Une station pleine (routeur + compteur + 8 bornes) tient-elle dans un /28 ?`,R`28 − 16 bits empruntés.`,R`\(2^{4} - 2\) hôtes.`,R`a) \(2^{28-16} = 2^{12}\) = **4096** sous-réseaux.
b) \(2^{4} - 2\) = **14** hôtes.
c) 1 + 1 + 8 = **10 ≤ 14** → **oui** (4 adresses de réserve).`,2],
['ip',2,'Adresses de la 13ᵉ station','@res',R`**Q5.** Les stations sont numérotées dans l’ordre des /28 à partir de 10.41.0.0. Donner, pour la **13ᵉ** station : réseau, plage, broadcast, IP du routeur et du compteur.`,R`La 13ᵉ commence à \(12 \times 16\).`,R`\(12 \times 16 = 192\).`,R`Réseau **10.41.0.192/28**, plage **.193 → .206**, broadcast **.207**. Routeur **10.41.0.193**, compteur **10.41.0.194**.`,3],
['ip',3,'Une seule route pour toutes les stations','@res',R`**Q6.** Écrire la table de routage du **routeur central** (LAN 10.40.10.254/24, Internet via 203.0.113.1 sur wan0 = 203.0.113.2/30) avec le minimum de lignes. Justifier la route vers les stations.`,R`Toutes les stations sont dans 10.41.0.0/16, derrière tun0.`,R`Un résumé /16 suffit.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 10.40.10.0 | /24 | Connected | 10.40.10.254 |
| 203.0.113.0 | /30 | Connected | wan0 |
| 10.41.0.0 | /16 | — (via tunnel) | tun0 |
| 0.0.0.0 | /0 | 203.0.113.1 | wan0 |
Les 40 /28 sont **tous inclus** dans 10.41.0.0/16 → **une route résumée** vers tun0 au lieu de 40 lignes.`,4],
['secu',2,'Pourquoi un VPN sur la 4G ?','@res',R`**Q7.** Donner deux raisons d’utiliser un VPN entre les routeurs 4G et le centre, en tenant compte du CGNAT.`,R`Le serveur ne peut pas joindre une SIM derrière un CGNAT.`,R`Confidentialité + joignabilité.`,R`1. **Joignabilité** : derrière le **CGNAT** de l’opérateur, les stations ont une IP privée non joignable ; le VPN, **initié par la station**, crée un tunnel par lequel le centre peut les atteindre (supervision, maintenance).
2. **Confidentialité et intégrité** : le trafic (compteurs, sessions, maintenance) traverse Internet **chiffré et authentifié**.`,2],
['secu',3,'Pare-feu du serveur OCPP','@res',R`**Q8.** Écrire les règles iptables du serveur 10.40.10.20 : WebSocket sécurisée (TCP 443) **uniquement** depuis les stations (10.41.0.0/16) ; API pour l’application mobile en 443 depuis partout est servie par un autre serveur ; SSH uniquement depuis le poste admin ; politique restrictive.`,R`Le serveur est la destination : INPUT.`,R`-s 10.41.0.0/16 --dport 443.`,R`~~~bash
iptables -P INPUT DROP
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -i ens18 -p tcp -s 10.41.0.0/16 --dport 443 -j ACCEPT
iptables -A INPUT -i ens18 -p tcp -s 10.40.10.50 --dport 22 -j ACCEPT
~~~`,4],
['secu',3,'TLS mutuel pour les bornes','@ocpp',R`**Q9.** Les bornes s’authentifient par **certificat client**. a) Expliquer la différence avec un TLS « classique ». b) Avantage par rapport à un mot de passe commun à toutes les bornes ? c) Que faire si une borne est volée ?`,R`Le serveur vérifie aussi un certificat.`,R`Révocation.`,R`a) En TLS classique, seul le **serveur** présente un certificat. En **TLS mutuel**, le **client** (la borne) présente aussi le sien, signé par la CA de l’exploitant : le serveur vérifie **qui** se connecte.
b) Chaque borne a **sa propre identité** : pas de secret partagé à diffuser, traçabilité borne par borne, la clé privée reste dans la borne.
c) **Révoquer** son certificat (CRL/OCSP) : elle ne peut plus se connecter, sans toucher aux autres.`,4],
['web',1,'Décoder un message OCPP','@ocpp',R`**Q10.** Pour le message [[[2, "77", "StartTransaction", {...}]]] : que signifient le 2 et le "77" ? Quel message de réponse attend-on ?`,R`Type de message et identifiant.`,R`La réponse reprend le même identifiant avec le type 3.`,R`**2** = message d’**appel** (requête) ; **"77"** = identifiant du message. La réponse est un message de type **3** avec le **même identifiant** : [[[3, "77", {"transactionId": …, "idTagInfo": {"status": "Accepted"}}]]].`,1],
['web',2,'Énergie, durée, puissance moyenne','@ocpp',R`**Q11.** À partir de StartTransaction et StopTransaction, calculer l’énergie délivrée (Wh et kWh), la durée et la puissance moyenne. Quel montant pour un usager non abonné ?`,R`Différence des index ; durée entre les deux timestamps.`,R`140 650 − 125 400.`,R`Énergie = 140 650 − 125 400 = **15 250 Wh = 15,25 kWh**.
Durée : 08:00 → 10:30 = **2,5 h** → puissance moyenne = 15,25 / 2,5 = **6,1 kW**.
Montant : \(15{,}25 \times 0{,}39\) ≈ **5,95 €**.`,3],
['web',2,'Pourquoi une WebSocket pour OCPP ?','@ocpp',R`**Q12.** Expliquer pourquoi OCPP utilise une **WebSocket** plutôt que de simples requêtes HTTP de la borne vers le serveur. Que répond le serveur à l’ouverture ?`,R`Le serveur doit pouvoir parler en premier.`,R`RemoteStartTransaction.`,R`Le **serveur** doit pouvoir **envoyer des ordres** à la borne à tout moment (ex : **RemoteStartTransaction** quand l’usager lance la charge depuis l’appli, mise à jour, arrêt) ; avec HTTP seul, la borne devrait **interroger** sans cesse. La WebSocket offre une connexion **persistante et bidirectionnelle**, qui traverse aussi le CGNAT (ouverte par la borne). Ouverture : **101 Switching Protocols**.`,2],
['prog',3,'Traiter un BootNotification en Python','@ocpp',R`**Q13.** Écrire une fonction Python [[traiter(message_texte)]] qui décode un message OCPP ; si c’est un appel [[BootNotification]], elle renvoie (en texte JSON) la réponse « Accepted » avec l’heure UTC actuelle et un intervalle de 300 s ; sinon elle renvoie [[None]].`,R`json.loads → liste ; type = msg[0], id = msg[1], action = msg[2].`,R`datetime.now(timezone.utc).`,R`~~~python
import json
from datetime import datetime, timezone

def traiter(message_texte):
    msg = json.loads(message_texte)
    if msg[0] == 2 and msg[2] == "BootNotification":
        reponse = [3, msg[1], {
            "status": "Accepted",
            "currentTime": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "interval": 300
        }]
        return json.dumps(reponse)
    return None
~~~`,4],
['web',2,'API de l’application mobile','',R`**Q14.** L’application doit : lister les bornes **libres** de la station 12 ; démarrer une charge à distance sur la borne « ST12-B3 » ; consulter l’historique de ses sessions. Donner méthode + URL + code de succès, et le code si le badge de l’usager est **bloqué** pour impayé.`,R`GET avec filtre ; POST pour une action qui crée une session.`,R`403 pour un usager connu mais interdit.`,R`| Action | Requête | Succès |
|---|---|---|
| Bornes libres | GET /stations/12/bornes?libre=true | 200 |
| Démarrer | POST /bornes/ST12-B3/sessions | 201 (ou 202 si traitement en cours) |
| Historique | GET /usagers/moi/sessions | 200 |
Badge bloqué : **403 Forbidden** (l’usager est authentifié mais n’a pas le droit).`,3],
['bus',2,'Lire le compteur','@cpt',R`**Q15.** Écrire (sans CRC) la requête qui lit **les 4 registres** du compteur en une fois. Durée de la requête à 9600 bit/s 8N1 (CRC compris) ?`,R`Fonction 04, départ 0, quantité 4.`,R`8 octets avec le CRC.`,R`[[01 04 00 00 00 04]] + CRC → \(8 \,\text{octets} \times 10 \,\text{bits} = 80 \,\text{bits} / 9600\) ≈ **8,3 ms**.`,2],
['bus',3,'Énergie sur 32 bits','@cpt',R`**Q16.** La réponse contient : 30001 = **0x0001**, 30002 = **0xE9D8**, 30003 = **0x1A90**, 30004 = **0x08FC**. Décoder l’énergie (Wh), la puissance (W) et la tension (V). L’énergie est-elle cohérente avec meterStart du DT2 ?`,R`Énergie = fort × 65 536 + faible.`,R`0xE9D8 = 59 864 ; 0x1A90 = 6800 ; 0x08FC = 2300.`,R`- Énergie = \(1 \times 65\,536 + 59\,864\) = **125 400 Wh** → **identique** au meterStart (lecture au début de la session) ✓.
- Puissance = 0x1A90 = **6800 W**.
- Tension = 0x08FC = 2300 → **230,0 V**.`,4],
['sql',2,'Créer la table Session','@bdd',R`**Q17.** Écrire la requête de création de la table **Session**.`,R`Deux FK avec les mêmes types que les PK référencées.`,R`idBorne VARCHAR(20), idTag VARCHAR(20).`,R`~~~sql
CREATE TABLE Session (
  idSession INT PRIMARY KEY AUTO_INCREMENT,
  debut DATETIME NOT NULL,
  fin DATETIME NULL,
  energieWh INT NULL,
  idBorne VARCHAR(20) NOT NULL,
  idTag VARCHAR(20) NOT NULL,
  FOREIGN KEY (idBorne) REFERENCES Borne(idBorne),
  FOREIGN KEY (idTag) REFERENCES Usager(idTag)
);
~~~`,3],
['sql',2,'Démarrage puis arrêt d’une session',R`@bdd
@ocpp`,R`**Q18.** Écrire la requête exécutée à la réception de **StartTransaction** (borne « ST12-B3 »), puis celle exécutée à **StopTransaction** (transactionId 3011 = idSession).`,R`INSERT au début, UPDATE à la fin.`,R`energieWh = 15 250.`,R`~~~sql
INSERT INTO Session (debut, idBorne, idTag)
VALUES ('2026-12-09 08:00:00', 'ST12-B3', '04A1B2C3');

UPDATE Session
SET fin = '2026-12-09 10:30:00', energieWh = 15250
WHERE idSession = 3011;
~~~
La session **existe** à l’arrêt → **UPDATE**, pas INSERT.`,3],
['sql',2,'Sessions en cours','@bdd',R`**Q19.** Afficher les sessions **en cours** (pas encore terminées) avec le nom de la station et l’identifiant de la borne.`,R`fin IS NULL ; Session → Borne → Station.`,R`Deux JOIN.`,R`~~~sql
SELECT St.nom, S.idBorne, S.debut
FROM Session S
JOIN Borne B ON S.idBorne = B.idBorne
JOIN Station St ON B.idStation = St.idStation
WHERE S.fin IS NULL;
~~~`,3],
['sql',3,'Énergie par station en décembre','@bdd',R`**Q20.** Afficher, pour chaque station, son nom et l’**énergie totale délivrée en kWh** en décembre 2026, de la plus grande à la plus petite, uniquement pour les stations ayant délivré **plus de 500 kWh**.`,R`SUM(energieWh)/1000, GROUP BY, HAVING.`,R`Filtrer les dates avec WHERE avant le regroupement.`,R`~~~sql
SELECT St.nom, SUM(S.energieWh) / 1000 AS energieKwh
FROM Session S
JOIN Borne B ON S.idBorne = B.idBorne
JOIN Station St ON B.idStation = St.idStation
WHERE S.debut >= '2026-12-01' AND S.debut < '2027-01-01'
GROUP BY St.idStation, St.nom
HAVING SUM(S.energieWh) > 500000
ORDER BY energieKwh DESC;
~~~`,4],
['secu',2,'RGPD des sessions de charge','@bdd',R`**Q21.** Les sessions associent un **idTag** à des **horaires** et **lieux** de charge. Expliquer pourquoi ce sont des données personnelles et proposer trois mesures.`,R`On peut suivre les déplacements d’une personne.`,R`Finalité, durée, minimisation, accès.`,R`L’idTag est lié à un **usager identifié** ; avec les heures et stations, on peut reconstituer ses **déplacements** → **données personnelles** (localisation, sensibles).
Mesures : **finalité** limitée (facturation, supervision) ; **durée de conservation** limitée (ex : durée légale de facturation puis anonymisation) ; **accès restreint** et journalisé, **chiffrement** des sauvegardes ; information des usagers.`,2],
['phys',2,'Puissance d’une borne','',R`**Q22.** Calculer la puissance d’une borne : a) en **monophasé** 230 V, 32 A ; b) en **triphasé** 400 V, 32 A (\(P = \sqrt{3}\,U I \cos\varphi\), avec \(\cos\varphi = 1\)).`,R`\(P = U \times I\) en monophasé.`,R`\(\sqrt{3} \approx 1{,}732\).`,R`a) \(P = 230 \times 32\) = **7 360 W ≈ 7,4 kW**.
b) \(P = 1{,}732 \times 400 \times 32\) ≈ **22 170 W ≈ 22 kW** (d’où le nom « AC22 »).`,2],
['phys',2,'Temps de recharge','',R`**Q23.** On doit charger **40 kWh** dans une batterie sur une borne de 22 kW, avec un rendement de charge de **90 %**. Durée de charge ? Et sur une borne de 7,4 kW ?`,R`\(P_{\text{utile}} = \eta \times P\).`,R`\(40 / (22 \times 0{,}9)\).`,R`22 kW : \(40 / (22 \times 0{,}9) = 40 / 19{,}8\) ≈ **2,02 h** (≈ 2 h 01).
7,4 kW : \(40 / (7{,}4 \times 0{,}9) = 40 / 6{,}66\) ≈ **6,0 h**.`,2],
['phys',3,'Niveau de signal 4G','',R`**Q24.** Le routeur d’une station mesure un **RSRP de −105 dBm** (seuil de bonne qualité : −100 dBm). a) Convertir −105 dBm en mW. b) On ajoute une antenne extérieure de **7 dBi** reliée par un câble qui perd **2 dB** : nouveau niveau ? c) Par combien la puissance reçue a-t-elle été multipliée ?`,R`\(P_{\text{mW}} = 10^{P_{\text{dBm}}/10}\).`,R`+7 − 2 = +5 dB.`,R`a) \(10^{-10{,}5}\) ≈ **\(3{,}2\cdot 10^{-11} \,\text{mW}\)**.
b) −105 + 7 − 2 = **−100 dBm** → atteint le seuil de bonne qualité.
c) +5 dB → × \(10^{0{,}5}\) ≈ **× 3,2**.`,4],
['phys',1,'Coût d’une recharge','@bdd',R`**Q25.** Un usager non abonné charge **32 kWh**. Combien paie-t-il ? Combien de kWh obtient-il avec 10 € ?`,R`Montant = énergie × tarif.`,R`10 / 0,39.`,R`\(32 \times 0{,}39\) = **12,48 €** ; 10 / 0,39 ≈ **25,6 kWh**.`,1]
]});

REV.blancs.push({
id:6,color:'#38bdf8',
title:'Aquarium Atlantis — Supervision connectée des bassins',
pitch:'Capteurs 4-20 mA, I2C et 1-Wire, MQTT, VLAN et pfSense, Wi-Fi IoT, Modbus des pompes, SQL, API, Python, énergie thermique.',
ctx:R`L’aquarium public **Atlantis** compte **12 bassins** (de 2 000 à 50 000 L). La vie des animaux dépend de la **température**, du **pH** et de l’**oxygène dissous** de l’eau.
Chaque bassin est équipé d’un **boîtier ESP32** relié en **Wi-Fi** : sonde de température **1-Wire** (DS18B20), sonde de pH via un transmetteur **4-20 mA**, capteur d’oxygène **I2C**. Les boîtiers publient leurs mesures en **MQTT** vers un serveur central. Des **pompes doseuses** sont pilotées par un automate en **Modbus RTU**.
Les **soigneurs** consultent un tableau de bord et une **API REST** ; le public dispose d’un **Wi-Fi visiteurs**.
Vous êtes technicien(ne) informatique et réseaux de l’aquarium.`,
docOrder:['res','mqtt','capt','bdd'],
docs:{
res:['DT1 — Réseau et pare-feu pfSense',R`| VLAN | Usage | Réseau | Passerelle |
|---|---|---|---|
| 10 | Bureaux / soigneurs | 192.168.10.0/24 | .254 |
| 20 | Objets connectés (ESP32, caméras, automates) | 192.168.20.0/26 | .62 |
| 30 | Serveurs | 192.168.30.0/28 | .14 |
| 40 | Wi-Fi visiteurs | 10.40.0.0/22 | 10.40.3.254 |
Serveur MQTT + base + API : **192.168.30.4** (nom **mqtt.aquarium.local**). Le VLAN 20 compte 12 ESP32, 12 caméras et 4 automates.`],
mqtt:['DT2 — MQTT',R`{{hors}} MQTT : protocole **publication / abonnement** : les boîtiers **publient** sur des **topics**, le serveur (« broker ») retransmet aux **abonnés**. Ports : **1883** (non chiffré), **8883** (TLS).
- Topic : [[aquarium/bassin/<n>/mesures]], message JSON : [[{"t": 24.6, "ph": 8.12, "o2": 6.8, "ts": 1796803200}]]
- Topic d’alerte : [[aquarium/bassin/<n>/alerte]]`],
capt:['DT3 — Capteurs et actionneurs',R`- **pH** : transmetteur 4-20 mA pour **pH 0 à 14**, lu à travers une résistance de **150 Ω** par le CAN **12 bits** de l’ESP32 (Vref 3,3 V).
- **Température** : DS18B20 (1-Wire), résolution **12 bits** = **0,0625 °C** par pas, valeur brute signée sur 16 bits.
- **Oxygène** : capteur I2C, adresse **0x61**.
- **Pompes doseuses** : automate esclave **3** en Modbus RTU ; registre **40005** = débit de consigne en **mL/h**.
- Les ESP32 ne fonctionnent qu’en Wi-Fi **2,4 GHz**, sensibilité **−90 dBm**.`],
bdd:['DT4 — Base « atlantis »',R`~~~text
Bassin (idBassin PK INT, nom VARCHAR(40), volumeL INT, tMin DECIMAL(3,1), tMax DECIMAL(3,1), phMin DECIMAL(3,2), phMax DECIMAL(3,2))
Mesure (idMesure PK INT AUTO_INCREMENT, temp DECIMAL(4,2), ph DECIMAL(3,2), o2 DECIMAL(4,2), ts DATETIME, #idBassin FK → Bassin)
Intervention (idInt PK INT AUTO_INCREMENT, dateInt DATETIME, typeInt VARCHAR(30), agent VARCHAR(40), #idBassin FK → Bassin)
~~~`]
},
parts:{1:'Partie A — Modélisation',4:'Partie B — Réseau, Wi-Fi et sécurité',10:'Partie C — Capteurs et bus',16:'Partie D — Données, API et programmation',22:'Partie E — Physique'},
q:[
['uml',2,'Cas d’utilisation des soigneurs','',R`**Q1.** « Le **soigneur** consulte l’état des bassins et **acquitte** les alarmes ; acquitter **exige toujours** de s’authentifier. Le **vétérinaire** peut faire tout ce que fait le soigneur, et en plus **modifier les seuils**. Lors de la consultation, le soigneur **peut** exporter un graphique. » Écrire le diagramme.`,R`include, extend, héritage d’acteurs.`,R`Triangle côté Soigneur.`,R`~~~uml
Soigneur -- (Consulter l'état des bassins)
Soigneur -- (Acquitter une alarme)
(Acquitter une alarme) ..> (S'authentifier) : <<include>>
(Exporter un graphique) ..> (Consulter l'état des bassins) : <<extend>>
Veterinaire --|> Soigneur
Veterinaire -- (Modifier les seuils)
~~~`,3],
['uml',2,'Séquence de publication MQTT','@mqtt',R`**Q2.** Écrire la séquence d’un boîtier : **toutes les 60 s**, il lit ses 3 capteurs puis publie ses mesures ; **seulement si** le pH sort de [7,9 ; 8,4], il publie aussi une alerte.`,R`loop puis opt à l’intérieur.`,R`Publier = message vers le broker.`,R`~~~uml
loop [toutes les 60 s]
  ESP32 -> ESP32 : lireCapteurs()
  ESP32 -> Broker : PUBLISH aquarium/bassin/5/mesures {t, ph, o2, ts}
  opt [ph < 7.9 ou ph > 8.4]
    ESP32 -> Broker : PUBLISH aquarium/bassin/5/alerte
  end
end
~~~`,2],
['prog',3,'Classe Bassin en C++','@bdd',R`**Q3.** Écrire la classe C++ [[Bassin]] : attributs privés [[nom]], [[tMin]], [[tMax]], [[phMin]], [[phMax]] ; constructeur ; méthode [[int alertes(float t, float ph)]] qui renvoie un **masque de bits** : bit 0 = température hors plage, bit 1 = pH hors plage.`,R`resultat |= (1 << n).`,R`Renvoie 0 si tout va bien, 3 si les deux sont hors plage.`,R`~~~cpp
#include <string>
class Bassin {
  private:
    std::string nom;
    float tMin, tMax, phMin, phMax;
  public:
    Bassin(std::string n, float t1, float t2, float p1, float p2)
        : nom(n), tMin(t1), tMax(t2), phMin(p1), phMax(p2) {}
    int alertes(float t, float ph) {
        int r = 0;
        if (t < tMin || t > tMax)    r |= (1 << 0);
        if (ph < phMin || ph > phMax) r |= (1 << 1);
        return r;
    }
};
~~~`,4],
['ip',1,'Le VLAN IoT est-il assez grand ?','@res',R`**Q4.** Combien d’hôtes dans 192.168.20.0/26 ? Le besoin actuel est-il couvert ? Combien d’adresses libres ?`,R`\(2^{6} - 2\).`,R`12 + 12 + 4 + passerelle.`,R`62 hôtes ; besoin 12 + 12 + 4 + 1 (passerelle) = **29** → **couvert**, **33** adresses libres.`,1],
['proto',2,'Wi-Fi visiteurs','@res',R`**Q5.** a) Combien d’appareils le VLAN 40 peut-il accueillir ? b) Proposer une durée de bail DHCP. c) Donner la plage DHCP si la passerelle est 10.40.3.254.`,R`/22 → 10 bits d’hôte.`,R`Plage 10.40.0.1 → 10.40.3.253.`,R`a) \(2^{10} - 2\) = **1022** adresses (1021 pour les visiteurs).
b) Bail **court** (≈ 2 h, durée d’une visite) pour libérer les adresses.
c) **10.40.0.1 → 10.40.3.253**, masque **255.255.252.0**, passerelle **10.40.3.254**.`,2],
['secu',3,'Règles pfSense',R`@res
@mqtt`,R`**Q6.** Établir les règles pfSense (interface, source, destination, port, action) pour : les ESP32 publient en **MQTT sur TLS** vers le serveur ; les soigneurs accèdent au tableau de bord (HTTPS) ; les visiteurs n’ont accès qu’à Internet ; rien d’autre ne passe.`,R`Une règle sur l’interface d’entrée du trafic ; MQTT TLS = 8883.`,R`Visiteurs : bloquer les réseaux privés avant d’autoriser le reste.`,R`| Interface | Source | Destination | Port | Action |
|---|---|---|---|---|
| IOT (VLAN 20) | IOT net | 192.168.30.4 | TCP 8883 | Pass |
| BUREAUX (10) | BUREAUX net | 192.168.30.4 | TCP 443 | Pass |
| VISITEURS (40) | VISITEURS net | pfSense | 53 TCP/UDP | Pass |
| VISITEURS (40) | VISITEURS net | réseaux privés (RFC 1918) | any | Block |
| VISITEURS (40) | VISITEURS net | any | TCP 80, 443 | Pass |
Sur chaque interface, la dernière règle (implicite) bloque tout ce qui reste ; le retour est automatique (**stateful**).`,5],
['wifi',2,'Wi-Fi des boîtiers','@capt',R`**Q7.** Les ESP32 ne savent faire que du **2,4 GHz** et du **WPA2-Personnel**. a) Quelle bande et quel SSID leur dédier ? b) Comment limiter le risque lié à une clé partagée ?`,R`SSID IoT séparé, VLAN 20.`,R`Phrase de passe longue + isolement.`,R`a) Un SSID **« ATLANTIS-IOT »** en **2,4 GHz** (canaux 1/6/11), **masqué ou non** (peu importe), associé au **VLAN 20**.
b) **Phrase de passe longue et unique** (≥ 20 caractères), stockée hors du code public ; **isolement** du VLAN (seul MQTT 8883 vers le serveur autorisé) ; **isolation des clients** Wi-Fi ; idéalement réservation DHCP / liste des MAC connues pour **détecter** un appareil inconnu.`,3],
['proto',2,'DNS et certificat du broker','@res',R`**Q8.** Les ESP32 se connectent à **mqtt.aquarium.local** en TLS. a) Quel enregistrement DNS créer ? b) Que doit contenir le certificat du serveur pour que la vérification réussisse ? c) Que doit connaître l’ESP32 ?`,R`Enregistrement A ; SAN ; CA.`,R`Le nom demandé doit être dans le certificat.`,R`a) [[mqtt IN A 192.168.30.4]] dans la zone aquarium.local.
b) Le **SAN** (Subject Alternative Name) **mqtt.aquarium.local**, une période de validité correcte, la signature de la **CA interne**.
c) Le **certificat de la CA** (racine) pour vérifier la chaîne, et une **heure correcte** (NTP) pour contrôler les dates de validité.`,3],
['secu',3,'MQTT en clair dans Wireshark','@mqtt',R`**Q9.** Une capture montre :
~~~text
192.168.20.17:52011 → 192.168.30.4:1883  MQTT  Connect Command  Client ID: bassin05  User Name: esp32  Password: Aquarium2026
192.168.20.17:52011 → 192.168.30.4:1883  MQTT  Publish Message [aquarium/bassin/5/mesures]  {"t":24.6,"ph":8.12,"o2":6.8,"ts":1796803200}
~~~
a) Quels problèmes de sécurité ? b) Corrections (côté boîtier, serveur, pare-feu).`,R`Port 1883 = non chiffré ; mot de passe commun et lisible.`,R`8883 + identifiants par boîtier + règle pare-feu.`,R`a) Connexion sur **1883** : **identifiants en clair** (lisibles par n’importe qui sur le Wi-Fi) ; mot de passe **faible et commun** ; données modifiables (aucune intégrité) → un attaquant pourrait **publier de fausses mesures**.
b) Passer en **MQTT sur TLS (8883)** ; un **identifiant par boîtier** (ou certificat client) ; **ACL du broker** : chaque boîtier ne publie que sur **son** topic ; **fermer 1883** au pare-feu et sur le serveur ; changer le mot de passe exposé.`,5],
['bus',2,'Courant pour un pH de 8,12','@capt',R`**Q10.** Quel courant délivre le transmetteur pour **pH = 8,12** ?`,R`\(I = 4 + \text{pH} / 14 \times 16\).`,R`\(8{,}12 / 14 = 0{,}58\).`,R`\(I = 4 + 8{,}12 / 14 \times 16 = 4 + 0{,}58 \times 16 = 4 + 9{,}28\) = **13,28 mA**.`,2],
['phys',2,'Valeur lue par l’ESP32','@capt',R`**Q11.** Calculer la tension aux bornes de la résistance pour pH 8,12, puis la valeur N du CAN. Quelle tension pour 20 mA ? Est-ce compatible avec l’entrée de l’ESP32 ?`,R`\(U = R \times I\) ; \(N = U / 3{,}3 \times 4096\).`,R`\(150 \times 0{,}01328\).`,R`\(U = 150 \times 0{,}01328\) ≈ **1,992 V** ; \(N = 1{,}992 / 3{,}3 \times 4096\) ≈ **2472**.
À 20 mA : \(U = 150 \times 0{,}020\) = **3,0 V** < 3,3 V → **compatible** (pas de saturation).`,3],
['bus',1,'Adresse I2C du capteur d’oxygène','@capt',R`**Q12.** Le capteur d’oxygène a l’adresse **0x61**. Quels octets d’adresse sont envoyés en écriture et en lecture ?`,R`(adresse << 1) | R/W.`,R`0x61 << 1 = 0xC2.`,R`Écriture : **0xC2** ; lecture : **0xC3** (0x61 = 110 0001 → 1100 0010 / 1100 0011).`,1],
['bus',2,'Consigne d’une pompe doseuse','@capt',R`**Q13.** Écrire (sans CRC) la trame Modbus qui règle la pompe à **120 mL/h**. Quelle réponse attend-on ?`,R`Fonction 06 ; 40005 → offset 4.`,R`120 = 0x0078.`,R`[[03 06 00 04 00 78]] + CRC — 03 esclave, 06 écrire un registre, 00 04 = registre 40005, 00 78 = 120.
Réponse : **l’écho** de la requête [[03 06 00 04 00 78]] + CRC.`,2],
['bus',3,'Décoder une sonde 1-Wire','@capt',R`**Q14.** La DS18B20 renvoie la valeur brute **0x0189**, puis plus tard **0xFF5E**. Calculer les deux températures. Quelle est la résolution ? Un bassin tropical doit rester entre 24 et 26 °C : conclure pour la 1ʳᵉ valeur.`,R`Brut signé × 0,0625.`,R`0xFF5E = 65 374 − 65 536.`,R`- 0x0189 = 393 → \(393 \times 0{,}0625\) = **24,5625 °C** (dans la plage ✓).
- 0xFF5E = 65 374 − 65 536 = −162 → \(-162 \times 0{,}0625\) = **−10,125 °C** (impossible dans l’eau : **sonde défectueuse** ou erreur de lecture → à signaler).
- Résolution : **0,0625 °C** (12 bits).`,4],
['web',2,'MQTT ou requêtes HTTP ?','@mqtt',R`**Q15.** Pourquoi MQTT est-il préféré à des requêtes [[POST]] HTTP envoyées chaque minute par les 12 boîtiers ? Donner deux arguments.`,R`Connexion persistante légère, publication/abonnement.`,R`En-têtes réduits, plusieurs abonnés.`,R`1. **Léger** : une connexion persistante et des en-têtes de quelques octets (contre plusieurs centaines pour HTTP) → moins de batterie et de bande passante pour l’ESP32.
2. **Publication / abonnement** : le boîtier publie **une fois**, et **plusieurs abonnés** (base de données, tableau de bord, alerte SMS) reçoivent le message **en temps réel**, sans que le boîtier les connaisse.`,2],
['sql',2,'pH moyen sur 24 h','@bdd',R`**Q16.** Afficher pour chaque bassin son nom et le **pH moyen** des mesures du 8 décembre 2026, arrondi à 2 décimales.`,R`JOIN Bassin, filtre de date, GROUP BY, ROUND(AVG()).`,R`ts >= '2026-12-08' AND ts < '2026-12-09'.`,R`~~~sql
SELECT B.nom, ROUND(AVG(M.ph), 2) AS phMoyen
FROM Mesure M
JOIN Bassin B ON M.idBassin = B.idBassin
WHERE M.ts >= '2026-12-08' AND M.ts < '2026-12-09'
GROUP BY B.idBassin, B.nom;
~~~`,3],
['sql',3,'Mesures hors seuils','@bdd',R`**Q17.** Afficher le nom du bassin, l’heure, la température et le pH de toutes les mesures d’**aujourd’hui** qui sortent des seuils (température **ou** pH) de leur bassin.`,R`Comparer chaque mesure aux seuils de SON bassin grâce à la jointure.`,R`DATE(M.ts) = CURDATE().`,R`~~~sql
SELECT B.nom, M.ts, M.temp, M.ph
FROM Mesure M
JOIN Bassin B ON M.idBassin = B.idBassin
WHERE DATE(M.ts) = CURDATE()
  AND (M.temp < B.tMin OR M.temp > B.tMax
       OR M.ph < B.phMin OR M.ph > B.phMax)
ORDER BY M.ts;
~~~
> Les **parenthèses** autour des OR sont indispensables : sinon le filtre sur la date ne s’appliquerait qu’à la première condition.`,4],
['sql',2,'Enregistrer une intervention','@bdd',R`**Q18.** Le soigneur Paul ajoute du sel dans le bassin 5 le 9 décembre 2026 à 14:10. Écrire la requête.`,R`INSERT sans idInt.`,R`Date au format AAAA-MM-JJ hh:mm:ss.`,R`~~~sql
INSERT INTO Intervention (dateInt, typeInt, agent, idBassin)
VALUES ('2026-12-09 14:10:00', 'ajout de sel', 'Paul', 5);
~~~`,2],
['prog',3,'Abonné MQTT en Python',R`@mqtt
@bdd`,R`**Q19.** Écrire la fonction Python [[sur_message(topic, texte, seuils)]] appelée à chaque message reçu : elle extrait le numéro de bassin du topic, décode le JSON, et renvoie la liste des alertes (« temp », « ph ») en comparant aux [[seuils[n] = {"tMin":…, "tMax":…, "phMin":…, "phMax":…}]].`,R`topic.split("/")[2] ; json.loads.`,R`Renvoie [] si tout va bien.`,R`~~~python
import json

def sur_message(topic, texte, seuils):
    n = int(topic.split("/")[2])          # aquarium/bassin/<n>/mesures
    m = json.loads(texte)
    s = seuils[n]
    alertes = []
    if not (s["tMin"] <= m["t"] <= s["tMax"]):
        alertes.append("temp")
    if not (s["phMin"] <= m["ph"] <= s["phMax"]):
        alertes.append("ph")
    return alertes
~~~
Ex : [[sur_message("aquarium/bassin/5/mesures", '{"t":24.6,"ph":8.12}', {5: {"tMin":24,"tMax":26,"phMin":7.9,"phMax":8.4}})]] → **[]**.`,4],
['web',2,'Modifier les seuils par l’API','@bdd',R`**Q20.** Écrire la requête HTTP qui change le **pH maximal** du bassin 5 à **8,30** (token [[eyJ…]]). Quel code si l’appelant est un **soigneur** (seul le vétérinaire peut le faire) ? Si le bassin 99 n’existe pas ?`,R`Modification partielle → PATCH.`,R`403 / 404.`,R`~~~http
PATCH /api/bassins/5 HTTP/1.1
Host: mqtt.aquarium.local
Authorization: Bearer eyJ...
Content-Type: application/json

{"phMax": 8.30}
~~~
Soigneur : **403 Forbidden** ; bassin 99 : **404 Not Found** ; succès : **200 OK**.`,3],
['web',1,'Lire un timestamp','@mqtt',R`**Q21.** Le message contient [["ts": 1796803200]]. Sachant que c’est le 9 décembre 2026 à 08:00:00 **UTC**, quelle heure est-il à l’aquarium (Paris, UTC+1 en hiver) ? Que vaudra ts une heure plus tard ?`,R`+1 h en hiver ; 3600 s.`,R`1 796 803 200 + 3600.`,R`**09:00** heure de Paris ; une heure plus tard : **1 796 806 800**.`,1],
['phys',2,'Chauffer un bassin','',R`**Q22.** Un bassin de **10 000 L** doit gagner **1 °C**. Énergie nécessaire (\(Q = m\,c\,\Delta T\), \(c = 4180\,\text{J/(kg·°C)}\), 1 L ≈ 1 kg) en J puis en kWh ? Durée avec une résistance de **3 kW** (sans pertes) ?`,R`\(10\,000 \times 4180 \times 1\).`,R`1 kWh = \(3{,}6\cdot 10^{6} \,\text{J}\).`,R`\(Q = 10\,000 \times 4180 \times 1\) = **\(41{,}8\cdot 10^{6} \,\text{J}\)** = 41,8 / 3,6 ≈ **11,6 kWh**.
Durée : 11,6 / 3 ≈ **3,9 h** (≈ 3 h 52).`,2],
['phys',2,'Renouvellement de l’eau','',R`**Q23.** Le débitmètre de la pompe de filtration donne **450 impulsions/L** ; on mesure **150 Hz**. Débit en L/min ? Temps pour faire passer tout le volume d’un bassin de 10 000 L ?`,R`\(Q = f / K\).`,R`150 / 450 L/s.`,R`\(Q = 150 / 450 \approx 0{,}333 \,\text{L/s}\) = **20 L/min** ; 10 000 / 20 = **500 min ≈ 8 h 20**.`,2],
['phys',3,'Filtrer le bruit du pH','@capt',R`**Q24.** Le signal de pH est perturbé par un bruit à **50 Hz** (pompes). On ajoute un filtre RC passe-bas R = 10 kΩ, C = 100 nF.
a) Fréquence de coupure ? b) Atténuation à 50 Hz (\(|T| = 1/\sqrt{1 + (f/f_c)^{2}}\)) ? c) Conclure et proposer mieux (matériel ou logiciel).`,R`\(f_c = \dfrac{1}{2\pi RC}\).`,R`fc ≈ 159 Hz : 50 Hz est sous fc.`,R`a) \(f_c = 1 / (2\pi \times 10^{4} \times 10^{-7})\) ≈ **159 Hz**.
b) \(f/f_c \approx 0{,}314\) → |T| ≈ \(1/\sqrt{1{,}099} \approx 0{,}954\) → **−0,4 dB** : le bruit à 50 Hz passe **presque intact** !
c) Ce filtre est **inadapté**. Le pH varie très lentement : prendre fc **≈ 1 Hz** (ex : C = 10 µF → fc ≈ 1,6 Hz, atténuation ≈ −30 dB à 50 Hz) **et/ou** une **moyenne logicielle** sur plusieurs mesures (ex : 50 échantillons sur 1 s).`,4],
['wifi',3,'Couverture radio au-dessus des bassins','@capt',R`**Q25.** Un boîtier reçoit l’AP à **−72 dBm**. a) Marge par rapport à la sensibilité ? b) On déplace le boîtier derrière une vitre épaisse et près de l’eau, qui ajoutent ≈ **14 dB** de pertes : la liaison tient-elle ? c) Proposer une solution si la marge devient insuffisante.`,R`Marge = Prx − sensibilité.`,R`−72 − 14.`,R`a) −72 − (−90) = **18 dB** ✓.
b) −72 − 14 = **−86 dBm** → marge **4 dB** : la liaison **tient** mais est **fragile** (coupures possibles).
c) Ajouter un **point d’accès** plus proche (ou une antenne externe sur le boîtier), éviter les obstacles d’eau (l’eau **absorbe fortement** la 2,4 GHz), ou relier ce boîtier en **filaire**.`,4]
]});
