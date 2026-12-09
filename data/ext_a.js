/* ===================== EXERCICES SUPPLÉMENTAIRES (lot A) : UML, SQL, IP, protocoles ===================== */
REV.more('uml',[
[2,'Station de lavage connectée','',R`« Le **client** lance un programme de lavage. Lancer un programme **nécessite toujours** de **payer** (CB ou jetons). **S’il le souhaite**, le client peut ajouter l’option **cire**. Le paiement par CB est validé par le **serveur bancaire**. Le **gérant** consulte le chiffre d’affaires. »
**Q.** Écrire le diagramme de cas d’utilisation (relations et sens).`,R`Qui sont les acteurs (dont un système externe) ? Quelle action est obligatoire, laquelle est optionnelle ?`,R`« nécessite toujours » → include ; « s’il le souhaite » → extend.`,R`~~~uml
Client -- (Lancer un programme)
(Lancer un programme) ..> (Payer) : <<include>>
(Ajouter l'option cire) ..> (Lancer un programme) : <<extend>>
(Payer) -- ServeurBancaire
Gerant -- (Consulter le chiffre d'affaires)
~~~
- **include** de la base (Lancer) **vers** Payer : obligatoire.
- **extend** de l’option (cire) **vers** la base.
- Le **serveur bancaire** est un **acteur secondaire** (système externe), à l’extérieur du rectangle.`,3],
[2,'Lire un déploiement','',R`~~~uml
node "PC supervision" <<device>> {
  artifact "scada.exe"
}
node "Serveur VM Debian" <<device>> {
  node "MariaDB" <<executionEnvironment>>
  node "Apache + PHP" <<executionEnvironment>>
}
node "Automate M221" <<device>>
"PC supervision" "1" -- "1" "Serveur VM Debian" : <<HTTPS>>
"PC supervision" "1" -- "1..4" "Automate M221" : <<Modbus TCP>>
~~~
**Q.** a) Combien de nœuds matériels ? b) Où tourne la base de données ? c) Combien d’automates au maximum ? d) Quel port TCP utilise le lien avec les automates ?`,R`Compte les « device », lis les cardinalités et le protocole.`,R`Modbus TCP = port 502.`,R`a) **3** nœuds matériels (PC, serveur, automate) ; MariaDB et Apache sont des **environnements d’exécution**.
b) Dans **MariaDB**, sur le **serveur VM Debian**.
c) Cardinalité **1..4** → **4 automates** au maximum.
d) **TCP 502** (Modbus TCP).`,2],
[2,'Le fragment break','',R`~~~uml
loop [i = 1 à 10]
  Maitre -> Capteur : lire()
  Capteur --> Maitre : valeur
  break [valeur > 90]
    Maitre -> Alarme : declencher()
  end
end
~~~
**Q.** Que se passe-t-il si la 4ᵉ lecture renvoie 95 ? Combien de [[lire()]] sont envoyés ? Équivalent en code ?`,R`break = on sort de la boucle englobante après avoir exécuté son contenu.`,R`Comme un break dans un for.`,R`Au 4ᵉ tour, la garde [[valeur > 90]] est vraie : le contenu du **break** s’exécute (**déclenchement de l’alarme**) puis on **sort de la boucle**. Seulement **4** [[lire()]] sont envoyés (au lieu de 10).
~~~cpp
for (int i = 1; i <= 10; i++) {
    float v = capteur.lire();
    if (v > 90) { alarme.declencher(); break; }
}
~~~`,2],
[2,'Classe depuis une description','',R`« Un **Thermostat** a une **consigne** (°C, à une décimale), une **température mesurée** et un **état** de chauffe (vrai/faux). On peut **régler la consigne**, **lire la température** et **réguler** : la méthode réguler allume la chauffe si la mesure est inférieure à la consigne moins 0,5 °C. »
**Q.** Représenter la classe UML (visibilités et types).`,R`Attributs privés, méthodes publiques.`,R`Trois attributs, trois méthodes.`,R`| Thermostat |
|---|
| - consigne : float |
| - mesure : float |
| - chauffe : bool |
| + setConsigne(c : float) : void |
| + getMesure() : float |
| + reguler() : void |
On peut ajouter [[+ Thermostat(c : float)]] comme constructeur.`,2],
[2,'Exigences fonctionnelles ou non ?','',R`Classer en **fonctionnelle** (ce que fait le système) ou **non fonctionnelle** (comment / avec quelle qualité) :
1. Le système envoie un SMS si la température dépasse 8 °C.
2. Le boîtier fonctionne entre −20 °C et +50 °C.
3. L’interface web répond en moins de 2 s.
4. Le technicien peut modifier les seuils d’alarme.
5. Les communications sont chiffrées en TLS 1.2 minimum.`,R`Une action du système ou une contrainte de qualité ?`,R`Performance, environnement, sécurité = non fonctionnelles.`,R`- **Fonctionnelles** : 1 (envoyer un SMS), 4 (modifier les seuils).
- **Non fonctionnelles** : 2 (environnement), 3 (performance), 5 (sécurité).
Toutes doivent être **mesurables** pour pouvoir être vérifiées (verify).`,2],
[3,'Séquence → Python','',R`~~~uml
loop [pour chaque capteur c de la liste]
  Passerelle -> API : POST /mesures (c.lire())
  alt [code = 201]
    Passerelle -> Passerelle : envoyes += 1
  else [code = 401]
    Passerelle -> API : POST /login
    API --> Passerelle : nouveau token
  else
    Passerelle -> Journal : ecrire(erreur)
  end
end
~~~
**Q.** Écrire la fonction Python [[cycle(capteurs, api)]] correspondante. On dispose de [[api.post_mesure(v)]] (renvoie le code HTTP), [[api.login()]] et [[journal(msg)]].`,R`loop → for ; alt à 3 branches → if / elif / else.`,R`Renvoyer le compteur envoyes.`,R`~~~python
def cycle(capteurs, api):
    envoyes = 0
    for c in capteurs:                 # loop
        code = api.post_mesure(c.lire())
        if code == 201:                # [code = 201]
            envoyes += 1
        elif code == 401:              # [code = 401]
            api.login()
        else:                          # else
            journal("erreur HTTP " + str(code))
    return envoyes
~~~`,4],
[3,'Quatre erreurs dans un diagramme','',R`Description d’un diagramme fait par un élève (contrôle d’accès) :
- l’acteur **Lecteur de badge** est relié au cas « Ouvrir la porte » ;
- le cas s’appelle « **Porte** » ;
- [[(Vérifier le badge) ..> (Ouvrir la porte) : <<include>>]] alors qu’ouvrir exige toujours de vérifier ;
- un trait relie directement l’acteur **Salarié** à l’acteur **Gardien**.
**Q.** Trouver et corriger les 4 erreurs.`,R`Acteur interne ? Nom à l’infinitif ? Sens de l’include ? Lien entre acteurs ?`,R`Entre acteurs, seule la généralisation est permise.`,R`1. Le **lecteur de badge** fait partie du système : ce n’est **pas un acteur** (l’acteur est le Salarié).
2. Un cas d’utilisation est un **verbe** : « **Ouvrir la porte** » et non « Porte ».
3. include **inversé** : [[(Ouvrir la porte) ..> (Vérifier le badge) : <<include>>]] (de la base vers l’obligatoire).
4. Deux acteurs ne se relient **pas par une association** ; seule une **généralisation** (héritage) est possible, si l’un « est une sorte » de l’autre.`,4],
[3,'Du schéma SQL au diagramme de classes','@badge',R`**Q.** À partir du schéma « controle_acces », proposer le diagramme de classes (classes, attributs principaux, associations et multiplicités). Que devient la table **Droit** ?`,R`Une table = une classe, une FK = une association.`,R`Droit est une table d’association n-n : en UML c’est une simple association multiple.`,R`- **Salarie** 1 —— 0..* **Badge** (un salarié peut avoir eu plusieurs badges, un badge appartient à un salarié).
- **Salarie** 0..* —— 0..* **Porte** : association « a le droit d’ouvrir » → c’est la table **Droit** (en UML, **pas de classe**, juste l’association n-n).
- **Badge** 1 —— 0..* **Passage** ; **Porte** 1 —— 0..* **Passage**.
Les clés étrangères **disparaissent** du diagramme de classes : elles sont remplacées par les associations.`,4],
[3,'Fragment par et temps total','',R`~~~uml
par
  Serveur -> CapteurA : lire()   ' 120 ms
else
  Serveur -> CapteurB : lire()   ' 80 ms
else
  Serveur -> CapteurC : lire()   ' 200 ms
end
Serveur -> BDD : INSERT (3 valeurs)   ' 30 ms
~~~
**Q.** a) Que signifie le fragment **par** ? b) Durée totale d’un cycle ? c) Et si on enchaînait les trois lectures l’une après l’autre ?`,R`par = en parallèle : on attend la plus longue.`,R`max(120, 80, 200) + 30.`,R`a) **par** = les compartiments s’exécutent **en parallèle** (en même temps).
b) On attend la **plus longue** : max(120, 80, 200) = 200 ms, puis l’insertion : **230 ms**.
c) En séquence : 120 + 80 + 200 + 30 = **430 ms** → le parallélisme fait gagner 200 ms.`,3],
[3,'Déploiement + calcul de débit','',R`Un maître RS485 interroge **32 esclaves** à **9600 bit/s, 8N1**. Chaque échange = requête de **8 octets** + réponse de **9 octets** ; on néglige les silences et temps de traitement.
**Q.** a) Indiquer les cardinalités du lien Maître—Esclave. b) Durée d’un cycle complet ? c) L’exigence « chaque capteur est lu au moins une fois par seconde » est-elle respectée ?`,R`10 bits par caractère à 9600 bit/s.`,R`\((8 + 9) \times 32 \times 10 / 9600\).`,R`a) Maître **1** —— **1..32** Esclaves.
b) \((8 + 9) \times 32 = 544 \,\text{octets} \times 10 \,\text{bits} = 5440 \,\text{bits}\) → 5440 / 9600 ≈ **0,567 s**.
c) **Oui** (0,567 s < 1 s), mais avec les silences inter-trames et les temps de réponse réels (quelques ms par esclave), la marge se réduit : à vérifier par mesure, ou passer à 19 200 bit/s.`,4]
]);

REV.more('sql',[
[2,'DISTINCT : types de capteurs','@serre',R`**Q.** a) Écrire la requête qui affiche la **liste des types** de capteurs **sans doublon**. b) Écrire celle qui donne le **nombre de types différents**. Donner les résultats.`,R`Un mot-clé supprime les doublons.`,R`DISTINCT ; COUNT(DISTINCT …).`,R`~~~sql
SELECT DISTINCT type FROM Capteur;
SELECT COUNT(DISTINCT type) AS nbTypes FROM Capteur;
~~~
a) temperature, humidite, co2 · b) **3**.`,2],
[2,'Mesures sur un créneau','@serre',R`**Q.** Afficher l’identifiant du capteur et la valeur des mesures prises **entre 08:00 et 09:00 inclus** le 1ᵉʳ décembre 2026. Combien de lignes ?`,R`BETWEEN avec deux dates-heures.`,R`Les bornes de BETWEEN sont incluses.`,R`~~~sql
SELECT idCapteur, valeur
FROM Mesure
WHERE horodatage BETWEEN '2026-12-01 08:00:00' AND '2026-12-01 09:00:00';
~~~
Mesures 1 à 6 et 8 → **7 lignes** (la mesure 7 est à 10:00).`,2],
[2,'Ajouter une colonne','@serre',R`On veut stocker l’**unité** de chaque capteur (°C, %, ppm).
**Q.** a) Écrire la requête qui ajoute la colonne [[unite]] à Capteur. b) Écrire les requêtes qui la remplissent selon le type.`,R`Modifier la structure : ALTER TABLE ; remplir : UPDATE.`,R`Un UPDATE par type.`,R`~~~sql
ALTER TABLE Capteur ADD unite VARCHAR(10);
UPDATE Capteur SET unite = '°C'  WHERE type = 'temperature';
UPDATE Capteur SET unite = '%'   WHERE type = 'humidite';
UPDATE Capteur SET unite = 'ppm' WHERE type = 'co2';
~~~
ALTER modifie la **structure** ; UPDATE modifie les **données**.`,2],
[2,'Salariés sans badge actif','@badge',R`**Q.** Afficher le nom et le prénom des salariés qui n’ont **aucun badge actif**.`,R`Il faut garder les salariés sans partenaire « badge actif ».`,R`NOT IN (sous-requête des idSalarie ayant un badge actif).`,R`~~~sql
SELECT nom, prenom
FROM Salarie
WHERE idSalarie NOT IN (SELECT idSalarie FROM Badge WHERE actif = 1);
~~~
Variante : [[LEFT JOIN Badge B ON B.idSalarie = S.idSalarie AND B.actif = 1 … WHERE B.uid IS NULL]].`,3],
[2,'Équipements par salle','@parc',R`**Q.** Afficher, pour chaque salle, son **nom**, son **étage** et le **nombre d’équipements**, de la salle la plus équipée à la moins équipée.`,R`Jointure Salle–Equipement puis regroupement par salle.`,R`GROUP BY idSalle, nom, etage.`,R`~~~sql
SELECT S.nom, S.etage, COUNT(*) AS nbEquip
FROM Salle S
JOIN Equipement E ON E.idSalle = S.idSalle
GROUP BY S.idSalle, S.nom, S.etage
ORDER BY nbEquip DESC;
~~~`,3],
[3,'Le salarié qui badge le plus','@badge',R`**Q.** Afficher le nom et le nombre de passages du **salarié qui a le plus de passages** (on suppose un seul gagnant).`,R`Passage → Badge → Salarie, regroupe, trie, garde le premier.`,R`ORDER BY nb DESC LIMIT 1.`,R`~~~sql
SELECT S.nom, COUNT(*) AS nb
FROM Passage P
JOIN Badge B ON P.uid = B.uid
JOIN Salarie S ON B.idSalarie = S.idSalarie
GROUP BY S.idSalarie, S.nom
ORDER BY nb DESC
LIMIT 1;
~~~
> En cas d’égalité, LIMIT 1 n’en garde qu’un : pour tous les ex aequo, comparer à [[MAX]] dans une sous-requête.`,4],
[3,'Compte SQL à moindre privilège','@serre',R`La passerelle 192.168.20.7 doit seulement **insérer** des mesures et **lire** la liste des capteurs dans la base [[supervision_serre]] (MariaDB).
**Q.** Écrire les ordres SQL qui créent ce compte avec les **droits minimaux**. Pourquoi ne pas utiliser le compte root ?`,R`CREATE USER … @ 'adresse' ; GRANT … ON base.table.`,R`Deux GRANT : INSERT sur Mesure, SELECT sur Capteur.`,R`~~~sql
CREATE USER 'passerelle'@'192.168.20.7' IDENTIFIED BY 'Ph@se-Lune-2026!';
GRANT INSERT ON supervision_serre.Mesure TO 'passerelle'@'192.168.20.7';
GRANT SELECT ON supervision_serre.Capteur TO 'passerelle'@'192.168.20.7';
~~~
- Restreint à **l’IP source** de la passerelle (pas [['%']]).
- Si la passerelle est piratée, l’attaquant ne peut **ni supprimer, ni lire** les autres données. Avec **root**, il aurait **tout** le serveur {{cours:CIEL2-U4-2-PKI §10.8}}.`,4],
[3,'Accélérer une requête : index','@serre',R`La table Mesure contient désormais **20 millions** de lignes. La requête [[SELECT valeur FROM Mesure WHERE idCapteur = 3 AND horodatage > '2026-12-01';]] met 9 secondes.
**Q.** {{hors}} a) Expliquer pourquoi. b) Proposer l’index adapté (requête SQL). c) Contrepartie ?`,R`Sans index, la base lit toutes les lignes.`,R`CREATE INDEX sur (idCapteur, horodatage).`,R`a) Sans index adapté, le SGBD fait un **parcours complet** de la table (20 millions de lignes) pour trouver celles du capteur 3.
b)
~~~sql
CREATE INDEX idx_capteur_date ON Mesure (idCapteur, horodatage);
~~~
L’index est **trié par capteur puis par date** : la base va directement aux lignes utiles (comme l’index d’un livre).
c) Il **occupe de la place** et **ralentit un peu les INSERT** (l’index doit être mis à jour à chaque mesure).`,3],
[3,'Trouver les erreurs d’un CREATE TABLE','',R`~~~sql
CREATE TABLE Intervention (
  idInter INT PRIMARY KEY,
  dateInter DATE,
  description VARCHAR,
  duree INT,
  idEquip VARCHAR(10),
  FOREIGN KEY idEquip REFERENCES Equipement(idEquip),
);
~~~
Equipement.idEquip est un **INT**. **Q.** Trouver 4 erreurs et réécrire.`,R`Taille, type de la FK, parenthèses, virgule finale.`,R`FOREIGN KEY (col) REFERENCES …`,R`~~~sql
CREATE TABLE Intervention (
  idInter INT PRIMARY KEY,
  dateInter DATE,
  description VARCHAR(255),
  duree INT,
  idEquip INT,
  FOREIGN KEY (idEquip) REFERENCES Equipement(idEquip)
);
~~~
1. [[VARCHAR]] **sans taille**. 2. FK de type **VARCHAR** alors que la PK est **INT**. 3. **Parenthèses** manquantes autour de la colonne de la FK. 4. **Virgule** en trop avant la parenthèse finale.`,3],
[3,'Transaction : tout ou rien','@serre',R`On déplace le capteur 5 de la serre 3 vers la serre 1 et on enregistre l’opération dans une table [[Journal(texte, date)]]. Si la 2ᵉ requête échoue, la 1ʳᵉ ne doit pas rester appliquée.
**Q.** {{hors}} Écrire la séquence SQL. Quel mot-clé annule tout en cas d’erreur ?`,R`Encadrer les deux requêtes dans une transaction.`,R`START TRANSACTION … COMMIT / ROLLBACK.`,R`~~~sql
START TRANSACTION;
UPDATE Capteur SET idSerre = 1 WHERE idCapteur = 5;
INSERT INTO Journal (texte, date) VALUES ('Capteur 5 : serre 3 -> 1', NOW());
COMMIT;
~~~
En cas d’erreur, on exécute [[ROLLBACK;]] : **aucune** des deux modifications n’est conservée. C’est l’**atomicité** (« tout ou rien »).`,3]
]);

REV.more('ip',[
[2,'Les /27 d’un /24','',R`On découpe **192.168.40.0/24** en **/27**.
**Q.** a) Combien de sous-réseaux et d’hôtes par sous-réseau ? b) Donner l’adresse, la plage et le broadcast du **7ᵉ** sous-réseau.`,R`Pas de 32.`,R`Le 7ᵉ commence à \(6 \times 32\).`,R`a) 27 − 24 = 3 bits → **8 sous-réseaux** de \(2^{5} - 2\) = **30 hôtes**.
b) 7ᵉ : \(6 \times 32 = 192\) → **192.168.40.192/27**, plage **.193 → .222**, broadcast **.223**.`,2],
[2,'Quelle configuration est valide ?','',R`Le routeur du LAN a l’adresse **10.8.4.1/22**. Quelles configurations de PC fonctionnent ?
1. 10.8.5.200 /22 passerelle 10.8.4.1
2. 10.8.8.10 /22 passerelle 10.8.4.1
3. 10.8.7.255 /22 passerelle 10.8.4.1
4. 10.8.6.0 /22 passerelle 10.8.4.1`,R`Calcule la plage du /22.`,R`/22 → pas de 4 dans le 3ᵉ octet : 4 → 7.`,R`Réseau **10.8.4.0/22**, plage **10.8.4.1 → 10.8.7.254**, broadcast **10.8.7.255**.
1. **Valide**. 2. **Non** : 10.8.8.10 est dans un autre réseau. 3. **Non** : c’est le **broadcast**. 4. **Valide** : 10.8.6.0 est un hôte normal du /22.`,2],
[2,'Routes sous Linux','',R`Un serveur (192.168.1.20/24) doit joindre le réseau **10.10.0.0/16** via le routeur **192.168.1.250**, et Internet via **192.168.1.254**.
**Q.** Écrire les commandes [[ip route]]. Comment vérifier ?`,R`ip route add … via …`,R`La route par défaut s’écrit default.`,R`~~~bash
sudo ip route add 10.10.0.0/16 via 192.168.1.250
sudo ip route add default via 192.168.1.254
ip route show            # vérifier la table
ip route get 10.10.5.5   # voir la route choisie pour une destination
~~~
(Ces routes disparaissent au redémarrage : les mettre dans la configuration réseau pour les rendre permanentes.)`,2],
[2,'Lien point à point en /30','',R`Deux routeurs sont reliés par **172.16.0.12/30**.
**Q.** Donner les adresses utilisables, le broadcast, le masque décimal. Pourquoi un /30 ?`,R`/30 → 4 adresses.`,R`Pas de 4.`,R`Masque **255.255.255.252** ; réseau 172.16.0.12, utilisables **.13 et .14**, broadcast **.15**.
Un lien entre deux routeurs n’a besoin que de **2 adresses** : le /30 évite de gaspiller des adresses.`,2],
[2,'Adresse écrite en binaire','',R`Une documentation donne l’adresse **10101100.00010000.00000101.00001010**.
**Q.** La convertir en décimal. Est-elle privée ? Quelle classe ?`,R`Convertis chaque octet.`,R`10101100 = 128 + 32 + 8 + 4.`,R`10101100 = **172** ; 00010000 = **16** ; 00000101 = **5** ; 00001010 = **10** → **172.16.5.10**.
**Privée** (172.16.0.0/12), ancienne **classe B**.`,2],
[3,'VLSM avec deux liaisons','',R`Bloc disponible : **10.20.0.0/22**. Besoins : Siège **300** hôtes, Usine **120**, Labo **50**, et **deux liaisons** routeur-routeur.
**Q.** Établir le plan d’adressage complet.`,R`Du plus grand au plus petit : /23, /25, /26, /30, /30.`,R`300 → 9 bits.`,R`| Réseau | Adresse | Masque | Plage | Broadcast |
|---|---|---|---|---|
| Siège (300) | 10.20.0.0/23 | 255.255.254.0 | 10.20.0.1 → 10.20.1.254 | 10.20.1.255 |
| Usine (120) | 10.20.2.0/25 | 255.255.255.128 | .2.1 → .2.126 | 10.20.2.127 |
| Labo (50) | 10.20.2.128/26 | 255.255.255.192 | .2.129 → .2.190 | 10.20.2.191 |
| Liaison 1 | 10.20.2.192/30 | 255.255.255.252 | .2.193 → .2.194 | 10.20.2.195 |
| Liaison 2 | 10.20.2.196/30 | 255.255.255.252 | .2.197 → .2.198 | 10.20.2.199 |
Reste libre : 10.20.2.200 → 10.20.3.255.`,6],
[3,'Route flottante de secours','',R`R1 joint le réseau 10.50.0.0/16 par **OSPF** via un lien fibre. On veut un lien 4G de **secours** (passerelle 172.31.0.2) utilisé **seulement** si OSPF ne connaît plus la route.
**Q.** a) Écrire la route statique Cisco. b) Expliquer le rôle de la **distance administrative** (fiche n°11).`,R`Une route statique normale (DA 1) gagnerait toujours contre OSPF (DA 110).`,R`ip route … 172.31.0.2 200`,R`a) [[ip route 10.50.0.0 255.255.0.0 172.31.0.2 200]]
b) Quand deux sources proposent la même destination, le routeur garde celle dont la **distance administrative** est la **plus petite** : connectée 0, statique 1, OSPF **110**, RIP 120. En donnant **200** à la statique, OSPF (110) reste **préféré** ; si la route OSPF disparaît, la statique prend le relais : c’est une **route flottante** {{cours:Fiche savoir n°11}}.`,4],
[3,'Diffusion piégée','',R`Le PC A (192.168.1.10/25, passerelle 192.168.1.1) envoie un paquet vers **192.168.1.255**.
**Q.** Les PC du réseau de A le reçoivent-ils en diffusion ? Que fait A ?`,R`Quel est le vrai broadcast du /25 de A ?`,R`/25 : 0-127.`,R`Le réseau de A est **192.168.1.0/25** : son broadcast est **192.168.1.127**. L’adresse **192.168.1.255** est en dehors de son réseau (c’est le broadcast de 192.168.1.128/25).
A la considère comme une destination **distante** : il envoie le paquet à **sa passerelle** (trame unicast vers la MAC du routeur), et **pas en diffusion** sur son LAN. (Les routeurs ne transmettent généralement pas les broadcasts dirigés.)`,4],
[3,'Agréger ou pas ?','',R`Un routeur a des routes vers 10.1.4.0/24, 10.1.5.0/24, 10.1.6.0/24, 10.1.7.0/24 et 10.1.8.0/24, toutes via 10.0.0.2.
**Q.** a) Peut-on toutes les résumer en une seule route **sans couvrir de réseaux en trop** ? b) Proposer le résumé minimal.`,R`4 → 7 tient dans un /22 ; 8 n’y est pas.`,R`4 = 000001 00 ; 8 = 000010 00.`,R`a) **Non** : 4 = 0000 0100, 7 = 0000 0111 (6 bits communs → /22) mais 8 = 0000 1000 n’a que 4 bits communs avec eux → un /20 (10.1.0.0/20) couvrirait aussi 10.1.0 à 10.1.3 et 10.1.9 à 10.1.15.
b) Deux routes : **10.1.4.0/22** (4 → 7) + **10.1.8.0/24**, via 10.0.0.2.`,4],
[3,'Masques différents, ping à sens unique','',R`PC A : 192.168.1.10 **/24**, passerelle 192.168.1.254. PC B : 192.168.1.200 **/25**, passerelle 192.168.1.254. Le routeur a 192.168.1.254/24.
**Q.** a) Comment A et B voient-ils l’autre ? b) Le ping de A vers B fonctionne-t-il ? c) Corriger.`,R`Calcule le réseau de chacun avec SON masque.`,R`B est dans 192.168.1.128/25.`,R`a) A (/24) : B est **dans son réseau** → envoi **direct** (ARP). B (/25 → .128 à .255) : A (.10) est **hors de son réseau** → B répond **via la passerelle**.
b) Ça peut marcher **par chance** : la requête va directement de A à B, la réponse passe par le routeur, qui la renvoie à A (même réseau /24 pour lui). Trajet **asymétrique**, comportements imprévisibles (redirections ICMP, pare-feu).
c) Donner le **même masque /24** à tous les équipements du LAN.`,4]
]);

REV.more('proto',[
[2,'Fermeture d’une connexion TCP','',R`Le client a envoyé ses dernières données (Seq = 4001, 100 octets), le serveur les a acquittées. Le client ferme.
**Q.** Compléter la fermeture en 3 temps (drapeaux, Seq, Ack). Serveur : Seq courant = 9001.`,R`FIN consomme un numéro de séquence.`,R`FIN → FIN-ACK → ACK.`,R`1. Client → Serveur : **FIN, ACK** Seq = **4101** (4001 + 100), Ack = 9001.
2. Serveur → Client : **FIN, ACK** Seq = 9001, **Ack = 4102** (le FIN compte pour 1).
3. Client → Serveur : **ACK** Seq = 4102, **Ack = 9002**.`,3],
[2,'Décoder un en-tête UDP','',R`En-tête UDP (8 octets) : [[d4 31 00 35 00 2a 8f 12]].
**Q.** Port source, port destination, longueur totale, taille des données. Quel service ?`,R`2 octets par champ.`,R`0x35 = 53.`,R`- Port source **0xd431 = 54 321** (éphémère, client).
- Port destination **0x0035 = 53** → **DNS**.
- Longueur **0x002a = 42** octets → données = 42 − 8 = **34 octets**.
- 8f 12 = somme de contrôle.`,2],
[2,'Lire une table ARP','',R`~~~text
C:\> arp -a
Interface : 192.168.1.20
  Adresse Internet      Adresse physique      Type
  192.168.1.254         a4-91-b1-22-0c-01     dynamique
  192.168.1.30          00-1b-21-3a-4f-12     dynamique
  192.168.1.255         ff-ff-ff-ff-ff-ff     statique
~~~
**Q.** a) Que contient cette table ? b) Que signifie « dynamique » ? c) Pourquoi 192.168.1.255 a-t-elle ff-ff-ff-ff-ff-ff ?`,R`IP ↔ MAC, appris ou fixe.`,R`Broadcast IP ↔ broadcast Ethernet.`,R`a) Les correspondances **IP ↔ MAC** apprises par **ARP** pour les voisins du LAN (la passerelle .254, la machine .30).
b) **Dynamique** = apprise par une requête ARP, **expire** au bout de quelques minutes.
c) .255 est le **broadcast** du /24 : il correspond à la MAC de **diffusion** FF:FF:FF:FF:FF:FF (entrée statique).`,2],
[2,'Résolution DNS pas à pas','',R`Cache vide. Le poste veut l’adresse de **www.cnil.fr**.
**Q.** Décrire dans l’ordre les serveurs interrogés et ce que chacun répond.`,R`Résolveur → racine → TLD → serveur faisant autorité.`,R`Le résolveur fait le travail pour le poste.`,R`1. Le **poste** demande à son **résolveur** (DNS de la box / de l’entreprise).
2. Le résolveur interroge un **serveur racine** (.) → « je ne sais pas, voici les serveurs de **.fr** ».
3. Il interroge un serveur du **TLD .fr** → « voici les serveurs **faisant autorité** pour cnil.fr ».
4. Il interroge le **serveur faisant autorité** de cnil.fr → **enregistrement A** de www.cnil.fr.
5. Il renvoie l’IP au poste et la **garde en cache** pendant le **TTL**.`,2],
[2,'Adresses MAC particulières','',R`**Q.** Pour chaque adresse, dire si elle est unicast, multicast ou broadcast : 00:1A:2B:3C:4D:5E · 01:00:5E:00:00:FB · FF:FF:FF:FF:FF:FF · 33:33:00:00:00:01. Quelle partie identifie le constructeur ?`,R`Regarde le bit de poids faible du 1er octet.`,R`Impair : multicast ou broadcast.`,R`- 00:… : 1ᵉʳ octet pair (bit 0 à 0) → **unicast**.
- 01:00:5E:… → **multicast IPv4**.
- FF:FF:… → **broadcast**.
- 33:33:… → **multicast IPv6**.
Les **3 premiers octets** (OUI) identifient le **constructeur** (ex : 00:1A:2B).`,3],
[3,'Analyser un échange DHCP','',R`~~~text
1 0.0.0.0:68 → 255.255.255.255:67  DHCP Discover  Transaction ID 0x3e5a77c1  Client MAC 3c:52:82:aa:10:01
2 192.168.30.5:67 → 192.168.30.57:68 DHCP Offer  Your IP 192.168.30.57  Option: Lease 86400 s, Router 192.168.30.254, DNS 192.168.30.5
3 0.0.0.0:68 → 255.255.255.255:67  DHCP Request  Requested IP 192.168.30.57  Server ID 192.168.30.5
4 192.168.30.5:67 → 192.168.30.57:68 DHCP ACK  Your IP 192.168.30.57  Lease 86400 s
~~~
L’ACK arrive à 08:00. **Q.** a) Configuration obtenue par le client ? b) Pourquoi la Request est-elle encore en broadcast ? c) Fin du bail et heure du 1ᵉʳ renouvellement (T1 = 50 %) ?`,R`Lis les options de l’Offer et de l’ACK.`,R`86 400 s = 24 h.`,R`a) IP **192.168.30.57**, passerelle **192.168.30.254**, DNS **192.168.30.5**, bail **24 h**.
b) Le client n’a pas encore d’IP validée, et la Request **annonce à tous les serveurs** DHCP quelle offre il accepte (les autres retirent la leur).
c) Fin du bail : **le lendemain à 08:00** ; renouvellement (T1) à **20:00** le jour même (en unicast vers le serveur).`,4],
[3,'Fenêtre TCP et débit maximal','',R`Une sauvegarde passe par un lien à 1 Gbit/s, mais le débit plafonne. Wireshark montre une **fenêtre de réception de 65 535 octets** et un **RTT de 40 ms**.
**Q.** a) Calculer le débit maximal possible. b) Expliquer. c) Solution ?`,R`On ne peut envoyer qu’une fenêtre par aller-retour.`,R`Débit = fenêtre × 8 / RTT.`,R`a) \(65\,535 \times 8 / 0{,}040\) ≈ **13,1 Mbit/s**.
b) L’émetteur ne peut envoyer qu’**une fenêtre** de données avant d’attendre l’acquittement, qui met un RTT à revenir : le débit est limité par la **fenêtre**, pas par le lien.
c) Activer l’**agrandissement de fenêtre** (option TCP *window scaling*, ex : fenêtre de 4 Mo → ≈ 800 Mbit/s), ou réduire le RTT.`,4],
[3,'Décoder une étiquette 802.1Q','',R`Deux trames capturées sur un trunk contiennent après la MAC source : (1) [[81 00 00 14]] ; (2) [[81 00 A0 0A]].
**Q.** Pour chacune : priorité (PCP, 3 bits), DEI (1 bit), VLAN ID (12 bits). Quelle trame est probablement de la voix sur IP ?`,R`81 00 = TPID ; les 2 octets suivants = PCP | DEI | VID.`,R`0xA00A = 1010 0000 0000 1010.`,R`(1) 0x0014 = 0000 0000 0001 0100 → PCP **0**, DEI **0**, VID **20**.
(2) 0xA00A = **101** 0 0000 0000 1010 → PCP **5**, DEI **0**, VID **10**.
La trame (2) a une **priorité 5** (classe « voix » habituelle) → probablement de la **VoIP** sur le VLAN 10.`,4],
[3,'IPv6 automatique (EUI-64)','',R`Un poste de MAC **00:1A:2B:3C:4D:5E** reçoit le préfixe **2001:db8:1:1::/64** par annonce de routeur (SLAAC, méthode EUI-64).
**Q.** {{hors}} Calculer l’identifiant d’interface puis l’adresse globale. Quelle est son adresse lien-local ?`,R`Coupe la MAC en deux, insère FF:FE, inverse le 7ᵉ bit.`,R`00 → 02.`,R`1. MAC coupée : 00:1A:2B | 3C:4D:5E → insertion de **FF:FE** : 00:1A:2B:FF:FE:3C:4D:5E.
2. Inversion du **7ᵉ bit** du 1ᵉʳ octet : 00 → **02**.
3. Identifiant : **021a:2bff:fe3c:4d5e**.
- Globale : **2001:db8:1:1:21a:2bff:fe3c:4d5e**
- Lien-local : **fe80::21a:2bff:fe3c:4d5e**
(Les systèmes modernes utilisent souvent un identifiant **aléatoire** pour la vie privée.)`,4],
[3,'Lire un traceroute','',R`~~~text
C:\> tracert -d 8.8.8.8
  1    1 ms   1 ms   1 ms  192.168.1.254
  2    9 ms   8 ms   9 ms  80.10.236.1
  3     *      *      *    Délai d'attente de la demande dépassé.
  4    14 ms  13 ms  15 ms  193.251.248.85
  5    15 ms  14 ms  14 ms  8.8.8.8
~~~
**Q.** a) Sur quel mécanisme repose traceroute ? b) Que signifie la ligne 3 ? La connexion est-elle coupée ? c) Que représente la ligne 1 ?`,R`TTL qui augmente de 1 à chaque essai.`,R`Un routeur peut ne pas répondre sans bloquer le trafic.`,R`a) Il envoie des paquets avec un **TTL** de 1, 2, 3… Chaque routeur qui décrémente le TTL à 0 renvoie un **ICMP « Time Exceeded »** : on découvre ainsi chaque saut.
b) Le 3ᵉ routeur **ne répond pas** aux sondes (filtrage ICMP), mais il **transmet** le trafic : la suite (sauts 4 et 5) répond → **pas de coupure**.
c) La **passerelle par défaut** (la box, 192.168.1.254).`,3]
]);
