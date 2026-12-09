/* ===================== SQL ===================== */
REV.add('sql',{
name:'SQL & bases de données',abbr:'SQL',color:'#2dd4bf',cov:'hors',
desc:'Lire un schéma relationnel, CREATE TABLE, SELECT / WHERE / ORDER BY, COUNT / SUM / AVG, JOIN, INSERT / UPDATE / DELETE. Pas dans tes cours (seule l’injection SQL y est citée) mais présent dans quasiment tous les E4.',
fiche:[
{h:'Lire un schéma de base de données',cov:'hors',
simple:R`{{hors}}
Une base de données, c’est **un classeur Excel bien rangé**.
- Une **table** = **une feuille** du classeur (ex : la feuille « Capteur »). Son nom est en **titre** du rectangle du schéma.
- Une **colonne** (on dit aussi **champ** ou **attribut**) = **une colonne** de la feuille (ex : « type », « adresseModbus »). Elles sont **listées dans** le rectangle.
- Une **ligne** (on dit **enregistrement** ou **tuple**) = un capteur précis.
- La **clé primaire** (PRIMARY KEY, souvent soulignée ou avec une 🔑) = le **numéro de sécu** de la ligne : **unique**, jamais vide.
- La **clé étrangère** (FOREIGN KEY, souvent précédée de **#**) = une colonne qui **recopie la clé primaire d’une autre table** pour faire le lien. C’est comme écrire le **numéro de la serre** sur l’étiquette d’un capteur.
**Cardinalités** :
- **1-n** (un à plusieurs) : une serre a **plusieurs** capteurs, un capteur est dans **une** serre ⇒ la clé étrangère va **du côté « plusieurs »** (dans Capteur).
- **n-n** (plusieurs à plusieurs) : un salarié a accès à plusieurs portes et une porte est ouverte par plusieurs salariés ⇒ il faut une **table d’association** (ex : Droit) qui contient **les deux** clés étrangères.`,
exam:R`- « **Indiquer le nom de la table** qui contient… » → répondre par le **titre** du rectangle, pas par une colonne.
- « **Identifier la clé primaire / étrangère** » → la clé étrangère porte souvent le même nom que la clé primaire qu’elle référence.
- « **Justifier la présence de la table X** » → c’est une table d’association pour une relation **n-n**.
- « **Expliquer la cardinalité** » → phrase : « une serre possède 0 ou plusieurs capteurs ; un capteur appartient à une seule serre ».`,
memo:R`| Mot | Image simple | Exemple |
|---|---|---|
| Table | une feuille du classeur | Capteur |
| Colonne / champ | une colonne de la feuille | adresseModbus |
| Ligne / enregistrement | un objet précis | le capteur n°3 |
| Clé primaire (PK) | identifiant unique | idCapteur |
| Clé étrangère (FK) | lien vers la PK d’une autre table | Capteur.idSerre → Serre.idSerre |
| 1-n | FK côté « n » | idSerre dans Capteur |
| n-n | table d’association | Droit(idSalarie, idPorte) |`,
pieges:R`!! Répondre « idSerre » quand on demande **une table** (c’est une **colonne**).
!! Mettre la clé étrangère du côté « 1 » : elle va **toujours du côté « plusieurs »**.
!! Croire qu’une relation n-n tient dans deux tables : il en faut **trois**.`},
{h:'Créer une table : CREATE TABLE',cov:'hors',
simple:R`{{hors}}
[[CREATE TABLE]], c’est **dessiner les colonnes d’une nouvelle feuille** et dire **quel type** de donnée va dans chaque colonne, comme sur un formulaire où une case n’accepte que des chiffres.
- [[INT]] = nombre entier ; [[FLOAT]] / [[DECIMAL(5,2)]] = nombre à virgule ; [[VARCHAR(n)]] = texte de **n caractères maximum** ; [[DATE]], [[DATETIME]] ; [[BOOLEAN]].
- [[PRIMARY KEY]] = la colonne identifiant.
- [[FOREIGN KEY (col) REFERENCES AutreTable(colPK)]] = le lien.
- [[NOT NULL]] = case obligatoire ; [[AUTO_INCREMENT]] = numéro donné automatiquement (MySQL).`,
exam:R`« **Écrire la requête SQL permettant de créer la table** … » : on attend le nom de la table, **chaque colonne avec un type adapté**, la clé primaire et la ou les clés étrangères. Le choix de [[VARCHAR(n)]] doit être **justifié** par la doc (ex : « UID RFID de 7 octets = 14 caractères hexadécimaux » ⇒ [[VARCHAR(14)]]).`,
memo:R`~~~sql
CREATE TABLE Capteur (
  idCapteur INT PRIMARY KEY AUTO_INCREMENT,
  type VARCHAR(20) NOT NULL,
  adresseModbus INT,
  idSerre INT,
  FOREIGN KEY (idSerre) REFERENCES Serre(idSerre)
);
~~~
| Donnée | Type conseillé |
|---|---|
| Identifiant | INT |
| Adresse IP v4 « 192.168.100.200 » | VARCHAR(15) |
| Adresse MAC « AA:BB:CC:DD:EE:FF » | VARCHAR(17) |
| Température 21,5 | FLOAT ou DECIMAL(4,1) |
| Date et heure | DATETIME |
| Oui/Non | BOOLEAN |`,
pieges:R`!! Oublier les **virgules** entre colonnes ou en mettre une **après la dernière ligne**.
!! Créer la table « enfant » (avec la FK) **avant** la table « parent » : la table référencée doit exister.
!! Le type de la FK doit être **le même** que celui de la PK référencée.
!! [[VARCHAR]] sans taille : en MySQL il faut [[VARCHAR(n)]].`},
{h:'Interroger : SELECT, WHERE, ORDER BY, COUNT, SUM',cov:'hors',
simple:R`{{hors}}
Une requête [[SELECT]], c’est **poser une question au classeur** :
- [[SELECT]] = **quelles colonnes** je veux voir (comme choisir les colonnes à imprimer). [[*]] = toutes.
- [[FROM]] = **dans quelle table** je cherche.
- [[WHERE]] = **le filtre** (comme le filtre Excel) : on ne garde que les lignes qui respectent la condition.
- [[ORDER BY col ASC/DESC]] = **trier** (ASC croissant, DESC décroissant).
- [[COUNT(*)]] = compter les lignes ; [[SUM]] = additionner ; [[AVG]] = moyenne ; [[MIN]]/[[MAX]].
- [[GROUP BY col]] = faire un **sous-total par groupe** (par serre, par capteur…).
- [[LIMIT n]] = garder les n premières lignes (MySQL).`,
exam:R`« **Écrire la requête** qui affiche / qui compte / qui donne la moyenne… » : lis la phrase et repère **ce qu’on affiche** (→ SELECT), **où** (→ FROM), **à quelle condition** (→ WHERE), **dans quel ordre** (→ ORDER BY). « **Donner le résultat** de la requête » : applique-la à la main sur les données fournies.`,
memo:R`~~~sql
SELECT colonne1, colonne2
FROM Table
WHERE condition AND autreCondition
ORDER BY colonne1 DESC
LIMIT 10;
~~~
| Besoin | Écriture |
|---|---|
| texte exact | [[WHERE type = 'co2']] |
| texte qui commence par | [[WHERE nom LIKE 'Tom%']] |
| intervalle | [[WHERE valeur BETWEEN 18 AND 25]] |
| plusieurs valeurs | [[WHERE idSerre IN (1, 3)]] |
| vide | [[WHERE ip IS NULL]] |
| nombre de lignes | [[SELECT COUNT(*) FROM Mesure]] |
| total par groupe | [[SELECT idCapteur, AVG(valeur) FROM Mesure GROUP BY idCapteur]] |
| filtre sur un total | [[... GROUP BY idCapteur HAVING COUNT(*) > 2]] |`,
pieges:R`!! Les textes et les dates se mettent **entre apostrophes** : [['2026-12-09']] ; les nombres **sans**.
!! [[WHERE]] filtre les lignes **avant** le regroupement, [[HAVING]] filtre **après** (sur un COUNT/AVG).
!! [[= NULL]] ne marche jamais : écrire [[IS NULL]].
!! Mettre [[ORDER BY]] avant [[WHERE]] : l’ordre est SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY → LIMIT.`},
{h:'Jointures : JOIN',cov:'hors',
simple:R`{{hors}}
Une jointure, c’est **recoller deux feuilles** grâce à l’étiquette qu’elles ont en commun. Le capteur porte le **numéro de sa serre** (clé étrangère) ; la serre a ce même numéro comme **clé primaire**. On recolle les lignes où **les deux numéros sont égaux**.
La règle d’or : ==ON clé étrangère = clé primaire==.
~~~sql
SELECT Serre.nom, Capteur.type
FROM Capteur
JOIN Serre ON Capteur.idSerre = Serre.idSerre;
~~~`,
exam:R`« **Écrire la requête qui affiche** le nom de la serre **et** les valeurs mesurées » : dès que les colonnes demandées sont dans **deux tables différentes**, il faut une **jointure**. On suit le chemin des clés sur le schéma : Mesure → Capteur → Serre (2 JOIN).`,
memo:R`- Une jointure par **lien** traversé sur le schéma (3 tables = 2 JOIN).
- Préfixer les colonnes ambiguës : [[Capteur.idSerre]].
- Alias pour écrire moins : [[FROM Mesure M JOIN Capteur C ON M.idCapteur = C.idCapteur]].
- [[JOIN]] = [[INNER JOIN]] : ne garde que les lignes qui ont un partenaire. [[LEFT JOIN]] garde aussi les lignes de gauche sans partenaire (utile pour « les serres **sans** capteur » avec [[WHERE C.idCapteur IS NULL]]).`,
pieges:R`!! Écrire [[ON Capteur.idCapteur = Serre.idSerre]] : on compare **deux clés qui n’ont rien à voir**. Toujours **FK = PK qu’elle référence**.
!! Oublier une table intermédiaire (Mesure n’est pas reliée directement à Serre).
!! Oublier le préfixe sur une colonne présente dans les deux tables → erreur « ambiguous ».`},
{h:'Modifier les données : INSERT, UPDATE, DELETE',cov:'hors',
simple:R`{{hors}}
- [[INSERT INTO]] = **ajouter une nouvelle ligne** (écrire sur une ligne vide du classeur).
- [[UPDATE ... SET ... WHERE]] = **corriger une ligne qui existe déjà** (gommer et réécrire une case).
- [[DELETE FROM ... WHERE]] = **supprimer des lignes**.
==INSERT crée, UPDATE modifie.== Si la ligne existe déjà, ce n’est jamais un INSERT.
!! Sans [[WHERE]], UPDATE et DELETE s’appliquent à **TOUTES** les lignes !`,
exam:R`- « **Écrire la requête qui enregistre** une nouvelle mesure » → INSERT.
- « **Écrire la requête qui désactive** le badge … » → UPDATE (le badge existe déjà).
- « **Écrire la requête qui supprime** les mesures antérieures au … » → DELETE avec WHERE sur la date.`,
memo:R`~~~sql
INSERT INTO Mesure (valeur, horodatage, idCapteur)
VALUES (21.5, '2026-12-09 08:00:00', 3);

UPDATE Badge SET actif = 0 WHERE uid = '04A1B2C3D4E5F6';

DELETE FROM Mesure WHERE horodatage < '2026-01-01';
~~~`,
pieges:R`!! INSERT avec une clé étrangère qui **n’existe pas** dans la table parent → refusé par la contrainte FOREIGN KEY.
!! Insérer une valeur dans une colonne [[AUTO_INCREMENT]] : on la laisse de côté.
!! [[UPDATE ... SET a = 1, b = 2]] : virgule entre les affectations, pas AND.`},
{h:'Sécurité : injection SQL',cov:'cours',
simple:R`Une injection SQL, c’est **glisser une phrase piégée dans un formulaire** pour que le serveur l’exécute comme un ordre. Ton cours montre : [[SELECT * FROM users WHERE name = ' + saisie]] — si l’utilisateur tape [[' OR '1'='1]], la condition est toujours vraie et **toutes les lignes sont retournées** {{cours:CIEL2-U4-2-PKI §10.9}}.
Parade : **requêtes préparées** (paramètres) + compte SQL à **moindre privilège** (ex : le compte glpiuser n’agit que sur la base de GLPI, [[glpiuser@localhost]] plutôt que [[glpiuser@%]]).`,
memo:R`~~~python
# vulnérable
cur.execute("SELECT * FROM users WHERE name = '" + saisie + "'")
# sécurisé : requête préparée
cur.execute("SELECT * FROM users WHERE name = %s", (saisie,))
~~~`,
exemples:R`Bonnes pratiques (voir ton cours {{cours:CIEL2-U4-2-PKI}}) : l’application ne se connecte **jamais** avec un compte administrateur (root, sa) ; seul l’hôte de l’application est autorisé à se connecter ; si la base est sur une autre machine, la liaison est **chiffrée** (TLS).`}
],
docs:{
serre:['Schéma de la base « supervision_serre »',R`~~~text
Serre (idSerre PK INT, nom VARCHAR(30), surface FLOAT)
Capteur (idCapteur PK INT, type VARCHAR(20), adresseModbus INT, #idSerre FK → Serre)
Mesure (idMesure PK INT AUTO_INCREMENT, valeur FLOAT, horodatage DATETIME, #idCapteur FK → Capteur)
~~~
Cardinalités : une Serre **1 —— 0..*** Capteur ; un Capteur **1 —— 0..*** Mesure.
**Extrait des données**
| Serre.idSerre | nom | surface |
|---|---|---|
| 1 | Tomates | 120.5 |
| 2 | Fraises | 80 |
| 3 | Salades | 60 |
| Capteur.idCapteur | type | adresseModbus | idSerre |
|---|---|---|---|
| 1 | temperature | 11 | 1 |
| 2 | humidite | 12 | 1 |
| 3 | temperature | 21 | 2 |
| 4 | co2 | 22 | 2 |
| 5 | temperature | 31 | 3 |
| idMesure | valeur | horodatage | idCapteur |
|---|---|---|---|
| 1 | 21.5 | 2026-12-01 08:00:00 | 1 |
| 2 | 65 | 2026-12-01 08:00:00 | 2 |
| 3 | 19.0 | 2026-12-01 08:00:00 | 3 |
| 4 | 850 | 2026-12-01 08:00:00 | 4 |
| 5 | 23.1 | 2026-12-01 09:00:00 | 1 |
| 6 | 18.2 | 2026-12-01 09:00:00 | 3 |
| 7 | 24.8 | 2026-12-01 10:00:00 | 1 |
| 8 | 17.5 | 2026-12-01 09:00:00 | 5 |`],
badge:['Schéma de la base « controle_acces »',R`~~~text
Salarie (idSalarie PK INT, nom VARCHAR(40), prenom VARCHAR(40), service VARCHAR(30))
Badge (uid PK VARCHAR(14), actif BOOLEAN, dateEmission DATE, #idSalarie FK → Salarie)
Porte (idPorte PK INT, libelle VARCHAR(40), batiment CHAR(1))
Droit (#idSalarie FK → Salarie, #idPorte FK → Porte)          clé primaire = (idSalarie, idPorte)
Passage (idPassage PK INT AUTO_INCREMENT, dateHeure DATETIME, autorise BOOLEAN, #uid FK → Badge, #idPorte FK → Porte)
~~~
Doc lecteur : l’UID des badges MIFARE est codé sur **7 octets**, transmis en hexadécimal (ex : [[04A1B2C3D4E5F6]]).`],
parc:['Schéma de la base « parc_informatique » (GLPI simplifié)',R`~~~text
Salle (idSalle PK INT, nom VARCHAR(20), etage INT)
Equipement (idEquip PK INT, nom VARCHAR(30), type VARCHAR(20), ip VARCHAR(15), mac VARCHAR(17), #idSalle FK → Salle)
Technicien (idTech PK INT, nom VARCHAR(40))
Intervention (idInter PK INT, dateInter DATE, description VARCHAR(255), duree INT, #idEquip FK → Equipement, #idTech FK → Technicien)
~~~
duree est en minutes.`]
},
ex:[
/* 🟢 8 */
[1,'Table ou colonne ?','@serre',R`Classer chaque nom en **table** ou **colonne** : Serre · type · horodatage · Mesure · adresseModbus · Capteur · surface.`,R`Est-ce le titre d’un rectangle (feuille) ou un élément de la liste dedans ?`,R`Les noms de tables commencent ici par une majuscule et sont les titres.`,R`- **Tables** : Serre, Mesure, Capteur.
- **Colonnes** : type, horodatage, adresseModbus, surface.
> Astuce : une table est un **nom d’objet** (au singulier ici), une colonne est une **propriété** de cet objet.`,1],
[1,'Clés primaires et étrangères','@serre',R`Pour chaque table, donner la **clé primaire** et, s’il y en a, la **clé étrangère** avec la table référencée.`,R`Qui est l’identifiant unique ? Qui fait le lien vers une autre table ?`,R`Le # indique une clé étrangère.`,R`| Table | Clé primaire | Clé étrangère |
|---|---|---|
| Serre | idSerre | — |
| Capteur | idCapteur | idSerre → Serre(idSerre) |
| Mesure | idMesure | idCapteur → Capteur(idCapteur) |`,1],
[1,'Lire une cardinalité','@serre',R`Expliquer en français la cardinalité entre **Serre** et **Capteur**, et dire pourquoi la clé étrangère est dans Capteur.`,R`Combien de capteurs par serre ? Combien de serres par capteur ?`,R`La FK va toujours côté « plusieurs ».`,R`Une serre possède **zéro ou plusieurs** capteurs ; un capteur est installé dans **une seule** serre : relation **1-n**.
La clé étrangère va **du côté « n »** (Capteur) : chaque capteur stocke **un seul** numéro de serre. Dans Serre, il faudrait stocker une **liste** de capteurs, ce qu’une colonne ne sait pas faire.`,1],
[1,'Premier SELECT','@serre',R`Écrire la requête qui affiche le **type** et l’**adresse Modbus** de tous les capteurs.`,R`Quelles colonnes ? Quelle table ? Pas de filtre.`,R`SELECT colonnes FROM table;`,R`~~~sql
SELECT type, adresseModbus
FROM Capteur;
~~~
Pas de [[WHERE]] : on veut **tous** les capteurs.`,1],
[1,'WHERE simple','@serre',R`Écrire la requête qui affiche tous les champs des capteurs de **température**.`,R`Filtre sur la colonne type.`,R`Le texte se met entre apostrophes.`,R`~~~sql
SELECT *
FROM Capteur
WHERE type = 'temperature';
~~~
Résultat : capteurs **1, 3 et 5**.`,1],
[1,'Choisir le type d’une colonne','',R`Associer un type SQL : adresse IPv4 · adresse MAC · température (21,5 °C) · date et heure d’une mesure · porte ouverte (oui/non) · nombre de places d’un parking.`,R`Texte, entier, décimal, date, booléen ?`,R`Compte les caractères max d’une IP écrite en entier : 255.255.255.255.`,R`| Donnée | Type |
|---|---|
| IPv4 | [[VARCHAR(15)]] (15 caractères max : 255.255.255.255) |
| MAC | [[VARCHAR(17)]] (AA:BB:CC:DD:EE:FF) |
| Température | [[FLOAT]] ou [[DECIMAL(4,1)]] |
| Date/heure | [[DATETIME]] |
| Oui/non | [[BOOLEAN]] |
| Nombre de places | [[INT]] |`,2],
[1,'INSERT ou UPDATE ?','',R`Pour chaque besoin, dire s’il faut **INSERT**, **UPDATE** ou **DELETE** :
1. Un nouveau salarié arrive.
2. Un salarié change de service.
3. On efface les passages de plus d’un an.
4. On enregistre une nouvelle mesure.
5. On désactive un badge perdu.`,R`Est-ce une nouvelle ligne, une ligne existante qu’on change, ou une ligne qu’on retire ?`,R`Si la ligne existe déjà → jamais INSERT.`,R`1 **INSERT** (nouvelle ligne) · 2 **UPDATE** (la ligne existe) · 3 **DELETE** · 4 **INSERT** · 5 **UPDATE** ([[actif = 0]]) — on ne supprime pas le badge, on garde l’historique des passages.`,1],
[1,'ORDER BY','@serre',R`Écrire la requête qui affiche les serres de la **plus grande à la plus petite** surface.`,R`Trier sur la colonne surface, dans quel sens ?`,R`DESC = décroissant.`,R`~~~sql
SELECT nom, surface
FROM Serre
ORDER BY surface DESC;
~~~
Résultat : Tomates (120.5), Fraises (80), Salades (60).`,1],
/* 🟠 16 */
[2,'CREATE TABLE avec clé étrangère','@serre',R`**Q1.** Écrire la requête de création de la table **Mesure** (MySQL), avec ses contraintes.`,R`Toutes les colonnes de Mesure avec leur type, la PK auto-incrémentée et la FK vers Capteur.`,R`FOREIGN KEY (idCapteur) REFERENCES Capteur(idCapteur)`,R`~~~sql
CREATE TABLE Mesure (
  idMesure INT PRIMARY KEY AUTO_INCREMENT,
  valeur FLOAT NOT NULL,
  horodatage DATETIME NOT NULL,
  idCapteur INT NOT NULL,
  FOREIGN KEY (idCapteur) REFERENCES Capteur(idCapteur)
);
~~~
Barème : types (1 pt), PK (0,5), FK correcte (1), syntaxe (0,5). [[NOT NULL]] est un plus.`,3],
[2,'Justifier un VARCHAR(n)','@badge',R`**Q2.** Justifier le type [[VARCHAR(14)]] choisi pour la colonne **uid** de la table Badge.`,R`Combien de caractères pour écrire 7 octets en hexadécimal ?`,R`1 octet = 2 chiffres hexadécimaux.`,R`Un UID MIFARE fait **7 octets**. Un octet s’écrit avec **2 caractères hexadécimaux** (00 à FF). \(7 \times 2\) = **14 caractères** ⇒ [[VARCHAR(14)]].
On utilise un **texte** et pas un entier car l’UID est un identifiant (pas de calcul) et peut commencer par 0.`,2],
[2,'COUNT avec filtre','@serre',R`**Q3.** Écrire la requête qui donne le **nombre de mesures** du capteur 1, puis donner le résultat.`,R`Compter les lignes de Mesure dont idCapteur vaut 1.`,R`COUNT(*) + WHERE.`,R`~~~sql
SELECT COUNT(*) AS nbMesures
FROM Mesure
WHERE idCapteur = 1;
~~~
Mesures 1, 5 et 7 ⇒ **3**.`,2],
[2,'AVG, MIN, MAX','@serre',R`**Q4.** Écrire la requête qui affiche la **moyenne**, le **minimum** et le **maximum** des valeurs du capteur 1. Donner le résultat (moyenne arrondie au centième).`,R`Trois fonctions d’agrégat sur la même colonne, avec un filtre.`,R`Valeurs : 21.5, 23.1, 24.8.`,R`~~~sql
SELECT AVG(valeur), MIN(valeur), MAX(valeur)
FROM Mesure
WHERE idCapteur = 1;
~~~
Moyenne = \((21{,}5 + 23{,}1 + 24{,}8) / 3 = 69{,}4 / 3\) ≈ **23,13** ; min **21,5** ; max **24,8**.`,2],
[2,'Première jointure','@serre',R`**Q5.** Écrire la requête qui affiche, pour chaque capteur, son **type** et le **nom de la serre** où il est installé.`,R`Les colonnes viennent de deux tables : il faut les recoller.`,R`ON clé étrangère = clé primaire.`,R`~~~sql
SELECT Capteur.type, Serre.nom
FROM Capteur
JOIN Serre ON Capteur.idSerre = Serre.idSerre;
~~~
Le lien est **Capteur.idSerre (FK) = Serre.idSerre (PK)**.`,3],
[2,'Jointure + filtre','@serre',R`**Q6.** Écrire la requête qui affiche la **valeur** et l’**horodatage** de toutes les mesures de **température** de la serre « **Fraises** ».`,R`Mesure → Capteur → Serre : combien de JOIN ? Puis deux conditions.`,R`3 tables = 2 JOIN, deux conditions reliées par AND.`,R`~~~sql
SELECT M.valeur, M.horodatage
FROM Mesure M
JOIN Capteur C ON M.idCapteur = C.idCapteur
JOIN Serre S ON C.idSerre = S.idSerre
WHERE S.nom = 'Fraises' AND C.type = 'temperature';
~~~
Résultat : 19.0 (08:00) et 18.2 (09:00) — capteur 3.`,4],
[2,'INSERT d’une mesure','@serre',R`**Q7.** La passerelle doit enregistrer la mesure **22,7** du capteur **5** le **9 décembre 2026 à 14 h 30**. Écrire la requête.`,R`Nouvelle ligne dans Mesure. Que faire de idMesure ?`,R`idMesure est AUTO_INCREMENT : on ne la donne pas.`,R`~~~sql
INSERT INTO Mesure (valeur, horodatage, idCapteur)
VALUES (22.7, '2026-12-09 14:30:00', 5);
~~~
- On **ne fournit pas** idMesure (auto-incrémentée).
- Décimal avec un **point**, date au format [['AAAA-MM-JJ hh:mm:ss']].`,2],
[2,'UPDATE d’un badge','@badge',R`**Q8.** Le badge [[04A1B2C3D4E5F6]] a été perdu. Écrire la requête qui le **désactive**.`,R`Le badge existe : on change une case.`,R`UPDATE … SET … WHERE`,R`~~~sql
UPDATE Badge
SET actif = 0
WHERE uid = '04A1B2C3D4E5F6';
~~~
!! Sans le [[WHERE]], **tous** les badges seraient désactivés.`,2],
[2,'DELETE avec date','@badge',R`**Q9.** RGPD : on ne garde l’historique des passages que **12 mois**. Écrire la requête qui supprime les passages **antérieurs au 1er décembre 2025**.`,R`Supprimer des lignes de Passage selon la date.`,R`Comparer dateHeure à une date entre apostrophes.`,R`~~~sql
DELETE FROM Passage
WHERE dateHeure < '2025-12-01';
~~~
Lien RGPD : **limitation de la durée de conservation** des données personnelles {{cours:CIEL1-U5-ServInf-02}}.`,2],
[2,'Table d’association n-n','@badge',R`**Q10.** Expliquer le rôle de la table **Droit** et pourquoi sa clé primaire est le couple (idSalarie, idPorte).`,R`Quel lien relie Salarie et Porte ? Pourquoi un couple ?`,R`Un salarié → plusieurs portes ; une porte → plusieurs salariés.`,R`Un salarié peut ouvrir **plusieurs** portes et une porte est ouverte par **plusieurs** salariés : relation **n-n**. On ne peut pas la stocker avec une seule clé étrangère : on crée la **table d’association** Droit, une ligne = « tel salarié a le droit d’ouvrir telle porte ».
Clé primaire **composée** (idSalarie, idPorte) : un même droit ne peut pas être enregistré **deux fois**, mais un salarié peut apparaître sur plusieurs lignes (avec des portes différentes).`,2],
[2,'Lister les droits d’un salarié','@badge',R`**Q11.** Écrire la requête qui affiche le **libellé** des portes que **Mme Leroy** a le droit d’ouvrir.`,R`Salarie → Droit → Porte.`,R`Deux JOIN puis WHERE nom = 'Leroy'.`,R`~~~sql
SELECT P.libelle
FROM Salarie S
JOIN Droit D ON D.idSalarie = S.idSalarie
JOIN Porte P ON D.idPorte = P.idPorte
WHERE S.nom = 'Leroy';
~~~`,3],
[2,'GROUP BY : mesures par capteur','@serre',R`**Q12.** Écrire la requête qui affiche, pour chaque capteur, son **identifiant** et son **nombre de mesures**. Donner le résultat.`,R`Un comptage par groupe.`,R`GROUP BY idCapteur.`,R`~~~sql
SELECT idCapteur, COUNT(*) AS nb
FROM Mesure
GROUP BY idCapteur;
~~~
| idCapteur | nb |
|---|---|
| 1 | 3 |
| 2 | 1 |
| 3 | 2 |
| 4 | 1 |
| 5 | 1 |`,3],
[2,'Lire une requête et donner son résultat','@serre',R`Donner le résultat :
~~~sql
SELECT nom FROM Serre WHERE surface > 70 ORDER BY nom ASC;
~~~`,R`Filtre puis tri alphabétique.`,R`Garde les surfaces strictement > 70.`,R`Tomates (120,5) et Fraises (80) passent le filtre ; Salades (60) non. Tri **alphabétique croissant** : **Fraises**, puis **Tomates**.`,1],
[2,'Interventions d’un équipement','@parc',R`**Q13.** Écrire la requête qui affiche la **date**, la **description** et le **nom du technicien** de toutes les interventions sur l’équipement nommé **« SW-CORE-01 »**, de la plus récente à la plus ancienne.`,R`Intervention est reliée à Equipement et à Technicien.`,R`3 tables, 2 JOIN, WHERE sur le nom, ORDER BY date DESC.`,R`~~~sql
SELECT I.dateInter, I.description, T.nom
FROM Intervention I
JOIN Equipement E ON I.idEquip = E.idEquip
JOIN Technicien T ON I.idTech = T.idTech
WHERE E.nom = 'SW-CORE-01'
ORDER BY I.dateInter DESC;
~~~`,3],
[2,'SUM : temps passé','@parc',R`**Q14.** Écrire la requête qui donne le **temps total** (en minutes) passé en intervention par le technicien n°2.`,R`Additionner la colonne duree avec un filtre.`,R`SUM(duree)`,R`~~~sql
SELECT SUM(duree) AS totalMinutes
FROM Intervention
WHERE idTech = 2;
~~~`,2],
[2,'LIKE et IS NULL','@parc',R`**Q15.** a) Afficher le nom et l’IP des équipements dont le nom **commence par « AP- »** (points d’accès Wi-Fi). b) Afficher le nom des équipements **sans adresse IP** renseignée.`,R`Un motif de texte, puis une case vide.`,R`% remplace n’importe quelle suite de caractères ; une case vide se teste avec IS NULL.`,R`~~~sql
SELECT nom, ip FROM Equipement WHERE nom LIKE 'AP-%';
SELECT nom FROM Equipement WHERE ip IS NULL;
~~~
!! [[ip = NULL]] ne renvoie **jamais** rien.`,2],
[2,'Corriger une requête','@serre',R`Un élève écrit :
~~~sql
SELECT valeur horodatage
FROM Mesure,
WHERE idCapteur = '1'
ORDER BY horodatage
~~~
Trouver les erreurs de syntaxe et réécrire la requête correcte.`,R`Regarde les virgules et la fin de la requête.`,R`Deux erreurs bloquantes, deux maladresses.`,R`~~~sql
SELECT valeur, horodatage
FROM Mesure
WHERE idCapteur = 1
ORDER BY horodatage;
~~~
1. **Virgule manquante** entre valeur et horodatage (sinon « horodatage » devient un alias de valeur !).
2. **Virgule en trop** après Mesure → erreur de syntaxe.
3. idCapteur est un **INT** : pas d’apostrophes (MySQL tolère, mais c’est incorrect).
4. **Point-virgule** final.`,2],
/* 🔴 16 */
[3,'Schéma → 3 CREATE TABLE dans le bon ordre','@badge',R`**Q16.** Écrire les requêtes de création des tables **Porte**, **Droit** et **Passage**, dans un ordre qui fonctionne (on suppose Salarie et Badge déjà créées).`,R`Crée d’abord la table référencée par les autres.`,R`Droit a une clé primaire composée ; Passage a deux clés étrangères.`,R`~~~sql
CREATE TABLE Porte (
  idPorte INT PRIMARY KEY,
  libelle VARCHAR(40),
  batiment CHAR(1)
);
CREATE TABLE Droit (
  idSalarie INT,
  idPorte INT,
  PRIMARY KEY (idSalarie, idPorte),
  FOREIGN KEY (idSalarie) REFERENCES Salarie(idSalarie),
  FOREIGN KEY (idPorte) REFERENCES Porte(idPorte)
);
CREATE TABLE Passage (
  idPassage INT PRIMARY KEY AUTO_INCREMENT,
  dateHeure DATETIME NOT NULL,
  autorise BOOLEAN,
  uid VARCHAR(14),
  idPorte INT,
  FOREIGN KEY (uid) REFERENCES Badge(uid),
  FOREIGN KEY (idPorte) REFERENCES Porte(idPorte)
);
~~~
- **Porte d’abord** : Droit et Passage la référencent.
- La FK [[uid]] a **le même type** que Badge.uid : VARCHAR(14).`,5],
[3,'Schéma puis jointure à 4 tables','@badge',R`**Q17.** Afficher le **nom**, le **prénom** et la **date/heure** de tous les passages **refusés** sur la porte « **Salle serveurs** », du plus récent au plus ancien.`,R`Pars de Passage, remonte vers Badge puis Salarie, et vers Porte.`,R`Passage→Badge (uid), Badge→Salarie (idSalarie), Passage→Porte (idPorte). 3 JOIN.`,R`~~~sql
SELECT S.nom, S.prenom, Pa.dateHeure
FROM Passage Pa
JOIN Badge B ON Pa.uid = B.uid
JOIN Salarie S ON B.idSalarie = S.idSalarie
JOIN Porte Po ON Pa.idPorte = Po.idPorte
WHERE Po.libelle = 'Salle serveurs' AND Pa.autorise = 0
ORDER BY Pa.dateHeure DESC;
~~~
> Piège : on ne passe **pas** par Droit (on veut les passages réels, pas les autorisations).`,5],
[3,'HAVING : capteurs bavards','@serre',R`**Q18.** Afficher l’identifiant et la **moyenne** des valeurs des capteurs qui ont **au moins 2 mesures**. Donner le résultat.`,R`Regroupe par capteur, puis filtre les groupes.`,R`Un filtre sur COUNT se fait avec HAVING, pas WHERE.`,R`~~~sql
SELECT idCapteur, AVG(valeur) AS moyenne
FROM Mesure
GROUP BY idCapteur
HAVING COUNT(*) >= 2;
~~~
| idCapteur | moyenne |
|---|---|
| 1 | 23,13 (69,4/3) |
| 3 | 18,6 ((19,0+18,2)/2) |
!! [[WHERE COUNT(*) >= 2]] est **interdit** : WHERE agit avant le regroupement.`,4],
[3,'LEFT JOIN : serres sans capteur CO2','@serre',R`**Q19.** Afficher le **nom des serres qui n’ont aucun capteur de CO2**.`,R`Il faut garder les serres même quand elles n’ont pas de partenaire.`,R`LEFT JOIN avec la condition sur le type dans le ON, puis IS NULL.`,R`~~~sql
SELECT S.nom
FROM Serre S
LEFT JOIN Capteur C ON C.idSerre = S.idSerre AND C.type = 'co2'
WHERE C.idCapteur IS NULL;
~~~
Résultat : **Tomates** et **Salades** (seule Fraises a le capteur 4 de CO2).
> Variante acceptée : [[WHERE S.idSerre NOT IN (SELECT idSerre FROM Capteur WHERE type = 'co2')]].
!! Mettre [[C.type = 'co2']] dans le WHERE annulerait le LEFT JOIN.`,5],
[3,'Trame JSON → INSERT','@serre',R`La passerelle reçoit ce JSON de l’API :
~~~json
{"capteur": 4, "type": "co2", "valeur": 912, "ts": "2026-12-09T10:15:00"}
~~~
**Q20.** a) Écrire la requête SQL d’insertion correspondante. b) Que se passe-t-il si le JSON contient [["capteur": 9]] ?`,R`Repère dans le JSON les valeurs qui correspondent aux colonnes de Mesure.`,R`La FK interdit un capteur inexistant.`,R`a)
~~~sql
INSERT INTO Mesure (valeur, horodatage, idCapteur)
VALUES (912, '2026-12-09 10:15:00', 4);
~~~
- Le champ [["type"]] n’est **pas stocké dans Mesure** (il est déjà dans Capteur).
- Le format ISO [[2026-12-09T10:15:00]] est converti en [['2026-12-09 10:15:00']].
b) Le capteur 9 n’existe pas : la contrainte **FOREIGN KEY** refuse l’insertion (erreur d’intégrité référentielle).`,4],
[3,'Injection SQL : analyser et corriger','',R`Code Python d’une page de connexion :
~~~python
login = request.form["login"]
mdp = request.form["mdp"]
sql = "SELECT * FROM users WHERE login='" + login + "' AND mdp='" + mdp + "'"
cur.execute(sql)
~~~
**Q21.** a) Écrire la requête obtenue si l’attaquant saisit le login [[admin' -- ]] et un mot de passe quelconque. b) Expliquer. c) Corriger le code (2 mesures).`,R`Remplace login dans la chaîne et regarde ce que devient la fin.`,R`[[--]] commence un commentaire SQL.`,R`a) [[SELECT * FROM users WHERE login='admin' -- ' AND mdp='xxx']]
b) Tout ce qui suit [[--]] est un **commentaire** : la vérification du mot de passe **disparaît**, l’attaquant est connecté comme admin.
c)
~~~python
cur.execute("SELECT id, mdp_hash FROM users WHERE login = %s", (login,))
row = cur.fetchone()
ok = row is not None and bcrypt.checkpw(mdp.encode(), row[1])
~~~
1. **Requête préparée** (paramètre %s) : la saisie n’est jamais interprétée comme du SQL.
2. Ne **jamais stocker le mot de passe en clair** : stocker un **hachage lent salé** (bcrypt) et comparer {{cours:CIEL2-U4-4 Chiffrage}}.`,5],
[3,'Requête → résultat à la main','@serre',R`Donner le résultat exact :
~~~sql
SELECT S.nom, COUNT(M.idMesure) AS n, MAX(M.valeur) AS maxi
FROM Serre S
JOIN Capteur C ON C.idSerre = S.idSerre
JOIN Mesure M ON M.idCapteur = C.idCapteur
WHERE C.type = 'temperature'
GROUP BY S.nom
ORDER BY n DESC;
~~~`,R`Filtre les mesures de température, puis regroupe par serre.`,R`Capteurs température : 1 (Tomates), 3 (Fraises), 5 (Salades).`,R`| nom | n | maxi |
|---|---|---|
| Tomates | 3 | 24.8 |
| Fraises | 2 | 19.0 |
| Salades | 1 | 17.5 |
Les mesures d’humidité (65) et de CO2 (850) sont exclues par le WHERE.`,4],
[3,'Modéliser puis créer (n-n avec attribut)','',R`« Un **technicien** peut être habilité sur **plusieurs** types d’équipement (switch, routeur, pare-feu…) ; un type d’équipement a **plusieurs** techniciens habilités. On veut connaître la **date d’obtention** de chaque habilitation. »
**Q22.** Proposer le schéma relationnel puis la requête de création de la table d’association.`,R`Relation n-n avec une information portée par le couple.`,R`La date dépend du couple (technicien, type) → elle va dans la table d’association.`,R`Schéma :
~~~text
Technicien (idTech PK, nom)
TypeEquip (idType PK, libelle)
Habilitation (#idTech, #idType, dateObtention)   PK = (idTech, idType)
~~~
~~~sql
CREATE TABLE Habilitation (
  idTech INT,
  idType INT,
  dateObtention DATE NOT NULL,
  PRIMARY KEY (idTech, idType),
  FOREIGN KEY (idTech) REFERENCES Technicien(idTech),
  FOREIGN KEY (idType) REFERENCES TypeEquip(idType)
);
~~~`,5],
[3,'UPDATE calculé + piège','@serre',R`Le capteur 3 a été mal étalonné : toutes ses valeurs sont **trop basses de 0,8 °C**.
**Q23.** a) Écrire la requête de correction. b) Un collègue propose [[UPDATE Mesure SET valeur = valeur + 0.8;]] : quel est le risque ? c) Donner les nouvelles valeurs.`,R`On modifie des lignes existantes avec un calcul.`,R`SET peut utiliser l’ancienne valeur de la colonne.`,R`a)
~~~sql
UPDATE Mesure
SET valeur = valeur + 0.8
WHERE idCapteur = 3;
~~~
b) Sans WHERE, **toutes les mesures** de tous les capteurs (humidité, CO2…) seraient faussées.
c) 19,0 → **19,8** ; 18,2 → **19,0**.`,3],
[3,'Wireshark → base de données','',R`Une capture Wireshark sur le serveur montre :
~~~text
Src 192.168.20.7:51544  Dst 192.168.10.5:3306  TCP [SYN]
Src 192.168.10.5:3306   Dst 192.168.20.7:51544 TCP [SYN, ACK]
Src 192.168.20.7:51544  Dst 192.168.10.5:3306  TCP [ACK]
Src 192.168.20.7:51544  Dst 192.168.10.5:3306  MySQL Request Query  "SELECT * FROM Mesure"
~~~
**Q24.** a) Quel service est contacté et quelle machine est le client ? b) La requête circule-t-elle chiffrée ? c) D’après ton cours, quelles deux mesures de sécurité proposer pour l’accès à la base ?`,R`Le port destination dit le service ; le contenu est lisible ou pas ?`,R`3306 = MySQL/MariaDB. Wireshark affiche la requête en clair.`,R`a) Port **3306** = **MySQL/MariaDB** sur 192.168.10.5 ; le **client** est **192.168.20.7** (port éphémère 51544, c’est lui qui envoie le SYN).
b) **Non** : Wireshark lit la requête **en clair**.
c) Cours {{cours:CIEL2-U4-2-PKI §10.8}} :
1. **Chiffrer la liaison (TLS)** dès que la base de données tourne sur une autre machine que l’application.
2. **Moindre privilège** : compte dédié limité à sa base et à l’hôte source ([[user@192.168.20.7]] plutôt que [[user@%]]), jamais root ; + filtrer le port 3306 au pare-feu.`,4],
[3,'Requête imbriquée : au-dessus de la moyenne','@serre',R`**Q25.** Afficher les mesures (idMesure, valeur) du capteur 1 **supérieures à la moyenne** de ce capteur.`,R`Calcule d’abord la moyenne dans une sous-requête.`,R`WHERE valeur > (SELECT AVG(valeur) …)`,R`~~~sql
SELECT idMesure, valeur
FROM Mesure
WHERE idCapteur = 1
  AND valeur > (SELECT AVG(valeur) FROM Mesure WHERE idCapteur = 1);
~~~
Moyenne = 23,13 ⇒ seule la mesure **7 (24.8)** est au-dessus.`,4],
[3,'DELETE et intégrité référentielle','@serre',R`On veut supprimer la serre « Salades » (idSerre = 3).
**Q26.** a) Pourquoi [[DELETE FROM Serre WHERE idSerre = 3;]] échoue-t-il ? b) Écrire les requêtes dans le bon ordre pour tout supprimer proprement.`,R`D’autres tables pointent vers cette serre.`,R`Supprime d’abord les enfants (Mesure), puis Capteur, puis Serre.`,R`a) Le capteur 5 référence la serre 3 (et des mesures référencent le capteur 5) : la contrainte **FOREIGN KEY** interdit de supprimer un parent encore référencé.
b)
~~~sql
DELETE FROM Mesure WHERE idCapteur IN (SELECT idCapteur FROM Capteur WHERE idSerre = 3);
DELETE FROM Capteur WHERE idSerre = 3;
DELETE FROM Serre WHERE idSerre = 3;
~~~
> Alternative : déclarer la FK avec [[ON DELETE CASCADE]] lors du CREATE TABLE.`,4],
[3,'Dernière mesure de chaque capteur','@serre',R`**Q27.** Afficher, pour **chaque capteur**, l’horodatage de sa **mesure la plus récente**, triés par capteur.`,R`Un MAX par groupe.`,R`MAX fonctionne aussi sur les dates.`,R`~~~sql
SELECT idCapteur, MAX(horodatage) AS derniere
FROM Mesure
GROUP BY idCapteur
ORDER BY idCapteur;
~~~
| idCapteur | derniere |
|---|---|
| 1 | 2026-12-01 10:00:00 |
| 2 | 2026-12-01 08:00:00 |
| 3 | 2026-12-01 09:00:00 |
| 4 | 2026-12-01 08:00:00 |
| 5 | 2026-12-01 09:00:00 |`,3],
[3,'API REST → SQL','@parc',R`L’API du parc reçoit :
~~~http
PATCH /api/equipements/17 HTTP/1.1
Content-Type: application/json

{"ip": "10.0.5.23"}
~~~
puis
~~~http
DELETE /api/interventions/412 HTTP/1.1
~~~
**Q28.** Écrire les requêtes SQL que l’API doit exécuter, et les codes HTTP de succès à renvoyer.`,R`PATCH modifie un champ, DELETE supprime : quelles requêtes SQL ?`,R`PATCH ↔ UPDATE, DELETE ↔ DELETE.`,R`~~~sql
UPDATE Equipement SET ip = '10.0.5.23' WHERE idEquip = 17;
DELETE FROM Intervention WHERE idInter = 412;
~~~
- PATCH → **200 OK** (ou 204). DELETE → **204 No Content** (ou 200).
- Si l’équipement 17 n’existe pas (0 ligne modifiée) → **404 Not Found**.`,4],
[3,'Doublons de MAC : diagnostic','@parc',R`Un conflit d’adresse est signalé. **Q29.** Écrire la requête qui affiche les **adresses MAC présentes plusieurs fois** dans Equipement, avec le nombre d’occurrences.`,R`Regroupe par MAC, garde les groupes de plus d’une ligne.`,R`GROUP BY mac HAVING COUNT(*) > 1.`,R`~~~sql
SELECT mac, COUNT(*) AS nb
FROM Equipement
GROUP BY mac
HAVING COUNT(*) > 1;
~~~
Pour l’éviter à l’avenir : contrainte [[UNIQUE]] sur la colonne mac ([[ALTER TABLE Equipement ADD UNIQUE (mac);]]).`,4],
[3,'Taux de refus par porte','@badge',R`**Q30.** Afficher, pour chaque porte, son **libellé**, le **nombre total de passages** et le **nombre de passages refusés**, triés par nombre de refus décroissant.`,R`Une jointure Passage-Porte, un regroupement par porte et deux comptages.`,R`SUM(autorise = 0) ou SUM(CASE WHEN autorise = 0 THEN 1 ELSE 0 END).`,R`~~~sql
SELECT Po.libelle,
       COUNT(*) AS total,
       SUM(CASE WHEN Pa.autorise = 0 THEN 1 ELSE 0 END) AS refus
FROM Passage Pa
JOIN Porte Po ON Pa.idPorte = Po.idPorte
GROUP BY Po.idPorte, Po.libelle
ORDER BY refus DESC;
~~~
> En MySQL, [[SUM(Pa.autorise = 0)]] fonctionne aussi (une comparaison vaut 1 ou 0).`,5],
[3,'Diagramme de classes → schéma relationnel','',R`| Classe | Attributs |
|---|---|
| Ligne (de bus) | numero, nomLigne |
| Arret | idArret, nom, latitude, longitude |
| Bus | immat, capacite |
Associations : une Ligne **dessert** 2..* Arrêts et un Arrêt est desservi par 1..* Lignes (avec l’**ordre** de l’arrêt sur la ligne) ; un Bus est affecté à **une** Ligne, une Ligne a **0..*** Bus.
**Q31.** Écrire le schéma relationnel (tables, PK soulignées en texte, FK avec #).`,R`Une relation n-n (avec un attribut) et une relation 1-n.`,R`n-n → table Desservir(numero, idArret, ordre) ; 1-n → FK dans Bus.`,R`~~~text
Ligne (numero PK, nomLigne)
Arret (idArret PK, nom, latitude, longitude)
Desservir (#numero, #idArret, ordre)      PK = (numero, idArret)
Bus (immat PK, capacite, #numero)
~~~
- **n-n** Ligne–Arrêt ⇒ table d’association **Desservir**, qui porte l’**ordre**.
- **1-n** Ligne–Bus ⇒ la FK [[numero]] va **dans Bus** (côté « plusieurs »).`,4],
[3,'Vrai/Faux SQL piégeux','',R`1. [[SELECT COUNT(ip) FROM Equipement]] et [[SELECT COUNT(*) FROM Equipement]] donnent toujours le même résultat.
2. Une table peut avoir plusieurs clés étrangères.
3. Une clé primaire peut contenir NULL.
4. [[DELETE FROM Mesure;]] supprime la table Mesure.
5. On peut joindre deux tables sur des colonnes de noms différents.`,R`Pense aux valeurs NULL, et à la différence entre vider et détruire une table.`,R`COUNT(colonne) ignore les NULL.`,R`1. **Faux** : [[COUNT(ip)]] ne compte pas les lignes où ip est **NULL**.
2. **Vrai** (ex : Passage a uid et idPorte).
3. **Faux** : une PK est **unique et non nulle**.
4. **Faux** : elle **vide** la table (toutes les lignes) mais la table existe toujours ; pour la détruire : [[DROP TABLE]].
5. **Vrai** : seul compte que les **valeurs** correspondent (FK = PK).`,3]
]});
