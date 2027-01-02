/* ===================== UML ===================== */
REV.add('uml',{
name:'UML & SysML',abbr:'UML',color:'#b794f6',cov:'hors',
desc:'Cas d’utilisation (include / extend / héritage), séquence (loop, alt, opt), déploiement, classes, exigences. Ce thème n’est pas dans tes cours mais tombe à chaque E4.',
fiche:[
{h:'Diagramme de cas d’utilisation',cov:'hors',
simple:R`{{hors}}
Un diagramme de cas d’utilisation, c’est **le menu d’un restaurant** : il montre **qui** vient (les **acteurs**) et **ce qu’ils peuvent commander** (les **cas d’utilisation**). Il ne dit pas comment la cuisine prépare les plats.
- **Acteur** (bonhomme) = une personne ou un système **extérieur** qui utilise le système (client, technicien, serveur de paiement…).
- **Cas d’utilisation** (ovale) = une action utile, écrite avec un **verbe à l’infinitif** : « Réserver une place ».
- **Le rectangle** = la frontière du système.
==Les 3 flèches à connaître par cœur :==
- **«include»** = « **obligatoirement** avec ». Pour retirer de l’argent, tu dois **toujours** t’authentifier. La flèche part de l’action principale et **pointe vers l’action obligatoire** : [[Retirer ..> S'authentifier]].
- **«extend»** = « **parfois**, en option ». Imprimer un ticket n’arrive que **si** le client le demande. La flèche part de l’option et **pointe vers l’action principale** : [[Imprimer ticket ..> Retirer]].
- **Héritage** (flèche pleine à **triangle vide**) = « est une sorte de ». L’Administrateur **est un** Utilisateur : il fait tout ce que fait l’Utilisateur, plus ses propres actions. Le triangle **touche le parent** (le plus général).`,
exam:R`- « **Compléter le diagramme de cas d’utilisation du DR** » → ajouter acteurs, ovales et relations **avec le bon sens de flèche** et le bon stéréotype «include»/«extend».
- « **Justifier la relation** entre X et Y » → dire *obligatoire à chaque fois* (include) ou *optionnel sous condition* (extend) en citant la phrase du cahier des charges.
- « **Identifier les acteurs** » → seulement ce qui est **hors** du système (une personne, un autre système, une horloge). Le système lui-même n’est jamais un acteur.
- « **Indiquer le rôle de la relation d’héritage** » → l’acteur enfant hérite de tous les cas d’utilisation du parent.`,
memo:R`| Relation | Trait | Sens de la flèche | Phrase-clé |
|---|---|---|---|
| Association | trait plein, sans flèche | acteur — cas | « participe à » |
| «include» | pointillé + flèche ouverte | **base → inclus** | « toujours, obligatoirement » |
| «extend» | pointillé + flèche ouverte | **extension → base** | « parfois, si… (condition) » |
| Héritage | trait plein + triangle vide | **enfant → parent** | « est une sorte de » |
++ Moyen mnémotechnique : **include = la flèche part de celui qui a BESOIN**. **extend = la flèche part de celui qui AJOUTE**. Dans les deux cas, **la flèche part de l’ovale qu’on lit en premier dans la phrase** : « Retirer **inclut** S’authentifier », « Imprimer **étend** Retirer ».`,
pieges:R`!! Inverser le sens de «extend» : la flèche va de l’**option** vers la **base**, jamais l’inverse.
!! Mettre un «include» pour quelque chose d’optionnel (« si le client le souhaite » = extend).
!! Mettre le triangle de l’héritage du côté de l’enfant : le triangle est **toujours sur le parent** (le plus général).
!! Mettre un acteur à l’intérieur du rectangle du système.
!! Écrire un cas d’utilisation comme une donnée (« Badge ») au lieu d’un verbe (« Badger »).`,
exemples:R`Exemple type E4 (contrôle d’accès) :
~~~uml
actor Salarié
actor Administrateur
Administrateur --|> Salarié
Salarié -- (Entrer dans le bâtiment)
(Entrer dans le bâtiment) ..> (Présenter son badge) : <<include>>
(Signaler une alarme) ..> (Entrer dans le bâtiment) : <<extend>>
Administrateur -- (Gérer les badges)
~~~
Lecture : entrer **exige toujours** de présenter le badge (include) ; l’alarme n’arrive **que si** le badge est refusé 3 fois (extend) ; l’administrateur **peut aussi** entrer (héritage).`},
{h:'Diagramme de séquence',cov:'hors',
simple:R`{{hors}}
Le diagramme de séquence, c’est **une bande dessinée d’une conversation** : chaque participant a sa **ligne de vie** (trait vertical en pointillés) et le **temps descend** du haut vers le bas. Les flèches horizontales sont des **messages**.
- Flèche pleine à pointe noire = **appel** (j’attends la réponse). Flèche en pointillés = **réponse** (retour).
- Un **fragment** est un cadre qui entoure plusieurs messages, avec un mot-clé en haut à gauche :
- **loop** = boucle : « **tant que** / pour chaque ». Comme répéter « Tu es là ? » toutes les secondes.
- **alt** = alternative (si… sinon) : le cadre est coupé en **deux parties** par un pointillé, chacune avec sa **condition entre crochets** [badge valide] / [sinon].
- **opt** = option (si… sans sinon) : un seul compartiment, exécuté **seulement si** la condition est vraie.
- La **condition** (on dit « garde ») s’écrit **entre crochets** [ ] juste sous le mot-clé.`,
exam:R`- « **Compléter le diagramme de séquence** » → ajouter les messages manquants et **le bon fragment** (loop / alt / opt) avec la **condition entre [ ]**.
- « **Indiquer la condition** de sortie de boucle » → écrire la garde : [[loop [tant que niveau < seuil]]] ou [[loop [i = 1..N]]].
- « **Expliquer le comportement** si… » → lire le compartiment de l’alt correspondant.
- « **Identifier l’émetteur et le destinataire** d’un message » → l’émetteur est la ligne d’où part la flèche.`,
memo:R`| Fragment | Équivalent code | Compartiments | Garde |
|---|---|---|---|
| loop | for / while | 1 | [[ [tant que …] ]] ou [[ [i=1..10] ]] |
| alt | if / else if / else | 2 ou plus, séparés par un pointillé | une par compartiment, [else] possible |
| opt | if (sans else) | 1 | [[ [si …] ]] |
| par | exécution en parallèle | 2 ou plus | — |
| break | sortie de boucle / interruption | 1 | [[ [si erreur] ]] |
- Message **synchrone** : trait plein + pointe pleine. **Asynchrone** : trait plein + pointe ouverte. **Retour** : pointillés.
- On peut **imbriquer** : un alt dans un loop, etc.`,
pieges:R`!! Confondre **alt** (il y a un « sinon ») et **opt** (pas de « sinon »).
!! Oublier les **crochets** autour de la condition.
!! Mettre le loop autour d’un seul message alors que la répétition concerne aussi la réponse.
!! Faire partir la réponse du mauvais côté : la réponse revient **vers celui qui a appelé**.`,
exemples:R`~~~uml
participant Lecteur
participant Serveur
participant Gâche
Lecteur -> Serveur : verifierBadge(id)
Serveur --> Lecteur : resultat
alt [badge autorisé]
  Lecteur -> Gâche : ouvrir()
else [badge refusé]
  Lecteur -> Lecteur : allumerLedRouge()
end
~~~
Lecture : le lecteur demande au serveur ; **si** le badge est autorisé il ouvre la gâche, **sinon** il allume la LED rouge.`},
{h:'Diagramme de déploiement',cov:'hors',
simple:R`{{hors}}
Le diagramme de déploiement, c’est **le plan d’installation** : **quelles machines** existent (les **nœuds**, dessinés comme des **cubes 3D**), **quels logiciels** tournent dessus (les **artefacts**) et **par quel câble / protocole** elles sont reliées.
- **Nœud «device»** = un matériel (Raspberry Pi, automate, capteur, PC).
- **Nœud «executionEnvironment»** = un environnement logiciel (serveur Apache, Docker, SGBD MySQL).
- **Artefact** = un fichier déployé (appli.exe, site web, script.py).
- **Lien** entre nœuds = support de communication, avec le **protocole** écrit dessus («Ethernet TCP/IP», «RS485», «Wi-Fi»).
- **Cardinalités** aux extrémités d’un lien = combien d’exemplaires : [[1]], [[*]] (plusieurs), [[1..32]] (de 1 à 32).`,
exam:R`- « **Compléter les cardinalités** » → lire la doc : « jusqu’à 32 esclaves par bus RS485 » ⇒ [[1..32]] côté esclaves, [[1]] côté maître.
- « **Indiquer le support et le protocole** de chaque liaison » → Ethernet / Wi-Fi / RS485 / I2C + HTTP, MQTT, Modbus…
- « **Identifier le nœud** qui héberge la base de données / le serveur web ».`,
memo:R`| Élément | Dessin | Exemple |
|---|---|---|
| Nœud matériel | cube 3D «device» | Raspberry Pi 4 |
| Environnement | cube 3D «executionEnvironment» | Serveur Apache, MariaDB |
| Artefact | rectangle «artifact» avec icône fichier | supervision.war |
| Chemin de communication | trait entre nœuds + stéréotype | «RS485 / Modbus RTU» |
| Cardinalité | nombre aux extrémités | 1, 0..1, *, 1..*, 1..247 |`,
pieges:R`!! Mettre la cardinalité du mauvais côté : le nombre écrit **près d’un nœud** dit **combien de ce nœud-là** il y a pour un nœud de l’autre côté.
!! Confondre le **support** (câble RS485, Ethernet) et le **protocole** (Modbus, HTTP).
!! Oublier qu’un bus Modbus RTU sur RS485 accepte 32 nœuds par segment (247 adresses au total avec répéteurs) — voir ton cours Modbus.`,
exemples:R`Inspiré de ton cours RS485/Modbus {{cours:Le bus RS485}} :
~~~uml
node "Arduino Mega (maître)" as M <<device>>
node "Arduino Uno (esclave)" as E <<device>>
M "1" -- "1..32" E : <<RS485 / Modbus RTU 9600 bit/s>>
~~~
Un maître, de 1 à 32 esclaves sur le même segment RS485.`},
{h:'Diagramme de classes',cov:'part',
simple:R`Une **classe**, c’est **un moule à gâteaux** : elle décrit la forme (les **attributs** = les données) et ce qu’on peut faire (les **méthodes** = les actions). Chaque gâteau sorti du moule est un **objet** (une instance). Tu l’as vu en C++ avec la classe [[Led]] {{cours:Fiche savoir n°12}}.
Une classe se dessine en **3 cases** : le **nom**, les **attributs**, les **méthodes**.
- [[-]] = **private** (caché), [[+]] = **public** (accessible), [[#]] = **protected** (accessible aux enfants).
- **Association** = trait entre deux classes, avec des **multiplicités** (combien d’objets de chaque côté).
- **Héritage** = triangle vide vers la classe mère.
- **Composition** (losange **plein**) = la partie meurt avec le tout (une Pièce et ses Murs). **Agrégation** (losange **vide**) = la partie peut vivre seule (une Équipe et ses Joueurs).`,
exam:R`- « **Coder la classe** à partir du diagramme » → attributs private, méthodes public, constructeur.
- « **Compléter les multiplicités** » d’après une phrase : « un client possède **une ou plusieurs** commandes » ⇒ côté Commande [[1..*]].
- « **Expliquer la relation d’héritage** » → la classe fille récupère attributs et méthodes de la mère.`,
memo:R`| Multiplicité | Lecture |
|---|---|
| 1 | exactement un |
| 0..1 | zéro ou un |
| * ou 0..* | zéro ou plusieurs |
| 1..* | au moins un |
| 2..4 | de deux à quatre |
| Symbole | Sens |
|---|---|
| Triangle vide | héritage (fille → mère) |
| Losange plein | composition (côté du tout) |
| Losange vide | agrégation (côté du tout) |
| Flèche pointillée | dépendance (« utilise ») |`,
pieges:R`!! Le losange se place **du côté du tout** (le conteneur), pas de la partie.
!! La multiplicité se lit **du côté opposé** à la classe qui « possède » : « un Client a 1..* Commandes » → on écrit [[1..*]] **près de Commande**.
!! Oublier le type de retour des méthodes ([[+getTemp() : float]]).`,
exemples:R`La classe [[Led]] de ta fiche n°12 :
| Led |
|---|
| - broche : int |
| + Led(pin : int) / + allumer() : void / + eteindre() : void / + basculer() : void |`},
{h:'Diagramme d’exigences (SysML)',cov:'hors',
simple:R`{{hors}}
Le diagramme d’exigences, c’est **la liste de courses du client, transformée en cases**. Chaque exigence a un **identifiant** (id = "1.2") et un **texte** (« Le système doit mesurer la température à ±0,5 °C »).
Les flèches disent **qui fait quoi pour cette exigence** :
- «**satisfy**» : un composant **réalise** l’exigence (flèche du composant **vers** l’exigence).
- «**verify**» : un test **prouve** l’exigence (flèche du test **vers** l’exigence).
- «**deriveReqt**» : une exigence **découle** d’une autre (flèche de l’exigence dérivée **vers** l’exigence source).
- «**refine**» : on **précise** une exigence (flèche de l’élément précis vers l’exigence).
- **Contenance** (rond avec une croix ⊕) : une exigence **contient** des sous-exigences, le ⊕ est **côté parent**.`,
exam:R`- « **Compléter l’identifiant / le texte** d’une exigence » à partir du cahier des charges.
- « **Indiquer le bloc qui satisfait** l’exigence » → trouver le composant matériel ou logiciel qui la réalise.
- « **Proposer un test** qui vérifie l’exigence » → mesure + valeur attendue + critère.`,
memo:R`| Relation | Part de… | Va vers… |
|---|---|---|
| «satisfy» | bloc / composant | exigence |
| «verify» | cas de test | exigence |
| «deriveReqt» | exigence dérivée | exigence d’origine |
| «refine» | élément plus précis | exigence |
| contenance ⊕ | sous-exigence | exigence mère (⊕ côté mère) |`,
pieges:R`!! Toutes ces flèches pointent **vers l’exigence** (sauf deriveReqt qui pointe vers l’exigence d’origine).
!! Une exigence doit être **mesurable** : « rapide » n’est pas une exigence, « réponse en moins de 2 s » oui.`,
exemples:R`~~~uml
requirement "id=1 Mesurer la qualité de l'air" as R1
requirement "id=1.1 Mesurer le CO2 de 400 à 5000 ppm" as R11
R1 +-- R11
block "Capteur SCD30" as C
C ..> R11 : <<satisfy>>
testCase "Test étalonnage CO2" as T
T ..> R11 : <<verify>>
~~~`}
],
docs:{
parking:['Dossier — Parking connecté « ParkNet »',R`La société **ParkNet** équipe les parkings d’une ville. Extrait du cahier des charges :
- Un **automobiliste** peut **réserver une place** depuis l’application. Toute réservation **nécessite** d’être **identifié** (compte utilisateur).
- Lors de la réservation, l’automobiliste **peut**, s’il le souhaite, **ajouter une recharge électrique**.
- À l’entrée, la **barrière** lit la plaque d’immatriculation ; si la plaque est inconnue, l’automobiliste **peut payer par carte bancaire** à la borne.
- Un **abonné** est un automobiliste particulier : il a les mêmes droits, et peut en plus **consulter ses factures mensuelles**.
- Le **service bancaire** (système externe) valide les paiements.
- Un **technicien** consulte l’état des capteurs de présence (ultrasons) de chaque place.`],
seqbadge:['Extrait — Contrôle d’accès par badge RFID',R`Scénario nominal décrit par le client :
1. Le salarié présente son badge devant le **Lecteur** RFID.
2. Le Lecteur envoie [[verifier(uid)]] au **Serveur**.
3. Le Serveur interroge la **Base** : [[chercherBadge(uid)]] et reçoit les droits.
4. Si le badge est autorisé, le Lecteur commande [[ouvrir()]] à la **Gâche** et la Gâche répond [[ok]] ; sinon le Lecteur fait clignoter sa LED rouge.
5. Après 3 refus consécutifs, le Serveur envoie [[alerte()]] au **Poste de sécurité**.`],
depl:['Dossier — Supervision de serre',R`Architecture retenue :
- 1 **serveur** Linux (VM) héberge le **SGBD MariaDB** et une **API REST** (Python Flask) sur le port 5000.
- Chaque serre possède 1 **passerelle Raspberry Pi** reliée au serveur par **Ethernet** (HTTP sur TCP/IP). Il y a de 1 à 6 serres.
- Chaque passerelle est **maître Modbus RTU** sur un bus **RS485** relié à des **cartes capteurs Arduino** (esclaves), de 1 à 32 par bus.
- Les techniciens consultent un **tableau de bord web** depuis un **navigateur** (smartphone ou PC), en **HTTPS** via le Wi-Fi.`]
},
ex:[
/* ---------- 🟢 Échauffement (8) ---------- */
[1,'Repérer acteurs et cas d’utilisation','@parking',R`**Q1.** Lister les **acteurs** et **quatre cas d’utilisation** du système ParkNet.`,R`Qui sont les « personnages » qui utilisent le système (ou les systèmes extérieurs) ? Et quelles actions font-ils (verbes) ?`,R`Un acteur est **à l’extérieur** du système. Un système externe (la banque) peut être un acteur. Les cas d’utilisation sont des **verbes à l’infinitif**.`,R`**Acteurs** : Automobiliste, Abonné, Service bancaire (système externe), Technicien. (La barrière fait partie du système ParkNet : ce n’est **pas** un acteur.)
**Cas d’utilisation** : Réserver une place · S’identifier · Ajouter une recharge électrique · Payer par carte bancaire · Consulter ses factures · Consulter l’état des capteurs.
> Piège : « Barrière » et « Capteur ultrasons » sont des **éléments internes** du système, donc pas des acteurs.`,2],
[1,'Sens de la flèche «include»','',R`Dans un DAB, « Retirer de l’argent » **inclut toujours** « S’authentifier ».
Quelle écriture est correcte ?
- A) [[(S'authentifier) ..> (Retirer de l'argent) : <<include>>]]
- B) [[(Retirer de l'argent) ..> (S'authentifier) : <<include>>]]`,R`De quel ovale part la flèche pointillée ?`,R`Lis la phrase : « Retirer **inclut** S’authentifier ». Qui est le sujet de la phrase ?`,R`**Réponse B.** La flèche «include» part du cas **de base** (celui qui a besoin) et pointe vers le cas **inclus** (l’étape obligatoire).
Phrase-clé : « Retirer **inclut** S’authentifier » → la flèche part du sujet « Retirer ».`,1],
[1,'Sens de la flèche «extend»','',R`« Imprimer un reçu » n’a lieu **que si** le client le demande pendant le retrait.
Écrire la relation entre (Imprimer un reçu) et (Retirer de l'argent).`,R`Optionnel = quel stéréotype ? Et la flèche part d’où ?`,R`Optionnel → «extend». La flèche part de l’**option**.`,R`[[(Imprimer un reçu) ..> (Retirer de l'argent) : <<extend>>]]
- C’est optionnel (« que si… ») → **«extend»**.
- La flèche part de l’**extension** (Imprimer un reçu) et pointe vers la **base** (Retirer).
> Phrase-clé : « Imprimer un reçu **étend** Retirer ».`,1],
[1,'Lire un héritage d’acteurs','',R`Sur un diagramme, une flèche pleine à **triangle vide** part de l’acteur **Administrateur** et pointe vers l’acteur **Utilisateur**.
**Q.** Que peut faire l’Administrateur ?`,R`Explique ce que veut dire ce triangle entre les deux bonshommes.`,R`Triangle = « est une sorte de ». Le triangle touche le parent.`,R`C’est une **généralisation (héritage)** : l’Administrateur **est un** Utilisateur. Il peut donc faire **tous les cas d’utilisation de l’Utilisateur**, **plus** ceux qui lui sont reliés directement.
L’Utilisateur, lui, **ne peut pas** faire les actions réservées à l’Administrateur.`,1],
[1,'Associer fragment et situation','',R`Associer chaque situation à un fragment de séquence (**loop**, **alt**, **opt**) :
1. Le capteur envoie une mesure toutes les 10 s tant que le système est en marche.
2. Si le code est bon on ouvre la porte, sinon on affiche « Erreur ».
3. Si l’option e-mail est activée, on envoie un e-mail.`,R`Répétition, si/sinon, ou « si » tout seul ?`,R`Répéter = loop. Deux branches = alt. Une seule branche = opt.`,R`1 → **loop** [[ [tant que système en marche] ]] (répétition)
2 → **alt** [[ [code bon] ]] / [[ [else] ]] (deux branches)
3 → **opt** [[ [option e-mail activée] ]] (une branche, pas de sinon)`,1],
[1,'Nœud ou artefact ?','',R`Classer en **nœud matériel**, **environnement d’exécution** ou **artefact** :
Raspberry Pi 4 · Serveur web Apache · fichier [[index.php]] · Arduino Uno · SGBD MariaDB · [[capteur.ino]]`,R`Est-ce une machine, un logiciel-hôte, ou un fichier qu’on installe ?`,R`Le fichier est toujours un artefact.`,R`| Élément | Catégorie |
|---|---|
| Raspberry Pi 4, Arduino Uno | nœud matériel «device» |
| Apache, MariaDB | environnement d’exécution |
| index.php, capteur.ino | artefact |`,1],
[1,'Visibilités dans une classe','',R`Dans la classe ci-dessous, quels membres sont accessibles depuis [[main()]] ?
| Capteur |
|---|
| - adresse : int |
| # valeur : float |
| + lire() : float |
| - calibrer() : void |`,R`Que signifient -, # et + ?`,R`Seul le + est accessible de l’extérieur.`,R`Seul [[+ lire()]] est accessible depuis [[main()]].
- [[-]] private : uniquement dans la classe → adresse, calibrer().
- [[#]] protected : dans la classe **et ses classes filles** → valeur.
- [[+]] public : partout → lire().`,1],
[1,'Lire une multiplicité','',R`Entre les classes **Bus** et **Esclave**, on lit [[1]] côté Bus et [[1..32]] côté Esclave.
Traduire en une phrase.`,R`Combien d’esclaves par bus ? Combien de bus par esclave ?`,R`On lit « un Bus est relié à … Esclaves » en prenant le nombre près d’Esclave.`,R`**Un bus** relie **de 1 à 32 esclaves**, et chaque esclave est relié à **exactement un** bus.`,1],
/* ---------- 🟠 Examen (16) ---------- */
[2,'Compléter le DR cas d’utilisation','@parking',R`**Q2.** Compléter le diagramme de cas d’utilisation (le décrire en texte) : toutes les associations acteur–cas et les relations **«include»**, **«extend»** et **héritage**, avec le **sens** des flèches.`,R`Dessine (en texte) qui est relié à quoi, et pour chaque flèche dis d’où elle part et où elle arrive.`,R`Repère les mots « nécessite » (include), « peut, s’il le souhaite » / « si » (extend), « est un automobiliste particulier » (héritage).`,R`~~~uml
Automobiliste -- (Réserver une place)
(Réserver une place) ..> (S'identifier) : <<include>>
(Ajouter une recharge) ..> (Réserver une place) : <<extend>>
Automobiliste -- (Entrer dans le parking)
(Payer par carte) ..> (Entrer dans le parking) : <<extend>>
(Payer par carte) -- ServiceBancaire
Abonne --|> Automobiliste
Abonne -- (Consulter ses factures)
Technicien -- (Consulter l'état des capteurs)
~~~
- « **nécessite** d’être identifié » → include, de Réserver **vers** S’identifier.
- « **peut, s’il le souhaite** » → extend, de Ajouter recharge **vers** Réserver.
- « **si** la plaque est inconnue… peut payer » → extend, de Payer **vers** Entrer.
- « un abonné **est un** automobiliste » → héritage, triangle **côté Automobiliste**.
> Barème : 1 pt par relation correcte (sens compris), 0 si la flèche est inversée.`,4],
[2,'Justifier include ou extend','@parking',R`**Q3.** Justifier, à l’aide du cahier des charges, le choix d’une relation **«include»** entre « Réserver une place » et « S’identifier », et d’une relation **«extend»** entre « Ajouter une recharge » et « Réserver une place ».`,R`Pour chacune, cite la phrase du texte qui prouve « obligatoire » ou « optionnel ».`,R`Une justification = citation + règle UML.`,R`- **«include»** : le texte dit « toute réservation **nécessite** d’être identifié ». L’identification est réalisée **à chaque fois** → comportement **obligatoire** inclus dans la réservation.
- **«extend»** : le texte dit « **peut, s’il le souhaite**, ajouter une recharge ». Cette action n’a lieu **que sous condition** → comportement **optionnel** qui étend la réservation.
> Ce qui rapporte les points : la **citation** + le mot **obligatoire / optionnel**.`,2],
[2,'Héritage Technicien / Administrateur','',R`Dans une GTB (gestion technique de bâtiment) :
- le **Technicien** peut « Consulter les alarmes » et « Acquitter une alarme » ;
- l’**Administrateur** peut faire tout ce que fait le technicien, et en plus « Gérer les comptes ».
**Q.** Proposer la représentation la plus simple (sans dupliquer les associations).`,R`Comment éviter de relier deux fois les mêmes ovales aux deux acteurs ?`,R`L’acteur qui en fait le plus hérite de celui qui en fait le moins.`,R`~~~uml
Technicien -- (Consulter les alarmes)
Technicien -- (Acquitter une alarme)
Administrateur --|> Technicien
Administrateur -- (Gérer les comptes)
~~~
L’Administrateur **hérite** du Technicien : le triangle vide est **côté Technicien** (acteur le plus général). Pas besoin de relier l’Administrateur aux deux premiers cas.
> Piège : faire hériter le Technicien de l’Administrateur donnerait au technicien le droit de gérer les comptes.`,2],
[2,'Fragment loop : 3 essais','',R`Un digicode laisse **3 essais** au maximum. À chaque essai, le **Clavier** envoie [[verifier(code)]] au **Contrôleur**, qui répond [[resultat]].
**Q.** Écrire le fragment de séquence (PlantUML ou texte) avec la bonne garde.`,R`Quel fragment pour répéter, et quelle condition pour s’arrêter ?`,R`La garde doit contenir la condition de répétition : nombre d’essais ET code faux.`,R`~~~uml
loop [essai <= 3 et code incorrect]
  Clavier -> Controleur : verifier(code)
  Controleur --> Clavier : resultat
end
~~~
- Fragment **loop** car on répète.
- La garde réunit **deux conditions** : on recommence tant qu’on n’a pas dépassé 3 essais **et** que le code est faux.
> Variante acceptée : [[loop [1..3]]] avec un **break [code correct]** à l’intérieur.`,2],
[2,'Fragment alt : badge valide / refusé','@seqbadge',R`**Q4.** Représenter l’étape 4 du scénario avec le fragment adapté.`,R`Il y a un « si » et un « sinon » : quel cadre ?`,R`Deux compartiments séparés par un pointillé, une garde chacun.`,R`~~~uml
alt [badge autorisé]
  Lecteur -> Gache : ouvrir()
  Gache --> Lecteur : ok
else [badge refusé]
  Lecteur -> Lecteur : clignoterLedRouge()
end
~~~
- **alt** (si/sinon), **deux** compartiments séparés par un trait pointillé.
- Le message du sinon est un **message réflexif** (le Lecteur s’envoie le message à lui-même).`,3],
[2,'Fragment opt : SMS facultatif','',R`Après chaque alarme, le **Serveur** envoie un SMS au **Gardien** **uniquement si** l’option « astreinte » est activée.
**Q.** Quel fragment utiliser ? L’écrire.`,R`Il n’y a pas de « sinon » : quel cadre ?`,R`alt sans sinon = opt.`,R`~~~uml
opt [astreinte activée]
  Serveur -> Gardien : envoyerSMS(alarme)
end
~~~
**opt** : un seul compartiment exécuté seulement si la garde est vraie. Utiliser alt ici serait faux car il n’y a **aucune action** dans le cas contraire.`,2],
[2,'Lire un diagramme de séquence','',R`~~~uml
participant Appli
participant API
participant BDD
Appli -> API : GET /mesures?serre=2
API -> BDD : SELECT ... WHERE serre=2
BDD --> API : 12 lignes
loop [pour chaque ligne]
  API -> API : convertirEnJSON()
end
API --> Appli : 200 OK + JSON
~~~
**Q.** a) Qui initie l’échange ? b) Combien de fois [[convertirEnJSON()]] est-il appelé ici ? c) Quel est le dernier message ?`,R`Lis de haut en bas, comme une BD.`,R`La boucle tourne une fois par ligne reçue.`,R`a) **L’Appli** (premier message, en haut).
b) La BDD renvoie **12 lignes** et la boucle est [[pour chaque ligne]] → **12 appels**.
c) La **réponse** de l’API à l’Appli : [[200 OK + JSON]] (flèche pointillée = retour).`,2],
[2,'Cardinalités du déploiement','@depl',R`**Q5.** Indiquer les **cardinalités** sur les liens Serveur–Passerelle et Passerelle–Carte capteur.`,R`Combien de passerelles pour un serveur ? Combien de cartes pour une passerelle ?`,R`Lis « de 1 à 6 serres » et « de 1 à 32 par bus ».`,R`| Lien | Côté gauche | Côté droit |
|---|---|---|
| Serveur — Passerelle | 1 (serveur) | 1..6 (passerelles) |
| Passerelle — Carte capteur | 1 (passerelle maître) | 1..32 (esclaves) |
Justification : une passerelle par serre et 1 à 6 serres ; le bus RS485 accepte **32 nœuds par segment** {{cours:Le bus RS485}}.`,2],
[2,'Supports et protocoles du déploiement','@depl',R`**Q6.** Pour chaque liaison du déploiement, indiquer le **support physique** et le **protocole applicatif**.`,R`Le câble (ou la radio) d’un côté, le « langage » de l’autre.`,R`Support = Ethernet, RS485, Wi-Fi. Protocole = HTTP, HTTPS, Modbus RTU.`,R`| Liaison | Support | Protocole |
|---|---|---|
| Serveur ↔ Passerelle | Ethernet (câble RJ45) | HTTP (API REST) sur TCP/IP |
| Passerelle ↔ Cartes Arduino | bus RS485 (2 fils différentiels) | Modbus RTU |
| Navigateur ↔ Serveur | Wi-Fi + réseau IP | HTTPS |
> Piège : RS485 n’est **que la couche physique**, Modbus est le protocole {{cours:Le bus RS485}}.`,3],
[2,'Du code C++ au diagramme de classe','',R`~~~cpp
class Led {
  private:
    int broche;
  public:
    Led(int pin);
    void allumer();
    void eteindre();
    void basculer();
};
~~~
**Q.** Représenter la classe en UML (3 compartiments) avec les visibilités.`,R`Recopie les membres en mettant -, + et les types.`,R`Format : [[visibilité nom : type]] et [[visibilité méthode(param : type) : retour]].`,R`| Led |
|---|
| - broche : int |
| + Led(pin : int) |
| + allumer() : void |
| + eteindre() : void |
| + basculer() : void |
Le constructeur porte le nom de la classe et **n’a pas de type de retour** {{cours:Fiche savoir n°12}}.`,2],
[2,'Multiplicités depuis une phrase','',R`« Un **Bâtiment** comporte **une ou plusieurs** Salles. Une **Salle** est équipée de **0 à 4** Capteurs. Un **Capteur** est installé dans **une seule** Salle. »
**Q.** Donner les multiplicités sur les deux associations.`,R`Pour chaque trait, quel nombre de chaque côté ?`,R`On écrit le nombre **près de la classe comptée**.`,R`- Bâtiment **1** —— **1..*** Salle (une salle appartient à un seul bâtiment).
- Salle **1** —— **0..4** Capteur.
> Le [[1..*]] est écrit **près de Salle** car c’est le nombre de salles par bâtiment.`,2],
[2,'Relations d’exigences','',R`Exigence **id=2.1** : « La température de la serre est mesurée à ±0,5 °C ».
- Le bloc **Capteur DS18B20** réalise cette mesure.
- Le **Test T4** compare la mesure à un thermomètre étalon.
- L’exigence **id=2** « Surveiller le climat de la serre » contient l’exigence 2.1.
**Q.** Nommer chaque relation et donner son sens.`,R`Pour chaque élément, quel mot-clé SysML et dans quel sens va la flèche ?`,R`satisfy / verify / contenance.`,R`- DS18B20 ⟶ 2.1 : **«satisfy»** (le composant réalise l’exigence).
- T4 ⟶ 2.1 : **«verify»** (le test prouve l’exigence).
- 2 ⊕—— 2.1 : **contenance**, le ⊕ est **côté exigence 2** (la mère).`,2],
[2,'Rédiger une exigence mesurable','',R`Le client écrit : « Le système doit alerter **rapidement** le gardien en cas d’intrusion. »
**Q.** Réécrire cette exigence pour qu’elle soit **vérifiable**, puis proposer un test «verify».`,R`Remplace le mot flou par un chiffre et dis comment le mesurer.`,R`Une exigence vérifiable contient une valeur et une unité.`,R`**Exigence (id=3.2)** : « Le gardien reçoit une notification **en moins de 5 secondes** après la détection d’une intrusion. »
**Test** : déclencher 20 fois le capteur d’ouverture, chronométrer le délai entre détection (horodatage serveur) et réception sur le smartphone ; **critère** : 100 % des délais < 5 s.`,2],
[2,'Trouver l’erreur','',R`Un élève a écrit :
~~~uml
(S'authentifier) ..> (Consulter son compte) : <<include>>
(Consulter son compte) ..> (Exporter en PDF) : <<extend>>
Client <|-- ClientPremium
~~~
Sachant que consulter son compte **exige** de s’authentifier, que l’export PDF est **facultatif** et qu’un client premium **est un** client, corriger.`,R`Vérifie le sens de chaque flèche.`,R`Deux flèches sur trois sont inversées.`,R`~~~uml
(Consulter son compte) ..> (S'authentifier) : <<include>>
(Exporter en PDF) ..> (Consulter son compte) : <<extend>>
Client <|-- ClientPremium
~~~
- include : de la **base** vers l’inclus → inversée chez l’élève.
- extend : de l’**extension** vers la base → inversée aussi.
- L’héritage était **correct** : [[Client <|-- ClientPremium]] place le triangle côté Client (le parent).`,3],
[2,'Messages synchrones et retours','@seqbadge',R`**Q7.** Pour les étapes 2 et 3, indiquer quels messages sont des **appels synchrones** et lesquels sont des **retours**. Comment les dessine-t-on ?`,R`Qui attend une réponse ? Quel trait pour la réponse ?`,R`Appel synchrone = trait plein + pointe pleine ; retour = pointillés.`,R`- [[verifier(uid)]] Lecteur → Serveur : **appel synchrone** (trait plein, pointe pleine) : le lecteur attend la réponse.
- [[chercherBadge(uid)]] Serveur → Base : **appel synchrone**.
- « droits » Base → Serveur, puis « résultat » Serveur → Lecteur : **retours** (flèches **pointillées**).`,2],
[2,'Composition ou agrégation ?','',R`Choisir **composition** ou **agrégation** et placer le losange :
a) Une **Trame Modbus** et ses **Champs** (adresse, fonction, données, CRC).
b) Une **Salle de TP** et les **PC** qu’on peut déplacer dans une autre salle.`,R`La partie peut-elle exister sans le tout ?`,R`Plein = « meurt avec », vide = « peut vivre seul ».`,R`a) **Composition** (losange **plein** côté Trame) : un champ n’a aucun sens sans sa trame ; détruire la trame détruit ses champs.
b) **Agrégation** (losange **vide** côté Salle) : un PC existe encore si la salle est supprimée.`,2],
/* ---------- 🔴 Hard (16) ---------- */
[3,'Cas d’utilisation complet (3 relations)','',R`**Borne de recharge connectée.** « L’**usager** démarre une charge. Démarrer une charge **impose** de s’identifier, soit **par badge RFID**, soit **par l’application** (ce sont deux façons de s’identifier). **Si** la borne détecte un défaut d’isolement, elle **arrête la charge** d’urgence. Le **gestionnaire** est un usager qui peut aussi **modifier les tarifs**. Le **système de facturation** externe reçoit les consommations. »
**Q.** Écrire le diagramme complet et justifier chaque relation.`,R`Il y a include, extend, héritage d’acteurs **et** héritage entre cas d’utilisation.`,R`« soit par badge, soit par l’application, deux façons de s’identifier » = généralisation de cas d’utilisation.`,R`~~~uml
Usager -- (Démarrer une charge)
(Démarrer une charge) ..> (S'identifier) : <<include>>
(S'identifier par badge) --|> (S'identifier)
(S'identifier par appli) --|> (S'identifier)
(Arrêter en urgence) ..> (Démarrer une charge) : <<extend>>
Gestionnaire --|> Usager
Gestionnaire -- (Modifier les tarifs)
(Démarrer une charge) -- SystemeFacturation
~~~
- **include** : « impose » → obligatoire.
- **Héritage de cas** : badge et appli sont **deux sortes** d’identification (triangle côté S’identifier).
- **extend** : « si défaut » → conditionnel (point d’extension : défaut d’isolement).
- **Héritage d’acteurs** : le gestionnaire **est un** usager.
- Le système de facturation est un **acteur secondaire** associé au cas.
> Pièges : mettre l’arrêt d’urgence en include (il n’arrive pas à chaque charge) ; mettre le système de facturation dans le rectangle.`,5],
[3,'Séquence imbriquée loop + alt + opt','',R`Une passerelle interroge **3 capteurs** Modbus en boucle. Pour chaque capteur : elle envoie [[lireRegistre(adr)]] ; **si** la réponse arrive avant 500 ms elle stocke la valeur, **sinon** elle incrémente un compteur d’erreurs. À la fin du tour, **si** le compteur dépasse 2, elle envoie [[alerte()]] au Serveur.
**Q.** Écrire le diagramme de séquence complet.`,R`Une boucle qui contient un si/sinon, puis une option après la boucle.`,R`L’opt est **en dehors** du loop (« à la fin du tour »).`,R`~~~uml
participant Passerelle
participant Capteur
participant Serveur
loop [pour adr = 1 à 3]
  Passerelle -> Capteur : lireRegistre(adr)
  alt [réponse < 500 ms]
    Capteur --> Passerelle : valeur
    Passerelle -> Passerelle : stocker(valeur)
  else [timeout]
    Passerelle -> Passerelle : erreurs++
  end
end
opt [erreurs > 2]
  Passerelle -> Serveur : alerte()
end
~~~
> Pièges : mettre l’opt **dans** la boucle (alerte envoyée plusieurs fois) ; oublier [else] ; la réponse n’existe pas dans la branche timeout.`,5],
[3,'Séquence → code C++','',R`~~~uml
loop [i = 0 ; i < nbCapteurs]
  Station -> Capteur[i] : lireTemp()
  Capteur[i] --> Station : t
  alt [t > seuil]
    Station -> Ventilo : demarrer()
  else
    Station -> Ventilo : arreter()
  end
end
~~~
**Q.** Écrire le code C++ de la méthode [[Station::cycle()]] correspondant (les capteurs sont dans un [[std::vector<Capteur> capteurs]], le ventilateur est l’attribut [[ventilo]]).`,R`Traduis loop en for, alt en if/else.`,R`[[capteurs.size()]] donne nbCapteurs.`,R`~~~cpp
void Station::cycle() {
    for (size_t i = 0; i < capteurs.size(); i++) {   // loop
        float t = capteurs[i].lireTemp();            // message + retour
        if (t > seuil) {                             // alt [t > seuil]
            ventilo.demarrer();
        } else {                                     // [else]
            ventilo.arreter();
        }
    }
}
~~~
- **loop** → [[for]] ; **alt** → [[if / else]] ; le **retour** [[t]] devient la valeur renvoyée par [[lireTemp()]].`,4],
[3,'Déploiement + adressage IP','@depl',R`Le serveur est en **192.168.10.5/24**. Les passerelles sont dans le réseau **192.168.20.0/26**. Un routeur relie les deux réseaux (192.168.10.254 et 192.168.20.62).
**Q.** a) Combien de passerelles peut-on adresser au maximum dans 192.168.20.0/26 (routeur compris) ? b) Quelle passerelle par défaut configurer sur une passerelle Raspberry ? c) Cela respecte-t-il la cardinalité du déploiement ?`,R`Calcule le nombre d’hôtes du /26, trouve la patte du routeur côté passerelles, compare à 1..6.`,R`/26 → 6 bits pour les hôtes.`,R`a) /26 → 32 − 26 = **6 bits** d’hôtes → \(2^{6} - 2\) = **62 adresses** utilisables (192.168.20.1 à .62). Le routeur en prend une (.62) → **61 passerelles** possibles.
b) Passerelle par défaut = l’adresse du routeur **dans le même réseau** : **192.168.20.62** (et pas 192.168.10.254 qui est dans l’autre réseau).
c) Oui : la cardinalité prévoit **1..6** passerelles, largement inférieur à 61.`,4],
[3,'Diagramme de classes → classe C++','',R`| Capteur |
|---|
| - adresse : uint8_t |
| - derniereValeur : float |
| + Capteur(adr : uint8_t) |
| + getAdresse() : uint8_t |
| + setDerniereValeur(v : float) : void |
| + getDerniereValeur() : float |
**Q.** Écrire la déclaration **et** l’implémentation complètes de la classe en C++. Le mutateur doit refuser les valeurs hors de [−40 ; 125].`,R`Écris la classe avec private/public, le constructeur, les accesseurs (get) et le mutateur (set) qui vérifie la plage.`,R`Le constructeur initialise adresse et met derniereValeur à 0.`,R`~~~cpp
#include <cstdint>
class Capteur {
  private:
    uint8_t adresse;
    float derniereValeur;
  public:
    Capteur(uint8_t adr);
    uint8_t getAdresse();
    void setDerniereValeur(float v);
    float getDerniereValeur();
};

Capteur::Capteur(uint8_t adr) {
    adresse = adr;
    derniereValeur = 0.0;
}
uint8_t Capteur::getAdresse() { return adresse; }
float Capteur::getDerniereValeur() { return derniereValeur; }
void Capteur::setDerniereValeur(float v) {
    if (v >= -40 && v <= 125) {      // le mutateur protège l'attribut
        derniereValeur = v;
    }
}
~~~
> Ce qui est attendu : attributs **private**, méthodes **public**, **opérateur de portée** [[Capteur::]] pour l’implémentation, contrôle dans le **mutateur**.`,5],
[3,'Héritage : du Python au diagramme','',R`~~~python
class Equipement:
    def __init__(self, nom, ip):
        self._nom = nom
        self._ip = ip
    def ping(self):
        return True

class Camera(Equipement):
    def __init__(self, nom, ip, resolution):
        super().__init__(nom, ip)
        self.__resolution = resolution
    def capturer(self):
        return "image.jpg"
~~~
**Q.** Dessiner le diagramme de classes (visibilités comprises) et dire quelles méthodes possède un objet [[Camera]].`,R`Deux classes, une flèche d’héritage. En Python, un _ = protégé, deux __ = privé.`,R`Le triangle vide est côté Equipement.`,R`| Equipement |
|---|
| # nom : str |
| # ip : str |
| + Equipement(nom, ip) / + ping() : bool |
| Camera |
|---|
| - resolution : str |
| + Camera(nom, ip, resolution) / + capturer() : str |
[[Camera --|> Equipement]] (triangle vide **côté Equipement**).
Un objet Camera possède **ping()** (hérité) **et capturer()**, ainsi que les attributs nom, ip, resolution.
> Convention : [[_attr]] ≈ protected (#), [[__attr]] ≈ private (−).`,4],
[3,'Exigences → plan de test','',R`Exigences d’une station météo :
- **id=1** « Mesurer les conditions météo » contient :
- **id=1.1** « Mesurer la vitesse du vent de 0 à 150 km/h, résolution 1 km/h »
- **id=1.2** « Transmettre une mesure toutes les 10 min au serveur »
- **id=1.3** « La station est autonome 7 jours sans soleil », elle aussi contenue dans 1, et **dérivée** de l’exigence **id=0** « Fonctionner sur site isolé ».
**Q.** a) Écrire les relations (sens compris). b) Proposer un test «verify» pour 1.2.`,R`Contenance, deriveReqt, puis un test concret avec critère.`,R`deriveReqt part de l’exigence dérivée (1.3).`,R`a)
~~~uml
R1 +-- R11
R1 +-- R12
R1 +-- R13
R13 ..> R0 : <<deriveReqt>>
~~~
(⊕ côté 1 ; deriveReqt **de 1.3 vers 0**.)
b) **Test T12** : laisser la station 2 h, relever les horodatages des enregistrements reçus par le serveur ; **critère** : 12 enregistrements, écart entre deux mesures = 10 min ± 5 s.`,4],
[3,'QCM piège sur «extend»','',R`Une seule affirmation est **vraie**. Laquelle ?
- A) Le cas étendu (la base) doit connaître le cas qui l’étend.
- B) Les points d’extension (les endroits où une option peut s’ajouter) sont notés **dans le cas de base**.
- C) Un «extend» est exécuté à chaque fois que le cas de base l’est.
- D) La flèche «extend» part de la base.`,R`Rappelle-toi qui « ajoute » quoi et où se note la condition.`,R`La base déclare ses « points d’extension » (ex : « défaut détecté »).`,R`**Réponse B.**
- A faux : la base **ignore** l’extension (c’est l’extension qui connaît la base).
- C faux : c’est la définition de include.
- D faux : la flèche part de l’**extension**.
- B vrai : la base liste ses **points d’extension** (rubrique « extension points ») et la condition est notée sur la relation.`,2],
[3,'Trouver 3 erreurs dans une séquence','',R`~~~uml
participant Client
participant Serveur
Serveur -> Client : GET /index.html
Client --> Serveur : 200 OK
alt [authentifié]
  Serveur --> Client : page privée
end
loop
  Client -> Serveur : ping
end
~~~
Un navigateur (Client) demande une page au Serveur web. **Q.** Trouver et corriger **3 erreurs**.`,R`Qui demande la page ? Un alt avec un seul cas ? Une boucle sans condition ?`,R`Regarde le sens des requêtes, la forme du fragment, les gardes.`,R`1. **Sens inversé** : c’est le **Client** qui envoie [[GET /index.html]] au Serveur, et le **Serveur** qui répond [[200 OK]].
2. **alt avec un seul compartiment** : sans « sinon », il faut **opt** [[ [authentifié] ]] (ou ajouter [[else [non authentifié]]] → 401/redirection).
3. **loop sans garde** : ajouter la condition, ex. [[loop [toutes les 30 s, tant que la page est ouverte]]].
~~~uml
Client -> Serveur : GET /index.html
Serveur --> Client : 200 OK
opt [authentifié]
  Serveur --> Client : page privée
end
loop [toutes les 30 s tant que la page est ouverte]
  Client -> Serveur : ping
end
~~~`,3],
[3,'Généralisation de cas d’utilisation','',R`Pour « **Payer** », le parking accepte la **carte bancaire**, le **sans-contact par smartphone** et les **espèces**. Payer est inclus dans « Sortir du parking ».
**Q.** Représenter ces 4 cas et leurs relations. Pourquoi ne faut-il **pas** utiliser trois «extend» ?`,R`Ce sont trois manières de payer : quelle relation dit « est une sorte de » ?`,R`Généralisation de cas d’utilisation (triangle vers Payer).`,R`~~~uml
(Sortir du parking) ..> (Payer) : <<include>>
(Payer par CB) --|> (Payer)
(Payer sans contact) --|> (Payer)
(Payer en espèces) --|> (Payer)
~~~
On utilise la **généralisation** : chaque mode **est une sorte de** paiement. «extend» signifierait un comportement **ajouté en option** au paiement — or ici on ne paie **qu’une fois**, d’une façon parmi trois.`,3],
[3,'Déploiement + pare-feu iptables','@depl',R`Le serveur Linux de la supervision filtre avec **iptables** (politique INPUT à DROP). Les passerelles (192.168.20.0/26) doivent pouvoir joindre l’API (port 5000/TCP) ; l’administrateur (192.168.10.50) doit pouvoir se connecter en SSH.
**Q.** a) D’après le déploiement, quel nœud héberge le SGBD ? Le port 3306 doit-il être ouvert depuis les passerelles ? b) Écrire les règles iptables nécessaires sur le serveur.`,R`Lis le déploiement : qui parle à la base ? Puis autorise seulement ce qui est utile (chaîne INPUT car le serveur est la destination).`,R`Les passerelles parlent à l’API, pas directement à la base. Le serveur est la destination → INPUT.`,R`a) Le SGBD MariaDB est **sur le serveur**, utilisé **localement par l’API**. Les passerelles n’utilisent que l’API → **ne pas ouvrir 3306** (moindre privilège).
b)
~~~bash
iptables -P INPUT DROP
iptables -A INPUT -m state --state ESTABLISHED,RELATED -j ACCEPT
iptables -A INPUT -i lo -j ACCEPT
iptables -A INPUT -p tcp -s 192.168.20.0/26 --dport 5000 -j ACCEPT
iptables -A INPUT -p tcp -s 192.168.10.50 --dport 22 -j ACCEPT
~~~
- **INPUT** car les paquets sont **destinés au serveur lui-même** (FORWARD serait pour un routeur qui fait transiter).
- [[ESTABLISHED,RELATED]] laisse passer les réponses ; [[lo]] pour l’API qui parle à MariaDB en local.`,5],
[3,'Séquence → requêtes REST','',R`~~~uml
participant Appli
participant API
Appli -> API : creerMesure(json)
API --> Appli : créée (id=57)
Appli -> API : lireMesure(57)
API --> Appli : mesure
Appli -> API : corrigerValeur(57, 21.4)
API --> Appli : ok
Appli -> API : supprimerMesure(57)
API --> Appli : ok, plus de contenu
~~~
**Q.** Traduire chaque appel en requête HTTP (méthode + URL) et donner le code de statut attendu.`,R`Associe créer / lire / modifier un champ / supprimer aux méthodes HTTP.`,R`CRUD : POST, GET, PATCH (modif partielle), DELETE.`,R`| Message | Requête | Statut |
|---|---|---|
| creerMesure | [[POST /mesures]] + body JSON | **201 Created** |
| lireMesure(57) | [[GET /mesures/57]] | **200 OK** |
| corrigerValeur | [[PATCH /mesures/57]] body [[{"valeur":21.4}]] | **200 OK** |
| supprimerMesure | [[DELETE /mesures/57]] | **204 No Content** (ou 200) |
> PATCH car on ne modifie **qu’un champ** ; PUT remplacerait toute la ressource.`,4],
[3,'Classes → tables SQL (n-n)','',R`| Etudiant | | Module |
|---|---|---|
| - numEtu : int / - nom : string | **0..*** —— **1..*** | - code : string / - intitule : string |
Un étudiant suit **au moins un** module ; un module est suivi par **zéro ou plusieurs** étudiants. On veut stocker la **note** obtenue.
**Q.** Écrire les ordres [[CREATE TABLE]] (MySQL) nécessaires.`,R`Une relation « plusieurs à plusieurs » ne tient pas dans deux tables : il en faut une troisième.`,R`La table d’association a une clé primaire composée des deux clés étrangères, et porte la note.`,R`~~~sql
CREATE TABLE Etudiant (
  numEtu INT PRIMARY KEY,
  nom VARCHAR(50) NOT NULL
);
CREATE TABLE Module (
  code VARCHAR(10) PRIMARY KEY,
  intitule VARCHAR(80)
);
CREATE TABLE Suivre (
  numEtu INT,
  code VARCHAR(10),
  note DECIMAL(4,2),
  PRIMARY KEY (numEtu, code),
  FOREIGN KEY (numEtu) REFERENCES Etudiant(numEtu),
  FOREIGN KEY (code) REFERENCES Module(code)
);
~~~
- **n-n** ⇒ table d’association **Suivre**.
- Sa clé primaire = **(numEtu, code)** ; chaque colonne est aussi une **clé étrangère**.
- La **note** dépend du couple étudiant-module → elle va dans Suivre.`,5],
[3,'Compter les messages d’une boucle','',R`~~~uml
loop [pour chaque capteur c (N = 4)]
  Maitre -> c : requete()
  alt [c répond]
    c --> Maitre : trame
  else [pas de réponse]
    loop [2 nouvelles tentatives]
      Maitre -> c : requete()
    end
  end
end
~~~
Le capteur n°3 ne répond **jamais**, les autres répondent du premier coup.
**Q.** Combien de messages [[requete()]] le maître envoie-t-il ? Combien de trames reçoit-il ?`,R`Compte capteur par capteur.`,R`Capteur 3 : 1 requête + 2 tentatives.`,R`- Capteurs 1, 2, 4 : **1 requête** chacun → 3.
- Capteur 3 : 1 requête + **2 tentatives** → 3.
- **Total requêtes = 6.** Trames reçues = **3** (capteurs 1, 2 et 4).`,3],
[3,'Vrai ou faux : 5 affirmations','',R`Répondre **Vrai/Faux** et corriger les fausses :
1. Dans un diagramme de déploiement, un artefact peut être placé dans un nœud.
2. Le triangle de l’héritage est du côté de la classe fille.
3. Dans un alt, la garde [else] est facultative.
4. Un acteur peut être un système informatique externe.
5. «include» représente un comportement optionnel.`,R`Une affirmation fausse = une règle UML mal dite.`,R`Deux affirmations sont fausses.`,R`1. **Vrai** : l’artefact est **déployé dans** le nœud.
2. **Faux** : le triangle est **côté classe mère** (la plus générale).
3. **Vrai** : le dernier compartiment peut porter une condition explicite (ex. [[ [badge refusé] ]]) au lieu de [[ [else] ]]. Attention : un alt garde **au moins deux** compartiments ; avec un seul, on utilise **opt**.
4. **Vrai** : ex. le service bancaire, un serveur SMTP.
5. **Faux** : include = **obligatoire** ; c’est **extend** qui est optionnel.`,3],
[3,'Diagramme de séquence → trames Modbus','',R`~~~uml
Maitre -> Esclave5 : lireHolding(adr=0, nb=2)
Esclave5 --> Maitre : 2 registres
Maitre -> Esclave5 : ecrireRegistre(adr=10, val=300)
Esclave5 --> Maitre : écho
~~~
**Q.** Écrire en hexadécimal le début des deux trames de requête (adresse, fonction, données), sans le CRC.`,R`Adresse esclave, code fonction (03 lire, 06 écrire un registre), puis adresses et valeurs sur 2 octets.`,R`300 en hexa = 0x012C.`,R`**Lecture** (fonction 03) : [[05 03 00 00 00 02]] + CRC
- 05 = esclave 5 ; 03 = lire holding registers ; 00 00 = registre de départ 0 ; 00 02 = 2 registres.
**Écriture** (fonction 06) : [[05 06 00 0A 01 2C]] + CRC
- 00 0A = registre 10 ; 300 = 256 + 44 = **0x012C**.
{{cours:Le protocole Modbus}}`,4],
[3,'Concevoir un diagramme de classes','',R`« Un **Bus** RS485 possède **un** Maître et **de 1 à 32** Esclaves. Le Maître et les Esclaves sont des **Noeuds** qui ont tous une **adresse** (entier) et une méthode **envoyer(trame)**. Seul le Maître possède la méthode **interroger(adresse)**. Si on supprime le Bus, ses nœuds n’ont plus de raison d’exister. »
**Q.** Proposer le diagramme de classes complet (classes, attributs, méthodes, relations, multiplicités).`,R`Trouve la classe mère, les deux filles, et la relation entre Bus et Nœud.`,R`« n’ont plus de raison d’exister » = composition (losange plein côté Bus).`,R`~~~uml
class Noeud {
  # adresse : int
  + envoyer(trame) : void
}
class Maitre {
  + interroger(adresse : int) : void
}
class Esclave
class Bus
Maitre --|> Noeud
Esclave --|> Noeud
Bus *-- "1" Maitre
Bus *-- "1..32" Esclave
~~~
- **Héritage** : Maître et Esclave **sont des** Noeuds (adresse + envoyer() hérités).
- **Composition** (losange plein côté Bus) : les nœuds disparaissent avec le bus.
- Multiplicités **1** et **1..32**.`,5]
]});
