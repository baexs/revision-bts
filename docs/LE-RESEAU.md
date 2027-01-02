# Le réseau (version 3.1)

Tout le programme du BTS sous la forme d'un centre de données, de nuit, qu'on explore en plongeant dedans.
Remplace « Le local » (la pièce en 3D), abandonné : le prototype reste dans la branche `local-3d`.

**Aucune publication sans l'accord du propriétaire du projet.**

## Ce que représente chaque chose

| Dans la salle | Dans l'appli |
|---|---|
| Le cœur lumineux | Les jours restants avant l'examen |
| Un secteur | Une épreuve (E4, U3, U2, oraux, CGE) |
| Une zone et son enseigne | Un thème |
| Une baie | Un chapitre du cours |
| Un serveur et son voyant | Un exercice |
| La fibre blanc chaud | « Le fil » : du cœur aux exercices du jour |
| Une baie fermée avec ventilateurs | Rien : elle remplit la salle, elle n'a jamais de voyant |

Trois formes, pour ne jamais compter sur la couleur seule : barre entière turquoise = réussi, barre courte corail = à revoir, éteint = jamais fait.
Le fil du jour est une fibre **blanc chaud** qui finit par une prise ronde à gauche du serveur.

**835 voyants** : 677 exercices et les 158 questions des 6 sujets blancs (zone « Sujets blancs », deux baies par sujet).

`data/reseau.js` dit dans quelle baie va chaque exercice (fonctions pures, partagées par la salle et par la liste). Un chapitre de plus de 14 exercices occupe deux baies.

## Le parcours, sans coupure

1. Vue d'ensemble. 2. Survol : la zone s'allume, le reste s'assombrit, petite étiquette. 3. Clic : plongée dans l'allée.
4. Clic : devant la baie. 5. Clic : la caméra entre dans l'écran du serveur, qui devient le vrai exercice. « Retour » refait le chemin.

## Règles

- Mouvements de moins d'une seconde, qu'on peut passer. Animations réduites respectées.
- Version liste complète : clavier, lecteur d'écran, appareil sans 3D, ou si la carte graphique lâche.
- Three.js en local, chargé à l'ouverture seulement, hors ligne, CSP inchangée.
- Le rendu s'arrête quand rien ne bouge. La qualité s'adapte à l'appareil.
- Thème clair : la même salle à l'aube.
- Secrets : théière 418, canard en plastique, câble débranché, chat sur un serveur chaud. Chacun apprend une notion, aucun contenu utile n'est caché.
- L'accueil garde « Continuer » en premier. « Le réseau » s'ouvre par un aperçu et devient la vue principale de « Progression ».

## Où on en est (nuit du 2 janvier 2027)

Consigne du propriétaire : avancer seul toute la nuit, sans publier (ni fusion dans `main`, ni tag `v`).

- [x] 1. « Protocoles » du début à la fin : plongée, vrai exercice, retour, voyant qui s'allume. Cœur sur les vrais jours.
- [x] 2. Lisibilité : 18 zones et 5 épreuves nommées, rotation, enseignes qui ne se chevauchent jamais, téléphone recadré, trois formes.
- [x] 3. Vraie progression, belle salle éteinte : la fibre mène au premier exercice.
- [x] 4. Fluidité, qualité automatique (4 niveaux), liste de secours au même endroit.
- [x] 5. Toutes les zones rattachées à la main : 18 zones, 166 baies, 835 voyants. Les chapitres sans exercice n’ont pas de baie (4).
- [x] 6. Quatre intrus, liste complète (avec les intrus), salle à l'aube, aperçu sur l'accueil et dans Progression. Hors ligne essayé avec le serveur arrêté.
- [x] 7. Version 3.1.0 préparée, tests, installateur Windows local (`3.1.0-beta.1`, voir plus bas).
- [x] 8. Examen blanc en plein écran : branche `examen-blanc` (version 3.2.0, non publiée), détails dans son `docs/EXAMEN-BLANC.md`.

## Demandé avec le premier accord

- Le cœur affiche les vrais jours restants, avec le même calcul que l'accueil (129 le 2 janvier 2027).
- Toutes les épreuves se voient et ont un nom, même au premier plan. La salle tourne à la souris ou au doigt.
- Noms des zones plus clairs et plus grands. Titres des chapitres lisibles sans effort, même sur téléphone.
- Téléphone : cœur plus petit, cadrage vers les baies, reflet du nombre adouci.
- « À revoir » et « fil du jour » se distinguent sans la couleur. Piste : barre entière = réussi, barre courte = à revoir, éteint = jamais fait ; la fibre devient blanc chaud.
- Vraie progression. Salle éteinte au début, belle, avec la fibre qui mène au premier voyant.
- 60 images/s sur PC, 30 au moins sur un téléphone moyen, qualité qui baisse toute seule. Piste : image allégée pendant les mouvements, pleine qualité à l'arrêt, brume calculée en petit.
- Si la 3D lâche : retour à la liste, au même endroit, sans perdre l'exercice en cours.

Mesures, toutes sur la puce Intel UHD Graphics d'un i7-13620H (pas la RTX 4060 du même PC), image complète en mouvement :

| | Maquette | Niveau 1 | Niveau 2 | Niveau 3 | Niveau 4 |
|---|---|---|---|---|---|
| 1920 x 1080, vue d'ensemble | 30,5 ms | 16,8 ms | 12,0 ms | 8,0 ms | 6,3 ms |
| 1920 x 1080, allée | 25,9 ms | 16,0 ms | 11,7 ms | 8,3 ms | 5,9 ms |
| Format téléphone, vue d'ensemble | | 9,2 ms | 6,7 ms | 5,3 ms | 3,8 ms |

60 images/s demandent moins de 16,7 ms. La salle démarre au niveau 2, monte ou descend toute seule, et retient son niveau une semaine.
Aucun vrai téléphone n'a été mesuré : `?ips=1` dans l'adresse affiche les images par seconde.

## Choix faits

- Exercice qui couvre plusieurs chapitres, ou aucun : baie « Mélange » du thème. Aucun identifiant n'a changé.
- Quatre chapitres de conseils n'ont aucun exercice : pas de baie, pour ne jamais montrer une baie vide. Leur cours reste dans « Cours ».
- Un sujet blanc occupe deux baies (25 à 28 questions).
- Les intrus : `reseau/secrets.js` dit où ils sont, les textes sont dans `app.js` (`SECRETS`). Ceux qu'on a trouvés sont notés sur l'appareil seulement (`btsE4reseau.v1`), pas dans la progression ni sur le compte.
- L'installateur d'essai porte le numéro `3.1.0-beta.1` : ainsi la vraie 3.1.0 le remplacera toute seule.
  Commande : `npx electron-builder --win --x64 --publish never -c.extraMetadata.version=3.1.0-beta.1`
- Aperçus : `scripts/reseau/apercu.js`. Progression inventée et nombre de jours masqué, pour que l'image ne mente pas.

Sources des intrus : RFC 2324 (418), ASHRAE TC 9.9 (18 à 27 °C à l'entrée des serveurs), « The Pragmatic Programmer » (1999, le canard).

## Les fichiers

- `reseau/secrets.js` : les quatre intrus, modelés en code.

- `reseau/plan.js` : le plan de la salle, des nombres seulement.
- `data/reseau.js` : la baie de chaque exercice, la liste des zones, l'état d'un voyant. Chargé au départ (petit).
- `reseau/lumiere.js` : la lumière et les matières (GLSL).
- `reseau/salle.js` : la construction de la salle. Le détail n'existe que pour la zone où l'on est.
- `reseau/rendu.js` : l'image finale (brume en petit, débordement lumineux, courbe de tons), deux jeux de tampons : mouvement et repos.
- `reseau/reseau.js` : caméra, gestes, étiquettes, clavier, plongée et retour, qualité automatique.
- `app.js`, bloc « LE RÉSEAU » : adresses `#reseau`, `#reseau/<zone>`, `#reseau/<zone>/<baie>`, données, version en liste, secours.
- `vendor/three/` : Three.js 0.188.0 (MIT), allégé par `npm run build:trois`.
