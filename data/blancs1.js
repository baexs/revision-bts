/* ===================== SUJETS BLANCS 1 et 2 ===================== */
REV.blancs.push({
id:1,color:'#38bdf8',
title:'CHU Les Tilleuls — Surveillance des chambres froides de la pharmacie',
pitch:'RS485/Modbus, VLAN et routage, iptables, TLS 1.3, SQL, API REST, UML, 4-20 mA et CAN.',
ctx:R`La pharmacie du **CHU Les Tilleuls** stocke des vaccins et médicaments dans **6 chambres froides** qui doivent rester entre **+2 °C et +8 °C**. Une rupture de la chaîne du froid peut coûter plusieurs centaines de milliers d’euros et mettre des patients en danger.
Le service biomédical lance le projet **FroidSûr** :
- dans chaque chambre, un **boîtier capteur** (carte Arduino) mesure la température (sonde PT100 + transmetteur **4-20 mA**) et l’état de la porte ;
- les 6 boîtiers sont reliés par un bus **RS485 / Modbus RTU** à une **passerelle Raspberry Pi** (maître Modbus) ;
- la passerelle envoie les mesures en **JSON** à une **API REST** (HTTPS) hébergée sur un serveur de la salle informatique, qui les stocke dans une base **MariaDB** ;
- les **pharmaciens** consultent un tableau de bord web et **acquittent** les alertes ; les **techniciens biomédicaux** règlent les seuils ; l’**administrateur** gère les comptes.
Vous êtes technicien(ne) dans l’équipe projet.`,
docOrder:['res','mb','bdd','api','capt'],
docs:{
res:['DT1 — Architecture réseau',R`Un pare-feu/routeur Linux **FW** relie les VLAN (sous-interfaces d’**eth1**, lien trunk vers le switch) et Internet (**eth0** = 203.0.113.2/30, FAI = 203.0.113.1).
| VLAN | Nom | Réseau | Passerelle (FW) |
|---|---|---|---|
| 10 | ADMIN | 172.16.10.0/24 | 172.16.10.254 (eth1.10) |
| 20 | PHARMACIE | 172.16.20.0/24 | 172.16.20.254 (eth1.20) |
| 30 | SERVEURS | 172.16.30.0/27 | 172.16.30.30 (eth1.30) |
| 40 | IOT | 172.16.40.0/28 | 172.16.40.14 (eth1.40) |
- Serveur FroidSûr (API + MariaDB) : **172.16.30.10**. Serveur DHCP/DNS : **172.16.30.5**.
- Passerelle Raspberry Pi : **172.16.40.1**. Le VLAN IOT accueille aussi 8 caméras IP.`],
mb:['DT2 — Boîtier capteur : table Modbus',R`Liaison **RS485 2 fils, 19 200 bit/s, 8E1**. Adresses esclaves **1 à 6** (chambre n = esclave n).
| Registre | Type | Contenu |
|---|---|---|
| 30001 | input (16 bits signé) | température en **dixièmes de °C** |
| 30002 | input | porte : 0 = fermée, 1 = ouverte |
| 40001 | holding | seuil haut en dixièmes de °C |
| 40002 | holding | seuil bas en dixièmes de °C |
Fonctions acceptées : 03, 04, 06, 16. Exception 02 si registre inexistant.`],
bdd:['DT3 — Schéma de la base « froidsur »',R`~~~text
Chambre (idChambre PK INT, nom VARCHAR(30), seuilBas DECIMAL(3,1), seuilHaut DECIMAL(3,1))
Mesure (idMesure PK INT AUTO_INCREMENT, temperature DECIMAL(4,1), porteOuverte BOOLEAN, horodatage DATETIME, #idChambre FK → Chambre)
Alerte (idAlerte PK INT AUTO_INCREMENT, type VARCHAR(20), debut DATETIME, fin DATETIME NULL, #idChambre FK → Chambre)
Utilisateur (idUser PK INT, nom VARCHAR(40), telephone VARCHAR(15), role VARCHAR(15))
Notifier (#idUser FK → Utilisateur, #idChambre FK → Chambre)     PK = (idUser, idChambre)
~~~`],
api:['DT4 — Extrait de la documentation de l’API FroidSûr',R`Base : [[https://froidsur.chu-tilleuls.local/api/v1]] — JSON — dates en timestamp Unix (s, UTC).
| Requête | Auth | Description | Succès |
|---|---|---|---|
| POST /mesures | **X-API-Key** (passerelle) | body : [[{"chambre":3,"temp":5.2,"porte":0,"ts":1796803200}]] | 201 |
| GET /chambres/{id}/mesures?depuis={ts} | Bearer (utilisateur) | historique | 200 |
| PATCH /alertes/{id} | Bearer (rôle pharmacien) | body : [[{"fin": ts}]] = acquittement | 200 |
Erreurs : 400 (JSON invalide), 401 (clé ou token absent/invalide), 403 (rôle insuffisant), 404, 409 (alerte déjà acquittée).`],
capt:['DT5 — Chaîne de mesure de température',R`Transmetteur PT100 : **4 mA à −50 °C**, **20 mA à +50 °C** (linéaire). Le courant traverse une résistance de **250 Ω** ; la tension est lue par le CAN **10 bits** (\(V_{\text{réf}} = 5\,\text{V}\), quantum \(q = 5/1024\)) de l’Arduino.
Exigence du cahier des charges : précision de lecture **≤ 0,5 °C**.
Les pharmaciens utilisent une tablette Wi-Fi 5 GHz près des chambres (portes métalliques).`]
},
parts:{1:'Partie A — Analyse UML du système',5:'Partie B — Infrastructure réseau et sécurité',12:'Partie C — Bus de terrain et programmation',18:'Partie D — Données et API',24:'Partie E — Physique de la chaîne de mesure'},
q:[
['uml',2,'Relations entre cas d’utilisation','',R`**Q1.** « Pour **acquitter une alerte**, le pharmacien doit **toujours** être **authentifié**. Lorsqu’il **consulte l’historique**, il peut, s’il le souhaite, l’**exporter en PDF**. » Écrire les deux relations avec leur stéréotype et leur sens.`,R`Obligatoire → include ; facultatif → extend. D’où part chaque flèche ?`,R`include : de la base vers l’inclus. extend : de l’option vers la base.`,R`- [[(Acquitter une alerte) ..> (S'authentifier) : <<include>>]] — obligatoire, la flèche part de la base.
- [[(Exporter en PDF) ..> (Consulter l'historique) : <<extend>>]] — optionnel, la flèche part de l’extension.`,2],
['uml',1,'Héritage d’acteurs','',R`**Q2.** L’administrateur peut tout faire comme un technicien biomédical, et en plus gérer les comptes. Comment le représenter ? De quel côté est le triangle ?`,R`« peut tout faire comme » = héritage.`,R`Le triangle touche le plus général.`,R`Généralisation : [[Administrateur --|> Technicien]]. Le **triangle vide** est **côté Technicien** (acteur parent). L’Administrateur hérite de tous les cas du Technicien et a en plus « Gérer les comptes ».`,1],
['uml',3,'Séquence d’interrogation des boîtiers','@mb',R`**Q3.** Décrire le diagramme de séquence d’un cycle de la passerelle : pour chaque chambre 1 à 6, elle lit les registres 30001-30002 ; **si** le boîtier répond, elle envoie la mesure à l’API, **puis, seulement si** la température est hors seuils, elle demande la création d’une alerte ; **sinon** (pas de réponse en 200 ms) elle signale une perte de communication.`,R`loop qui contient un alt ; dans la branche « réponse », un opt.`,R`Trois fragments imbriqués avec leurs gardes entre crochets.`,R`~~~uml
loop [chambre = 1 à 6]
  Passerelle -> Boitier : lire(30001, 2)
  alt [réponse < 200 ms]
    Boitier --> Passerelle : temp, porte
    Passerelle -> API : POST /mesures
    opt [temp < seuilBas ou temp > seuilHaut]
      Passerelle -> API : POST /alertes (hors seuils)
    end
  else [timeout]
    Passerelle -> API : POST /alertes (perte comm)
  end
end
~~~`,4],
['uml',2,'Cardinalités du déploiement','',R`**Q4.** Indiquer les cardinalités des liens : Serveur — Passerelle ; Passerelle — Boîtier capteur ; Serveur — Poste/tablette client. Préciser le protocole de chaque lien.`,R`Combien de chaque côté ? Lis le contexte.`,R`6 chambres, 1 passerelle.`,R`| Lien | Cardinalités | Protocole |
|---|---|---|
| Serveur — Passerelle | 1 — 1 | HTTPS (API REST) sur TCP/IP |
| Passerelle — Boîtier | 1 — 1..6 (≤ 32 sur RS485) | Modbus RTU sur RS485 |
| Serveur — Client | 1 — 0..* | HTTPS |`,2],
['ip',1,'Les VLAN sont-ils assez grands ?','@res',R`**Q5.** Combien d’hôtes peut-on adresser dans les VLAN 30 et 40 ? Le VLAN 40 doit accueillir la passerelle, 8 caméras et le routeur : est-ce suffisant ?`,R`\(2^{32 - \text{CIDR}} - 2\).`,R`/27 → 5 bits ; /28 → 4 bits.`,R`- VLAN 30 /27 : \(2^{5} - 2\) = **30** hôtes.
- VLAN 40 /28 : \(2^{4} - 2\) = **14** hôtes. Besoin : 1 + 8 + 1 = **10 ≤ 14** → **suffisant** (4 adresses libres).`,1],
['ip',2,'Plan du VLAN IOT','@res',R`**Q6.** Pour le VLAN 40, donner : adresse réseau, masque décimal, broadcast, plage utilisable. Vérifier que la passerelle FW est correcte.`,R`/28 → pas de 16.`,R`255.255.255.240.`,R`Réseau **172.16.40.0**, masque **255.255.255.240**, broadcast **172.16.40.15**, plage **172.16.40.1 → 172.16.40.14**. La passerelle **172.16.40.14** est la dernière adresse utilisable → **correcte**.`,2],
['ip',2,'Table de routage du pare-feu FW','@res',R`**Q7.** Compléter la table de routage de FW (destination, masque, passerelle, interface).`,R`Réseaux connectés sans passerelle + route par défaut.`,R`FW a une patte dans chaque VLAN et vers le FAI.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 172.16.10.0 | /24 | Connected | eth1.10 (172.16.10.254) |
| 172.16.20.0 | /24 | Connected | eth1.20 (172.16.20.254) |
| 172.16.30.0 | /27 | Connected | eth1.30 (172.16.30.30) |
| 172.16.40.0 | /28 | Connected | eth1.40 (172.16.40.14) |
| 203.0.113.0 | /30 | Connected | eth0 (203.0.113.2) |
| 0.0.0.0 | /0 | **203.0.113.1** | eth0 |`,3],
['proto',2,'Pourquoi un VLAN IOT ?','@res',R`**Q8.** Justifier (deux arguments) la création d’un VLAN dédié aux objets connectés.`,R`Sécurité et broadcasts.`,R`Ces objets sont souvent peu sécurisés.`,R`1. **Sécurité** : caméras et passerelle sont des équipements **vulnérables** (firmwares peu mis à jour) ; isolés dans leur VLAN, ils ne peuvent joindre que ce que le pare-feu autorise → un objet compromis **n’atteint pas** les postes de la pharmacie.
2. **Domaine de broadcast séparé** et **flux maîtrisés** (matrice de flux), plus une meilleure lisibilité du plan d’adressage.`,2],
['secu',3,'Règles iptables sur FW','@res',R`**Q9.** Seule la passerelle doit pouvoir envoyer des données au serveur FroidSûr, en HTTPS. Les postes de la pharmacie doivent accéder au tableau de bord (HTTPS). Écrire les règles iptables de FW (politique comprise). Justifier la chaîne utilisée.`,R`Le trafic traverse FW entre deux VLAN : quelle chaîne ? -i / -o avec les sous-interfaces.`,R`FORWARD, eth1.40 → eth1.30, eth1.20 → eth1.30, --dport 443.`,R`~~~bash
iptables -P FORWARD DROP
iptables -A FORWARD -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A FORWARD -i eth1.40 -o eth1.30 -s 172.16.40.1 -d 172.16.30.10 -p tcp --dport 443 -j ACCEPT
iptables -A FORWARD -i eth1.20 -o eth1.30 -s 172.16.20.0/24 -d 172.16.30.10 -p tcp --dport 443 -j ACCEPT
~~~
Chaîne **FORWARD** : les paquets **traversent** FW (d’un VLAN à un autre), ils ne lui sont pas destinés. Les caméras (autres IP du VLAN 40) sont bloquées par la politique DROP.`,4],
['proto',3,'DHCP pour la pharmacie','@res',R`**Q10.** Les postes du VLAN 20 doivent recevoir leur configuration du serveur DHCP 172.16.30.5. a) Pourquoi ne la reçoivent-ils pas par défaut ? b) Quelle configuration faut-il sur FW (expliquer) ? c) Donner les paramètres de l’étendue (les adresses .1 à .20 sont fixes).`,R`Le DHCP Discover est un broadcast.`,R`Relais DHCP ; étendue .21 → .253.`,R`a) Le **Discover** est un **broadcast** : il ne traverse **pas** le routeur FW → le serveur du VLAN 30 ne l’entend pas.
b) Un **relais DHCP** sur l’interface eth1.20 de FW (ex : [[isc-dhcp-relay]] ou [[ip helper-address 172.16.30.5]] sur un équipement Cisco) : il retransmet la demande en **unicast** au serveur ; + autoriser UDP 67/68 entre FW et le serveur.
c) Étendue **172.16.20.21 → 172.16.20.253**, masque **255.255.255.0**, passerelle **172.16.20.254**, DNS **172.16.30.5**.`,4],
['secu',3,'Démontrer TLS 1.3 avec PSK','',R`**Q11.** Capture entre la passerelle et le serveur (reconnexion) :
~~~text
Client Hello : supported_versions (TLS 1.3, TLS 1.2), key_share (x25519),
               psk_key_exchange_modes (psk_dhe_ke), pre_shared_key (1 identité)
Server Hello : Version TLS 1.2 (0x0303), Cipher Suite TLS_AES_256_GCM_SHA384 (0x1302),
               supported_versions (TLS 1.3), key_share (x25519), pre_shared_key (Selected Identity: 0)
~~~
Démontrer que la session est en TLS 1.3 avec reprise par PSK et préciser l’intérêt pour la passerelle.`,R`Version réelle = supported_versions du Server Hello ; PSK acceptée = pre_shared_key dans le Server Hello.`,R`Le champ « Version TLS 1.2 » est un leurre de compatibilité.`,R`- **TLS 1.3** : l’extension **supported_versions** du **Server Hello** vaut **TLS 1.3** ; la suite **TLS_AES_256_GCM_SHA384 (0x1302)** est propre à TLS 1.3 (le « TLS 1.2 (0x0303) » est un champ de compatibilité).
- **PSK** : le client propose un ticket (**pre_shared_key**) et le **serveur l’accepte** (**pre_shared_key, Selected Identity: 0**). Mode **psk_dhe_ke** + **key_share** des deux côtés → PSK + ECDHE : **confidentialité persistante** conservée.
- Intérêt : **reconnexion plus rapide** (pas de certificat à renvoyer/vérifier), moins de calculs pour un petit Raspberry Pi qui poste souvent.`,4],
['bus',2,'Trame de lecture Modbus','@mb',R`**Q12.** Écrire (sans le CRC) la trame que la passerelle envoie pour lire la température et l’état de porte de la **chambre 3**.`,R`Esclave, fonction 04 (input registers), départ, quantité.`,R`30001 → offset 0x0000.`,R`[[03 04 00 00 00 02]] + CRC
- 03 : esclave 3 ; 04 : lecture d’**input registers** ; 00 00 : départ (30001) ; 00 02 : deux registres.`,2],
['bus',3,'Décoder la réponse','@mb',R`**Q13.** La réponse est [[03 04 04 FF E2 00 01]] + CRC. Décoder la température et l’état de la porte. Une alerte doit-elle être créée (seuils 2,0 / 8,0 °C) ?`,R`Registre 1 = 0xFFE2, signé sur 16 bits.`,R`0xFFE2 = 65 506 → 65 506 − 65 536.`,R`- 04 = 4 octets de données.
- Registre 30001 = **0xFFE2** : bit de poids fort à 1 → négatif : 65 506 − 65 536 = **−30** → **−3,0 °C**.
- Registre 30002 = **1** → **porte ouverte**.
- −3,0 °C < 2,0 °C → **alerte « température basse »** (risque de **congélation** des vaccins). La porte ouverte est aussi à signaler.`,4],
['bus',2,'Durée d’une requête','@mb',R`**Q14.** Calculer la durée de transmission de la requête de Q12 (8 octets avec CRC) avec le format du DT2.`,R`8E1 = combien de bits par caractère ?`,R`1 start + 8 + 1 parité + 1 stop = 11.`,R`8E1 → **11 bits** par caractère. \(8 \times 11 = 88 \,\text{bits}\) ; 88 / 19 200 ≈ **4,58 ms**.`,2],
['prog',3,'Classe C++ du boîtier','@mb',R`**Q15.** Côté passerelle (C++), écrire la classe [[Chambre]] : attributs privés [[numero]] (int), [[temperature]] (float), [[seuilBas]], [[seuilHaut]] (float) ; constructeur (numéro, seuils) ; mutateur [[setTemperatureRegistre(int16_t reg)]] qui convertit les dixièmes en °C ; méthode [[bool horsSeuils()]].`,R`reg / 10.0 ; comparaison aux deux seuils.`,R`int16_t garde le signe.`,R`~~~cpp
#include <cstdint>
class Chambre {
  private:
    int numero;
    float temperature;
    float seuilBas, seuilHaut;
  public:
    Chambre(int n, float bas, float haut)
        : numero(n), temperature(0), seuilBas(bas), seuilHaut(haut) {}
    void setTemperatureRegistre(int16_t reg) {
        temperature = reg / 10.0f;          // dixièmes -> °C (signe conservé)
    }
    float getTemperature() const { return temperature; }
    bool horsSeuils() const {
        return temperature < seuilBas || temperature > seuilHaut;
    }
};
~~~`,4],
['prog',3,'Conversion signée en Python','@mb',R`**Q16.** La passerelle est finalement codée en Python. Écrire la fonction [[registre_vers_celsius(octet_fort, octet_faible)]] et donner trois tests (dont −3,0 °C et +5,2 °C).`,R`[[int.from_bytes(..., "big", signed=True) / 10]].`,R`+5,2 °C = 52 = 0x0034.`,R`~~~python
def registre_vers_celsius(fort, faible):
    brut = int.from_bytes(bytes([fort, faible]), "big", signed=True)
    return brut / 10

def test_negatif():
    assert registre_vers_celsius(0xFF, 0xE2) == -3.0
def test_positif():
    assert registre_vers_celsius(0x00, 0x34) == 5.2
def test_zero():
    assert registre_vers_celsius(0x00, 0x00) == 0.0
~~~`,4],
['bus',1,'Terminaisons RS485','',R`**Q17.** Le bus RS485 relie la passerelle (local technique) puis les 6 chambres en chaîne. Où placer les résistances de 120 Ω et pourquoi ?`,R`Aux extrémités.`,R`Réflexions du signal.`,R`Aux **deux extrémités** du bus : sur la **passerelle** et sur le **dernier boîtier** (chambre la plus éloignée). Elles **évitent les réflexions** du signal en bout de ligne (adaptation d’impédance du câble) {{cours:Le bus RS485}}.`,1],
['sql',2,'Créer la table Alerte','@bdd',R`**Q18.** Écrire la requête de création de la table **Alerte**.`,R`PK auto-incrémentée, FK vers Chambre, fin peut être NULL.`,R`FOREIGN KEY (idChambre) REFERENCES Chambre(idChambre).`,R`~~~sql
CREATE TABLE Alerte (
  idAlerte INT PRIMARY KEY AUTO_INCREMENT,
  type VARCHAR(20) NOT NULL,
  debut DATETIME NOT NULL,
  fin DATETIME NULL,
  idChambre INT NOT NULL,
  FOREIGN KEY (idChambre) REFERENCES Chambre(idChambre)
);
~~~`,3],
['sql',1,'Enregistrer une mesure','@bdd',R`**Q19.** Écrire la requête qui enregistre : chambre 3, 5,2 °C, porte fermée, le 9 décembre 2026 à 08:00:00.`,R`INSERT, sans idMesure.`,R`porteOuverte = 0.`,R`~~~sql
INSERT INTO Mesure (temperature, porteOuverte, horodatage, idChambre)
VALUES (5.2, 0, '2026-12-09 08:00:00', 3);
~~~`,1],
['sql',3,'Dernière mesure de chaque chambre','@bdd',R`**Q20.** Afficher, pour chaque chambre, son **nom**, sa **dernière température** et l’horodatage correspondant.`,R`Jointure + sous-requête qui cherche le MAX(horodatage) de la même chambre.`,R`WHERE M.horodatage = (SELECT MAX(...) ... WHERE M2.idChambre = M.idChambre).`,R`~~~sql
SELECT C.nom, M.temperature, M.horodatage
FROM Mesure M
JOIN Chambre C ON M.idChambre = C.idChambre
WHERE M.horodatage = (SELECT MAX(M2.horodatage)
                      FROM Mesure M2
                      WHERE M2.idChambre = M.idChambre);
~~~`,4],
['web',2,'Requête de la passerelle','@api',R`**Q21.** Écrire la requête HTTP complète envoyée par la passerelle pour la mesure de Q19 (clé API [[k7f-31aa]]). Quel code attend-elle ?`,R`POST, en-têtes, ligne vide, body JSON.`,R`ts de 08:00 UTC le 9/12/2026 = 1796803200.`,R`~~~http
POST /api/v1/mesures HTTP/1.1
Host: froidsur.chu-tilleuls.local
X-API-Key: k7f-31aa
Content-Type: application/json

{"chambre": 3, "temp": 5.2, "porte": 0, "ts": 1796803200}
~~~
Réponse attendue : **201 Created**.`,3],
['web',2,'Codes d’erreur de l’acquittement','@api',R`**Q22.** Donner le code renvoyé quand : a) un technicien (rôle technicien) tente d’acquitter ; b) le token a expiré ; c) l’alerte 77 est déjà acquittée ; d) l’alerte 9999 n’existe pas ; e) l’acquittement réussit.`,R`401 vs 403 ; 409 = conflit d’état.`,R`Lis la liste des erreurs du DT4.`,R`a) **403** (authentifié mais rôle insuffisant) · b) **401** · c) **409** · d) **404** · e) **200**.`,2],
['secu',2,'Données personnelles et RGPD','@bdd',R`**Q23.** La table Utilisateur stocke les **numéros de téléphone** des pharmaciens pour les SMS d’astreinte. Citer trois obligations RGPD et une mesure technique.`,R`Finalité, minimisation, information, conservation, sécurité.`,R`Un numéro de téléphone est une donnée personnelle.`,R`- **Finalité** limitée : envoi des alertes d’astreinte uniquement (pas d’autre usage).
- **Information** des agents et **minimisation** (seulement le numéro utile).
- **Durée de conservation** : supprimer le numéro au départ de l’agent ; inscription au **registre des traitements**.
- Mesure technique : **accès restreint** (moindre privilège), **chiffrement** en transit (TLS) et des sauvegardes, journalisation des accès.`,2],
['phys',1,'Courant à 4 °C','@capt',R`**Q24.** Quel courant délivre le transmetteur lorsque la température vaut **+4 °C** ?`,R`\(I = 4 + \dfrac{T - T_{\min}}{T_{\max} - T_{\min}} \times 16\).`,R`\((4 + 50)/100 \times 16\).`,R`\(I = 4 + (4 - (-50)) / (50 - (-50)) \times 16 = 4 + 54/100 \times 16 = 4 + 8{,}64\) = **12,64 mA**.`,1],
['phys',2,'Valeur lue par le CAN','@capt',R`**Q25.** Calculer la tension aux bornes de la résistance pour +4 °C, puis la valeur N renvoyée par le CAN.`,R`\(U = R \times I\) ; \(N = U / q\).`,R`\(q = 5/1024 \approx 4{,}883 \,\text{mV}\).`,R`\(U = 250 \times 0{,}01264\) = **3,16 V** ; \(N = 3{,}16 / (5/1024) = 3{,}16 \times 204{,}8\) ≈ **647**.`,2],
['phys',3,'Précision suffisante ?','@capt',R`**Q26.** Calculer l’écart de température correspondant à **un pas** du CAN. L’exigence « ≤ 0,5 °C » est-elle respectée côté conversion ? Citer une autre source d’erreur.`,R`Plage de tension utile pour 100 °C : de 1 V à 5 V.`,R`4 V ↔ 100 °C ; q = 4,883 mV.`,R`- 4 mA → 1 V ; 20 mA → 5 V : **4 V pour 100 °C** → 40 mV/°C.
- 1 pas \(= \dfrac{4{,}883\,\text{mV}}{40\,\text{mV/°C}} \approx 0{,}12\) °C < 0,5 °C ✓ (résolution suffisante).
- Autres erreurs : **tolérance de la résistance** de 250 Ω (1 % → 0,04 V à 4 V), précision du **transmetteur** et de la **sonde**, dérive de **Vref** → étalonner la chaîne (la résolution n’est pas la précision).`,4],
['wifi',3,'Couverture Wi-Fi près des chambres','@capt',R`**Q27.** L’AP (5180 MHz) émet **17 dBm** avec une antenne de **3 dBi** ; la tablette (0 dBi) est à **15 m**, derrière une porte métallique (**20 dB**). Calculer la puissance reçue \((\text{FSPL} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44)\) et conclure pour un objectif de **−67 dBm**.`,R`\(20\log(0{,}015) \approx -36{,}48\) ; \(20\log(5180) \approx 74{,}29\).`,R`Prx = Ptx + G − FSPL − pertes.`,R`FSPL = −36,48 + 74,29 + 32,44 ≈ **70,25 dB**.
Prx = 17 + 3 + 0 − 70,25 − 20 ≈ **−70,3 dBm** < −67 dBm → **insuffisant**.
Solutions : ajouter un **AP dans le couloir** des chambres froides (supprime l’obstacle métallique), ou utiliser la 2,4 GHz (moins de pertes) pour cette zone.`,4]
]});

REV.blancs.push({
id:2,color:'#a78bfa',
title:'Médiathèques « Lire Ensemble » — Réseau intercommunal et prêt RFID',
pitch:'VLSM, VPN site-à-site, Wi-Fi public, RFID, UML, SQL des emprunts, API REST, JWT, RGPD, fibre FTTH.',
ctx:R`Le réseau **Lire Ensemble** regroupe **3 médiathèques** : le **Siège** (centre-ville), l’**Annexe Nord** et l’**Annexe Sud**. Les documents sont équipés d’**étiquettes RFID** ; les adhérents empruntent sur des **automates de prêt** et rendent leurs documents dans une **boîte de retour** automatisée.
Le projet prévoit :
- un **plan d’adressage unique** pour les trois sites, reliés par des **VPN IPsec site-à-site** au pare-feu du siège ;
- un **Wi-Fi public** gratuit dans chaque site, isolé du réseau interne ;
- une **base de données** centrale des emprunts et une **API REST** utilisée par le catalogue en ligne et l’application mobile.
Vous intervenez comme technicien(ne) réseau et développement.`,
docOrder:['plan','rfid','bdd','api'],
docs:{
plan:['DT1 — Besoins d’adressage et topologie',R`Bloc d’adresses attribué : **192.168.64.0/22**.
| Site | Hôtes à prévoir |
|---|---|
| Siège | 400 |
| Annexe Nord | 120 |
| Annexe Sud | 60 |
Les annexes rejoignent le siège par des tunnels IPsec. Sur le routeur du siège : interface **tun0 = 10.255.0.1/30** (Nord = 10.255.0.2) et **tun1 = 10.255.0.5/30** (Sud = 10.255.0.6) ; accès Internet par **wan0 = 81.12.4.2/29**, FAI = **81.12.4.1**.
Wi-Fi public : jusqu’à **300 appareils simultanés** au siège, durée moyenne de visite **1 h 30**.`],
rfid:['DT2 — Étiquettes et automates RFID',R`- Étiquettes **HF 13,56 MHz**, norme **ISO 15693** (lecture jusqu’à ≈ 1 m sur les automates), **UID de 64 bits** (ex : [[E0 04 01 50 2B 3C 4D 5E]]), mémoire réinscriptible + **bit antivol (EAS)**.
- Les automates lisent **plusieurs documents posés en pile** en une seule fois.
- La boîte de retour envoie à son PC un message série **9600 8N1** de 20 caractères par document.`],
bdd:['DT3 — Schéma de la base « pret »',R`~~~text
Site (idSite PK INT, nom VARCHAR(30))
Adherent (idAdh PK INT, nom VARCHAR(40), prenom VARCHAR(40), email VARCHAR(80), dateFinAdhesion DATE)
Document (idDoc PK INT, titre VARCHAR(120), type VARCHAR(15), uidRfid VARCHAR(16), #idSite FK → Site)
Emprunt (idEmprunt PK INT AUTO_INCREMENT, dateEmprunt DATE, dateRetourPrevue DATE, dateRetour DATE NULL,
         #idAdh FK → Adherent, #idDoc FK → Document)
~~~`],
api:['DT4 — API « Lire Ensemble »',R`Base [[https://api.lire-ensemble.fr/v2]]. Authentification : [[POST /auth]] → [[{"token": "<JWT>", "expires_in": 14400}]] puis [[Authorization: Bearer <JWT>]].
| Requête | Description |
|---|---|
| GET /catalogue?titre=…&type=…&page=… | recherche |
| POST /emprunts | body [[{"adherent": 5012, "document": 8841}]] |
| PATCH /emprunts/{id} | body [[{"dateRetour": "2026-12-09"}]] |
| GET /adherents/{id}/emprunts?enCours=true | emprunts en cours |
Erreurs : 400, 401, 403 (adhésion expirée), 404, **409 (document déjà emprunté)**.`]
},
parts:{1:'Partie A — Réseau multi-sites',9:'Partie B — Identification RFID',14:'Partie C — Modélisation UML',17:'Partie D — Base de données',22:'Partie E — API, application et sécurité',26:'Partie F — Physique'},
q:[
['ip',3,'Plan d’adressage VLSM','@plan',R`**Q1.** Découper **192.168.64.0/22** pour les trois sites (VLSM, du plus grand au plus petit). Donner pour chacun : réseau/CIDR, masque décimal, plage, broadcast.`,R`400 → 9 bits ; 120 → 7 bits ; 60 → 6 bits.`,R`/23 = 255.255.254.0 sur deux valeurs du 3ᵉ octet.`,R`| Site | Réseau | Masque | Plage | Broadcast |
|---|---|---|---|---|
| Siège (400) | **192.168.64.0/23** | 255.255.254.0 | 192.168.64.1 → 192.168.65.254 | 192.168.65.255 |
| Nord (120) | **192.168.66.0/25** | 255.255.255.128 | .66.1 → .66.126 | 192.168.66.127 |
| Sud (60) | **192.168.66.128/26** | 255.255.255.192 | .66.129 → .66.190 | 192.168.66.191 |
\(2^{9} - 2 = 510 \geq 400\) ; \(2^{7} - 2 = 126 \geq 120\) ; \(2^{6} - 2 = 62 \geq 60\). Reste libre : 192.168.66.192 → 192.168.67.255.`,6],
['ip',3,'Table de routage du siège','@plan',R`**Q2.** Compléter la table de routage du routeur du siège (son LAN a l’adresse 192.168.64.1).`,R`3 réseaux connectés (LAN, 2 tunnels, WAN) + 2 routes vers les annexes + défaut.`,R`Passerelle vers Nord = 10.255.0.2.`,R`| Destination | Masque | Passerelle | Interface |
|---|---|---|---|
| 192.168.64.0 | /23 | Connected | lan0 (192.168.64.1) |
| 10.255.0.0 | /30 | Connected | tun0 (10.255.0.1) |
| 10.255.0.4 | /30 | Connected | tun1 (10.255.0.5) |
| 81.12.4.0 | /29 | Connected | wan0 (81.12.4.2) |
| 192.168.66.0 | /25 | 10.255.0.2 | tun0 |
| 192.168.66.128 | /26 | 10.255.0.6 | tun1 |
| 0.0.0.0 | /0 | 81.12.4.1 | wan0 |
> Piège : le 2ᵉ tunnel est le réseau **10.255.0.4/30** (et non .0.5).`,5],
['secu',2,'VPN site-à-site : authentification','@plan',R`**Q3.** Les tunnels IPsec peuvent s’authentifier par **clé pré-partagée** ou par **certificats**. Lequel recommander ? Le VPN suffit-il à protéger le LAN du siège d’une annexe compromise ?`,R`Révocation ; le VPN protège le transport.`,R`Les ACL s’appliquent toujours à l’intérieur.`,R`**Certificats** (émis par une CA interne) : révocables individuellement (CRL), pas de secret partagé à diffuser, plus robustes {{cours:CIEL2-U4-2-PKI}}.
**Non** : le VPN **chiffre le transport** mais n’autorise pas tout ; il faut des **règles de filtrage** sur les interfaces tunnel (seuls les flux utiles : API, DNS, impression…).`,2],
['wifi',2,'Wi-Fi public isolé','@plan',R`**Q4.** Proposer la configuration du Wi-Fi public : SSID/VLAN, sécurité, isolation et règles de filtrage (en liste blanche).`,R`VLAN dédié, portail captif, isolation client, Internet seulement.`,R`Pas de règle vers le LAN.`,R`- SSID **« LireEnsemble-Public »** → **VLAN dédié** (ex : VLAN 90), sous-réseau séparé du plan interne.
- **Portail captif** (acceptation des CGU) + **isolation des clients** (pas de communication entre appareils).
- Règles : **Pass** DNS (53) vers le résolveur, **Pass** 80/443 vers Internet ; **Block** vers les réseaux privés (192.168.64.0/22, 10.0.0.0/8…) ; **Block** par défaut.`,3],
['wifi',1,'Bande de fréquences en salle de lecture','',R`**Q5.** En salle de lecture (beaucoup d’usagers avec des smartphones récents), pourquoi activer le **band steering** vers 5 GHz ?`,R`Capacité et nombre de canaux.`,R`La 2,4 GHz n’a que 3 canaux sans chevauchement.`,R`La 5 GHz offre **plus de canaux sans chevauchement** et **plus de débit** ; le band steering y **oriente les appareils bi-bandes**, laissant la 2,4 GHz (3 canaux, interférences) aux anciens appareils → meilleure capacité pour tous.`,1],
['ip',3,'Dimensionner le Wi-Fi public','@plan',R`**Q6.** a) Quel masque pour le sous-réseau du Wi-Fi public du siège ? b) Proposer une durée de bail DHCP et justifier.`,R`300 + 1 passerelle.`,R`\(2^{9} - 2 = 510\).`,R`a) 301 adresses → 9 bits → **/23** (510 hôtes), ex : 10.90.0.0/23.
b) Bail **court (≈ 2 h)**, proche de la durée de visite (1 h 30) : les adresses des visiteurs partis sont **libérées rapidement** ; un bail de 8 jours épuiserait l’étendue.`,3],
['proto',1,'Enregistrements DNS du catalogue','',R`**Q7.** Le catalogue est servi par le serveur **web01.lire-ensemble.fr** (IP publique 81.12.4.3). On veut que **catalogue.lire-ensemble.fr** y mène. Quels enregistrements créer ?`,R`Un A pour le serveur, un alias pour le nom public.`,R`CNAME → A.`,R`[[web01 IN A 81.12.4.3]] et [[catalogue IN CNAME web01.lire-ensemble.fr.]]`,1],
['proto',2,'NAT du siège','@plan',R`**Q8.** Le siège dispose du bloc public **81.12.4.0/29**. a) Combien d’adresses publiques utilisables ? b) Quel type de NAT pour les postes ? Pour rendre web01 joignable ?`,R`/29 → 6 hôtes.`,R`PAT pour les postes, NAT statique pour le serveur.`,R`a) \(2^{3} - 2\) = **6** (81.12.4.1 → .6), dont le FAI (.1) et le routeur (.2).
b) Postes et Wi-Fi : **PAT** (une IP publique partagée) ; serveur web01 : **NAT statique** (81.12.4.3 ↔ son IP privée en DMZ) ou redirection du port 443.`,2],
['bus',2,'Lecture d’une pile de documents','@rfid',R`**Q9.** a) Pourquoi l’automate peut-il lire une **pile** de documents alors qu’un badge NFC de paiement ne se lit qu’à quelques cm ? b) Quel mécanisme évite que les réponses des étiquettes se mélangent ?`,R`Norme et portée ; anticollision.`,R`ISO 15693 « vicinity » ≈ 1 m.`,R`a) Les étiquettes sont en **ISO 15693** (cartes de « voisinage », lecture jusqu’à **≈ 1 m**), alors que le paiement utilise l’**ISO 14443/NFC** (≤ 10 cm) ; même fréquence **13,56 MHz**.
b) L’**anticollision** : le lecteur interroge et **sélectionne les étiquettes une par une** grâce à leur UID.`,2],
['sql',3,'UID RFID dans la base',R`@rfid
@bdd`,R`**Q10.** a) Justifier le type [[VARCHAR(16)]] de la colonne uidRfid. b) Écrire la requête qui retrouve le titre et le site du document dont l’UID est [[E00401502B3C4D5E]].`,R`64 bits = 8 octets.`,R`Jointure Document–Site.`,R`a) 64 bits = **8 octets** = **16 caractères** hexadécimaux.
b)
~~~sql
SELECT D.titre, S.nom
FROM Document D
JOIN Site S ON D.idSite = S.idSite
WHERE D.uidRfid = 'E00401502B3C4D5E';
~~~`,3],
['bus',1,'Message de la boîte de retour','@rfid',R`**Q11.** Calculer la durée d’envoi d’un message de 20 caractères en 9600 8N1, et le nombre maximal de messages par seconde.`,R`10 bits par caractère.`,R`\(20 \times 10 / 9600\).`,R`\(20 \times 10 = 200 \,\text{bits}\) → 200 / 9600 ≈ **20,8 ms** ; 960 caractères/s → **48 messages/s** au maximum.`,1],
['bus',1,'Conversion d’un octet d’UID','@rfid',R`**Q12.** Convertir en binaire et en décimal les deux premiers octets de l’UID [[E0 04]].`,R`E = 14, 0 = 0.`,R`Un chiffre hexa = 4 bits.`,R`0xE0 = **1110 0000** = **224** ; 0x04 = **0000 0100** = **4**. (0xE004 sur 16 bits = 57 348.) Le préfixe E0 identifie une étiquette ISO 15693.`,1],
['secu',2,'Le bit antivol','@rfid',R`**Q13.** L’étiquette contient un **bit antivol (EAS)** activé quand le document est en rayon et désactivé lors du prêt. Quel risque si n’importe quel lecteur peut écrire ce bit ? Proposer une parade.`,R`Écriture non protégée.`,R`Mot de passe d’écriture / verrouillage.`,R`Un voleur muni d’un lecteur (ou d’un smartphone compatible) pourrait **désactiver l’antivol** et sortir avec le document. Parade : **protéger l’écriture** du bit par **mot de passe/clé** (fonction de verrouillage de l’étiquette), ou vérifier côté **portique** l’état du prêt **en base** (UID lu → emprunt enregistré ?).`,2],
['uml',2,'Cas d’utilisation de l’automate','',R`**Q14.** « L’**adhérent** emprunte des documents ; emprunter **nécessite toujours** de l’identifier (carte). Il **peut** imprimer un ticket récapitulatif. Le **bibliothécaire** peut faire tout ce que fait un adhérent et en plus **prolonger** un prêt. » Écrire le diagramme.`,R`include, extend, héritage d’acteurs.`,R`Le triangle est côté Adhérent.`,R`~~~uml
Adherent -- (Emprunter des documents)
(Emprunter des documents) ..> (Identifier l'adhérent) : <<include>>
(Imprimer un ticket) ..> (Emprunter des documents) : <<extend>>
Bibliothecaire --|> Adherent
Bibliothecaire -- (Prolonger un prêt)
~~~`,3],
['uml',3,'Séquence d’un emprunt','@api',R`**Q15.** Décrire la séquence de l’automate : il identifie l’adhérent ([[POST /auth]]) ; **si** l’adhésion est expirée, il affiche un refus ; **sinon**, **pour chaque** document de la pile, il envoie [[POST /emprunts]] ; si l’API répond 409, il affiche « document déjà emprunté ».`,R`alt [expirée]/[else] contenant un loop qui contient un opt.`,R`Gardes entre crochets.`,R`~~~uml
Automate -> API : POST /auth
API --> Automate : token + statut
alt [adhésion expirée]
  Automate -> Automate : afficherRefus()
else [adhésion valide]
  loop [pour chaque document lu]
    Automate -> API : POST /emprunts
    API --> Automate : 201 ou 409
    opt [code = 409]
      Automate -> Automate : afficher("déjà emprunté")
    end
  end
end
~~~`,4],
['uml',2,'Diagramme de classes','@bdd',R`**Q16.** Donner les multiplicités entre **Adherent**, **Emprunt** et **Document** (un emprunt concerne un document ; un adhérent peut avoir zéro ou plusieurs emprunts ; un document a été emprunté zéro ou plusieurs fois).`,R`Emprunt est au milieu.`,R`Écrire le nombre près de la classe comptée.`,R`Adherent **1** —— **0..*** Emprunt **0..*** —— **1** Document.
Chaque emprunt relie **un** adhérent et **un** document ; les FK idAdh et idDoc sont dans Emprunt.`,2],
['sql',3,'Documents en retard','@bdd',R`**Q17.** Afficher le nom, le prénom, l’e-mail des adhérents et le titre des documents **en retard** (non rendus et date prévue dépassée), du plus ancien retard au plus récent.`,R`3 tables, dateRetour IS NULL, comparaison à la date du jour (CURDATE()).`,R`ORDER BY dateRetourPrevue ASC.`,R`~~~sql
SELECT A.nom, A.prenom, A.email, D.titre, E.dateRetourPrevue
FROM Emprunt E
JOIN Adherent A ON E.idAdh = A.idAdh
JOIN Document D ON E.idDoc = D.idDoc
WHERE E.dateRetour IS NULL
  AND E.dateRetourPrevue < CURDATE()
ORDER BY E.dateRetourPrevue ASC;
~~~`,4],
['sql',1,'Enregistrer un emprunt','@bdd',R`**Q18.** L’adhérent 5012 emprunte le document 8841 le 9 décembre 2026 pour 21 jours (retour prévu le 30 décembre 2026). Écrire la requête.`,R`INSERT, dateRetour reste NULL.`,R`Pas d’idEmprunt.`,R`~~~sql
INSERT INTO Emprunt (dateEmprunt, dateRetourPrevue, idAdh, idDoc)
VALUES ('2026-12-09', '2026-12-30', 5012, 8841);
~~~`,1],
['sql',2,'Enregistrer un retour','@bdd',R`**Q19.** La boîte de retour lit le document 8841 le 15 décembre 2026. Écrire la requête qui enregistre le retour. Pourquoi ne faut-il **pas** utiliser INSERT ?`,R`L’emprunt existe déjà.`,R`Cibler l’emprunt en cours de ce document.`,R`~~~sql
UPDATE Emprunt
SET dateRetour = '2026-12-15'
WHERE idDoc = 8841 AND dateRetour IS NULL;
~~~
L’emprunt **existe déjà** : on **modifie** sa ligne (UPDATE). Un INSERT créerait une **nouvelle** ligne et l’emprunt resterait « en cours ».`,2],
['sql',3,'Statistiques par site','@bdd',R`**Q20.** Afficher pour chaque site le **nombre d’emprunts** réalisés en **2026**, du plus grand au plus petit.`,R`Emprunt → Document → Site, GROUP BY site.`,R`YEAR(dateEmprunt) = 2026 ou BETWEEN.`,R`~~~sql
SELECT S.nom, COUNT(*) AS nbEmprunts
FROM Emprunt E
JOIN Document D ON E.idDoc = D.idDoc
JOIN Site S ON D.idSite = S.idSite
WHERE E.dateEmprunt BETWEEN '2026-01-01' AND '2026-12-31'
GROUP BY S.idSite, S.nom
ORDER BY nbEmprunts DESC;
~~~`,4],
['secu',2,'RGPD et historique de lecture','@bdd',R`**Q21.** L’historique des emprunts révèle les goûts et opinions des adhérents. Quelles règles appliquer à la table Emprunt ? Proposer une requête de purge cohérente.`,R`Minimisation, durée de conservation, anonymisation.`,R`On garde les statistiques, pas les noms.`,R`- **Durée de conservation limitée** : une fois le document rendu (et les éventuelles pénalités soldées), le lien adhérent ↔ document n’est plus nécessaire (ex : au bout de 4 mois).
- **Anonymiser** pour garder des statistiques (supprimer idAdh), accès restreint.
~~~sql
UPDATE Emprunt SET idAdh = NULL
WHERE dateRetour IS NOT NULL AND dateRetour < CURDATE() - INTERVAL 4 MONTH;
~~~
(Nécessite que idAdh accepte NULL ; sinon DELETE après agrégation des statistiques.)`,3],
['web',2,'Recherche dans le catalogue','@api',R`**Q22.** Écrire l’URL qui cherche les **DVD** dont le titre contient « **été 85** », page 2. Que se passe-t-il avec les caractères spéciaux ?`,R`Paramètres après ?, séparés par &.`,R`espace → %20 ; é → %C3%A9.`,R`[[https://api.lire-ensemble.fr/v2/catalogue?titre=%C3%A9t%C3%A9%2085&type=DVD&page=2]]
Les caractères non autorisés dans une URL sont **encodés** (UTF-8 en %XX) : é → %C3%A9, espace → %20.`,2],
['web',2,'Codes de l’API de prêt','@api',R`**Q23.** Donner le code HTTP renvoyé par [[POST /emprunts]] si : a) succès ; b) le document est déjà emprunté ; c) l’adhésion est expirée ; d) le corps JSON est mal formé ; e) aucun token.`,R`Lis la liste du DT4.`,R`Création = 201.`,R`a) **201** · b) **409** · c) **403** · d) **400** · e) **401**.`,2],
['web',3,'Durée de validité du token','@api',R`**Q24.** Un token est délivré à **1796803200** (9/12/2026 08:00 UTC) avec [[expires_in = 14400]]. a) Jusqu’à quelle heure (UTC et Paris) est-il valable ? b) Pourquoi ne pas donner un token valable un an ?`,R`14 400 s = ? h.`,R`Un token volé reste utilisable jusqu’à expiration.`,R`a) 14 400 / 3600 = **4 h** → **12:00 UTC**, soit **13:00** à Paris ; timestamp de fin 1 796 817 600.
b) Un token **volé** resterait utilisable **toute l’année** ; une durée courte limite la fenêtre d’abus (on utilise un *refresh token* révocable pour prolonger).`,3],
['prog',3,'Script de relance des retards','@api',R`**Q25.** Écrire une fonction Python [[nb_retards(token, id_adh)]] qui appelle [[GET /adherents/{id}/emprunts?enCours=true]] et renvoie le nombre d’emprunts dont [["retourPrevu"]] (format "AAAA-MM-JJ") est **avant aujourd’hui**. Gérer le cas 401.`,R`requests.get + headers Bearer ; date.fromisoformat ; date.today().`,R`Lever une exception ou renvoyer None si 401.`,R`~~~python
import requests
from datetime import date

API = "https://api.lire-ensemble.fr/v2"

def nb_retards(token, id_adh):
    rep = requests.get(f"{API}/adherents/{id_adh}/emprunts",
                       params={"enCours": "true"},
                       headers={"Authorization": "Bearer " + token},
                       timeout=5)
    if rep.status_code == 401:
        return None                      # token absent ou expiré : se réauthentifier
    rep.raise_for_status()
    aujourd_hui = date.today()
    return sum(1 for e in rep.json()
               if date.fromisoformat(e["retourPrevu"]) < aujourd_hui)
~~~`,4],
['phys',2,'Débit du VPN','',R`**Q26.** L’annexe Sud télécharge chaque nuit une mise à jour du catalogue de **120 Mo** à travers un VPN dont le débit utile est de **20 Mbit/s**. Durée ?`,R`Convertir les Mo en Mbit.`,R`\(120 \times 8\).`,R`\(120 \,\text{Mo} \times 8\) = **960 Mbit** ; 960 / 20 = **48 s**.`,2],
['phys',1,'Puissance d’un AP','',R`**Q27.** Un point d’accès émet **100 mW**. Exprimer cette puissance en dBm. Que devient-elle si on la divise par 2 ?`,R`\(10\log(100)\).`,R`÷ 2 = −3 dB.`,R`\(10\log(100 \,\text{mW} / 1 \,\text{mW})\) = **20 dBm** ; divisée par 2 : **17 dBm** (50 mW).`,1],
['phys',3,'Bilan optique FTTH','',R`**Q28.** L’annexe Nord est raccordée en fibre (FTTH). L’équipement du FAI émet **+3 dBm** ; un coupleur **1:32** introduit **17 dB** de pertes ; la fibre fait **12 km** à **0,35 dB/km** ; **4 connecteurs** à 0,5 dB. Sensibilité du boîtier : **−28 dBm**. Calculer la puissance reçue et la marge. Justifier l’ordre de grandeur de la perte du coupleur.`,R`Additionne toutes les pertes en dB.`,R`\(10\log(32) \approx 15 \,\text{dB}\).`,R`Pertes : \(17 + 12 \times 0{,}35 + 4 \times 0{,}5 = 17 + 4{,}2 + 2\) = **23,2 dB**.
Prx = 3 − 23,2 = **−20,2 dBm** ; marge = −20,2 − (−28) = **7,8 dB** ✓.
Un coupleur 1:32 partage la puissance en 32 : **\(10\log(32) \approx 15 \,\text{dB}\)** de perte « théorique », + ≈ 2 dB de pertes d’insertion → ≈ 17 dB.`,4]
]});
