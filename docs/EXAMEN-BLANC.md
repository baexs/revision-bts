# Examen blanc en plein écran (3.2)

Branche `examen-blanc`. Elle contient la 3.1.0 publiée (la salle est l'accueil) depuis le 2 janvier 2027. **Non publié.**

Une épreuve en cours, ou une copie à corriger, prend la place du prochain exercice sur l'accueil : « Continuer » y ramène, sans rien perdre.

## Les trois écrans (`app.js`, bloc « MODE EXAMEN »)

- **Épreuve** (`vEpreuve`) : une question à la fois, dossier technique à côté (sur téléphone : « Question » ou « Dossier »). Le document utile s'ouvre tout seul. La rangée de nœuds montre les questions répondues (pleines), vides (creuses) et à revoir (barre dessous).
- **Correction** (`vCopie`) : la copie à côté du corrigé, puis les éléments attendus à cocher.
- **Bilan** (`vBilan`) : note, points perdus, parties, thèmes, questions trop longues, note du passage d'avant.

## Barème

`data/baremes.js` : 158 questions, 480 éléments, écrits à partir des corrigés de l'appli. Le total de chaque question est vérifié par `tests/baremes.test.js`. C'est le barème de l'appli, **pas un barème officiel** : l'écran le dit.

## Données

- Un passage enregistré garde la même forme (`{id, d, note, per}`) : aucune migration.
- L'épreuve en cours (`S.examCur`) gagne des champs facultatifs : `cur` (question affichée), `mk` (à revoir), `tq` (secondes par question), `el` (éléments cochés), `av` (annonce du temps restant).
- Une épreuve commencée ou déjà notée en 3.1 s'ouvre et se termine en 3.2 : essayé.

## Reste à faire

- Essayer une épreuve entière sur un vrai téléphone, clavier ouvert.
- Faire relire le barème, sujet par sujet.
