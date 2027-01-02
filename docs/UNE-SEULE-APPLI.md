# 3.2 : une seule appli

Commande passée le 2 janvier 2027, travail en autonomie. Ce fichier sert à reprendre si le travail est coupé :
la case cochée la plus basse dit où on en est.

## La demande, mot pour mot

> 1. La salle mène à tout. Devant une baie : Lire le cours, S'exercer, Cartes, Quiz, Labo (seulement ce qui existe). Le cours est mis en avant s'il n'a jamais été lu. Toucher un voyant ouvre l'exercice. Le bandeau de la baie s'allume quand le cours est lu. Sur l'accueil, ajoute « Voir le cours » à côté du gros bouton ; pour un débutant, « Commencer » ouvre un cours, pas une question. Liens cours vers exercices et retour devant la même baie.
> 2. Toutes les pages reprennent le monde de la salle : verts profonds, turquoise = réussi, corail = à revoir, bandeau de la zone en haut. Le sombre devient le thème par défaut, sauf pour ceux qui ont déjà choisi. Le clair reste, avec des blancs teintés.
> 3. Lire reste le plus important : pas de noir pur, pas de texte fluo, rien qui bouge derrière du texte. Vérifie contrastes, formules, tableaux, schémas et code dans les deux thèmes.
>
> Commence par une baie complète, juge-la, recommence si elle n'est pas belle, puis applique partout.
>
> Ensuite, dans cet ordre : 1. Relis toute l'appli comme un élève qui la découvre, téléphone puis PC, et corrige ce qui est confus ou lent. 2. Reporte le nouveau style sur l'examen blanc, sur sa branche. 3. Relis les cours et corrigés, recalcule les résultats, corrige et liste les erreurs. 4. Schémas animés à manipuler : encapsulation, TCP, DHCP, ARP, NAT, VLAN, sur une branche à part.
>
> Sauvegarde avant, un commit qui marche après chaque étape, tests au vert, documents à jour. À mon retour : un bilan court, les captures, et mes tests de 5 minutes.

**Interdit pendant ce travail** : publier (`main` ou tag `v`), installer un outil, toucher à Supabase ou à la connexion, ouvrir le serveur Wi-Fi. `semver` reste comme il est. L'examen blanc passe en 3.3.

## Où on en est

- [x] Sauvegardes : tags `sauvegarde-3.1.0-avant-3.2` et `sauvegarde-examen-blanc-3.2`. Branche `une-seule-appli`.
- [x] `js-yaml` 4.4.1. Versions à 3.2.0.
- [x] Une baie complète, jugée en captures
- [x] Toutes les baies, l'accueil, la liste
- [x] Les couleurs de la salle sur toutes les pages
- [x] Contrastes, formules, tableaux, schémas, code ; vitesse ; hors ligne
- [x] Relecture « élève qui découvre », téléphone puis PC
- [x] Style reporté sur `examen-blanc`, version 3.3.0
- [x] Cours et corrigés relus, résultats recalculés : `docs/RELECTURE-3.2.md`
- [x] Schémas à manipuler, branche `schemas-animes`, version 3.4.0 (détails dans `docs/SCHEMAS.md` sur cette branche)
- [x] Bilan, captures, tests de 5 minutes

## Pour publier, dans l'ordre

1. `une-seule-appli` (3.2.0), 2. `examen-blanc` (3.3.0), 3. `schemas-animes` (3.4.0). Une version à la fois, sur accord .
2. Avant chacune : tests de connexion, de fusion, de RLS et de sécurité, puis fusionner la version publiée dans la branche suivante.
3. `essai-complet` réunit les trois pour les essayer d'un coup. Elle ne se publie pas.

## Décisions prises en route

- **« Cours lu »** : nouvelle clé à plat `S.lu` (`{"proto:0": date}`) dans la progression. Elle suit le compte sans toucher à la synchronisation, testée par fusion. Un cours se marque lu à la main ou quand on arrive au bout.
- **Une baie = un chapitre de cours.** Les cartes, questions de quiz et labos sont rattachés à la main dans `data/reseau.js` (CARTES, LABOS). Le bouton Quiz n'apparaît qu'à partir de trois questions.
- **Le thème sombre par défaut** ne change rien pour ceux qui ont déjà choisi. « Selon l'appareil » reste possible dans les réglages.
- **Les douze couleurs de thème** ont bougé : le turquoise et le corail sont réservés à « réussi » et « à revoir ».
- **`connexion-appli.html` n'a pas été repeinte** : c'est une page de connexion, on n'y touche pas.
- **Un seul mot, « cartes »**, au lieu de « flashcards » et « cartes » mélangés.
- **En maths et en anglais**, les questions « 1. … 2. … » ont une réponse par partie. Ailleurs, une liste numérotée est souvent un énoncé : elle reste d'un bloc.

## Trouvé et corrigé à la relecture « élève »

- Dans une baie, noter une carte ne passait pas à la suivante (bug de cette version, jamais publié). Un test le garde.
- Les raccourcis du clavier ne marchaient pas dans les cartes et le quiz d'une baie.
- Après un exercice réussi, « Continuer » quittait le chapitre : il y reste, puis propose le cours suivant.
- 117 mots en italique s'affichaient avec leurs astérisques.
- Au téléphone, le texte des schémas était illisible (5 px) : ils gardent leur taille et se font glisser. Les adresses IP ne se coupent plus dans les tableaux.
- Sur PC, des mots se cassaient sous le fil de l'accueil.
- L'écran de bienvenue explique la salle : bandeau, voyants, turquoise, corail.
- Un chapitre avec un seul labo l'ouvre directement, sans fenêtre à une ligne.
