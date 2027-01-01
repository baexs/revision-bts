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
| La fibre corail | « Le fil » : du cœur aux exercices du jour |
| Une baie fermée avec ventilateurs | Rien : elle remplit la salle, elle n'a jamais de voyant |

Voyant éteint : jamais fait. Corail : à revoir. Turquoise : réussi.
La couleur chaude veut toujours dire « à faire ».

Il faut **835 voyants** : 677 exercices et les 158 questions des 6 sujets blancs. La première maquette oubliait les sujets blancs (143 baies, 677 voyants) : ils auront leur zone, une baie par sujet.

`reseau/rattachement.js` dit dans quelle baie va chaque exercice. « Protocoles » est fait à la main : 44 exercices dans 9 chapitres, 2 en « Mélange ».
Les autres thèmes restent à lire. En attendant, leurs baies ne portent pas de nom de chapitre.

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

## Méthode

1. Quatre images (vue d'ensemble et allée, PC et téléphone), comparées à la planche. **Accord donné le 2 janvier 2027.**
2. Une seule zone, « Protocoles », du début à la fin, jusqu'à un vrai exercice et retour. **Étape en cours.**
3. Après le deuxième accord : tout le reste.

## Demandé avec le premier accord, à faire dans l'étape 2

- Le cœur affiche les vrais jours restants, avec le même calcul que l'accueil (129 le 2 janvier 2027).
- Toutes les épreuves se voient et ont un nom, même au premier plan. La salle tourne à la souris ou au doigt.
- Noms des zones plus clairs et plus grands. Titres des chapitres lisibles sans effort, même sur téléphone.
- Téléphone : cœur plus petit, cadrage vers les baies, reflet du nombre adouci.
- « À revoir » et « fil du jour » se distinguent sans la couleur. Piste : barre entière = réussi, barre courte = à revoir, éteint = jamais fait ; la fibre devient blanc chaud.
- Vraie progression. Salle éteinte au début, belle, avec la fibre qui mène au premier voyant.
- 60 images/s sur PC, 30 au moins sur un téléphone moyen, qualité qui baisse toute seule. Piste : image allégée pendant les mouvements, pleine qualité à l'arrêt, brume calculée en petit.
- Si la 3D lâche : retour à la liste, au même endroit, sans perdre l'exercice en cours.

Mesures de la maquette (33 à 51 images/s) : puce Intel UHD Graphics d'un i7-13620H, pas la RTX 4060 du même PC.

## Les fichiers

- `reseau/plan.js` : le plan de la salle, des nombres seulement.
- `reseau/rattachement.js` : la baie de chaque exercice.
- `reseau/lumiere.js` : la lumière et les matières (GLSL).
- `reseau/salle.js` : la construction de la salle et l'image finale.
- `vendor/three/` : Three.js 0.188.0 (MIT), allégé par `npm run build:trois`.
