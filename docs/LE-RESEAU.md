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

Aujourd'hui : 143 baies et 677 voyants, pour 143 chapitres et 677 exercices.

Les exercices ne sont pas encore rattachés à un chapitre dans les données. Dans la maquette, ils sont répartis
à parts égales. Il faudra un vrai rattachement, vérifié, avant la publication.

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

1. Quatre images (vue d'ensemble et allée, PC et téléphone), comparées à la planche. **Étape en cours.**
2. Après accord : une seule zone, du début à la fin, jusqu'à un vrai exercice et retour.
3. Après le deuxième accord : tout le reste.

## Les fichiers

- `reseau/plan.js` : le plan de la salle, des nombres seulement.
- `reseau/lumiere.js` : la lumière et les matières (GLSL).
- `reseau/salle.js` : la construction de la salle et l'image finale.
- `vendor/three/` : Three.js 0.188.0 (MIT), allégé par `npm run build:trois`.
