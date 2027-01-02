# Bilan de la nuit du 2 janvier 2027

*Bilan écrit le 2 janvier au matin. Depuis, la 3.1.0 a été publiée avec son accord, le même jour.*

**Rien n'est publié.** Pas de fusion dans `main`, pas de tag `v`. La classe utilise toujours la 3.0.0.
Tout est sur GitHub : la 3.1 dans la branche `reseau-3d`, l'examen blanc (3.2) dans `examen-blanc`. Supabase et la connexion n'ont pas été touchés. Rien n'a été installé.

## Fini

1. **Le parcours complet** : vue d'ensemble, allée, baie, serveur, vrai exercice, puis retour. Le voyant s'allume sous les yeux de l'élève.
2. **Lisibilité** : 18 zones et 5 épreuves nommées, salle qui tourne, téléphone recadré. Trois formes : barre entière (réussi), barre courte (à revoir), prise ronde (fil du jour).
3. **Vraie progression**, et une salle éteinte qui invite à « Allumer le premier ».
4. **Fluidité** : la qualité baisse toute seule. Si la 3D lâche, la liste s'ouvre au même endroit et la réponse en cours est gardée.
5. **835 voyants** : les 677 exercices rattachés à la main à leur chapitre, et la zone « Sujets blancs » (158 questions). Aucun exercice perdu depuis la 2.5.0, un test le vérifie.
6. **Quatre intrus**, chacun avec une notion : théière (codes HTTP), canard (déboguer), câble débranché (dépanner par la couche 1), chat (chaleur et PUE). La liste les donne aussi.
7. **Thème clair** : la salle à l'aube, abandonnée depuis (la salle reste de nuit).
8. **Accueil et Progression** : un aperçu de la salle avec le vrai compte. « Continuer » reste en premier.
9. **Hors ligne** : essayé avec le serveur arrêté. La salle, l'aperçu et l'exercice s'ouvrent.
10. **Installateur Windows local** : `dist-desktop\Revision-E4-Setup-3.1.0-beta.1.exe`. Je l'ai ouvert sans l'installer, avec un profil à part : la salle marche.

### En plus : l'examen blanc (3.2), branche `examen-blanc`

- **Épreuve** : une question à la fois, le dossier technique à côté, le document utile ouvert tout seul. Temps conseillé, questions à revoir, chrono.
- **Correction** : ta copie à côté du corrigé, et 480 éléments à cocher pour les 158 questions. Les points s'additionnent.
- **Bilan** : points perdus, parties, thèmes, questions trop longues, note de la fois d'avant.
- Une épreuve commencée ou notée avec la 3.1 se termine dans la 3.2. Le format des passages enregistrés ne change pas.
- 348 tests sur 348 sur cette branche, et une épreuve commencée serveur arrêté.

## Vérifié (3.1)

- 344 tests sur 344, dont connexion, fusion, RLS et sécurité. Anti-copie : 0 recopie.
- Le parcours entier rejoué sur un écran PC et au format téléphone, à la souris, au doigt et au clavier.
- Vitesse en mouvement, en 1920 x 1080, sur la puce **Intel UHD** du PC : environ 12 à 14 ms par image au réglage de départ. 60 images/s demandent moins de 16,7 ms.

## Pas vérifié

- **Aucun vrai téléphone.** C'est le test le plus important (voir plus bas).
- Aucun vrai lecteur d'écran (NVDA, TalkBack, VoiceOver).
- Pas de simulation de daltonisme : les états se distinguent par leur forme, je n'ai pas contrôlé les couleurs.
- L'installateur lui-même n'a pas été lancé, pour ne pas toucher à ton appli installée.
- **Examen blanc** : essayé au format téléphone, mais pas sur un vrai téléphone avec le clavier ouvert. Pas essayé dans l'appli Windows.
- **Le barème de l'examen blanc** : j'ai réparti les points moi-même d'après les corrigés. Un test vérifie les totaux, mais personne n'a relu la répartition. L'écran précise que ce n'est pas un barème officiel.

## Mes choix

- Un exercice qui mêle plusieurs chapitres va dans la baie « Mélange » du thème.
- Quatre chapitres de conseils n'ont aucun exercice : pas de baie vide dans la salle. Leur cours reste dans « Cours ».
- Animations réduites : la liste s'ouvre d'abord, la salle reste accessible par un bouton.
- Les intrus trouvés sont notés sur l'appareil seulement, pas sur le compte.
- L'installateur s'appelle `3.1.0-beta.1` pour que la vraie 3.1.0 puisse le remplacer toute seule.

## Problèmes trouvés et corrigés

- L'accueil pouvait afficher un nom de code (« m-suites ») au lieu du thème d'une erreur. **Ce défaut existe dans la 3.0.0 publiée** ; il partira avec la 3.1.
- Sur téléphone, toucher un intrus ouvrait sa fiche puis la refermait aussitôt.
- L'accueil et la salle ne comptaient pas le même nombre de voyants.
- Quitter la salle pouvait ramener dans une allée.

## Tes tests, 5 minutes

Sur le téléphone (même Wi-Fi que le PC), avec la commande :

```powershell
node "C:\Users\genua\Desktop\revision\scripts\serveur-local.js" 8767 --reseau --essai
```

Ouvre l'adresse « Sur le téléphone » qui s'affiche. Ctrl+C dans la fenêtre pour tout arrêter.
Le premier jour, Windows peut demander l'accès au réseau : accepte pour les réseaux privés seulement.
La progression y est vide : cette adresse est séparée de la vraie appli.

1. **Accueil** : touche l'image « Le réseau ». La salle doit s'ouvrir en quelques secondes.
2. **Vitesse** : ajoute `?ips=1` juste avant `#` dans l'adresse. Fais tourner la salle au doigt et note le nombre d'images/s. Il faut au moins 30.
3. **Plongée** : « Allumer le premier », ouvre l'exercice, réponds, puis « Voir son voyant ». Il doit s'allumer.
4. **Lecture** : dans une allée, lis-tu les titres des baies sans effort ?
5. **Un intrus** : zone Protocoles, baie « ARP, MAC et commutateur ». Touche le câble qui pend.
6. **Thème clair** : Moi, puis les réglages. La salle reste de nuit, et la page passe au blanc en dessous.

## La suite

Si tes tests sont bons, il reste ton accord pour publier la 3.1.0. Je relancerai d'abord tous les tests.
L'examen blanc reste à part : il pourra sortir ensuite en 3.2, après tes essais.
