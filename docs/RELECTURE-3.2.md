# Relecture des cours et corrigés (3.2)

Deux passes : un script recalcule toutes les égalités chiffrées (322, aucune fausse), puis une lecture complète, thème par thème.

## Avancement

- [x] les douze thèmes de l'E4
- [x] maths, anglais, oral, culture générale
- [x] sujets blancs, quiz, cartes, priorités

## Corrigé

| Où | Avant | Après |
|---|---|---|
| UML, QCM sur «extend» | « le point d'extension **et sa condition** sont notés dans le cas de base », alors que le corrigé disait le contraire | le cas de base annonce ses points d'extension ; la condition se note sur la relation |
| UML, fragment opt | « Écrire-le » | « L'écrire » |
| Protocoles, trame n°1 en hexadécimal | somme de contrôle IP `a6 ec` | `7f 19` (recalculée) |
| Protocoles, « Ordonner les échanges d'une page web » | la question dit `mon_site.fr`, le corrigé `www.exemple-ciel.fr` | `www.exemple-ciel.fr` partout |
| IoT, rôles Zigbee | « relaier » | « relayer » |
| Cybersécurité, « Vérifier une ISO » | empreinte « différente d'un seul caractère » : impossible en pratique, et l'aide dit l'inverse | « une valeur différente » |
| Cybersécurité, « Stocker des mots de passe » | bcrypt utiliserait « beaucoup de RAM » (c'est vrai de scrypt et d'Argon2, pas de bcrypt) | mention retirée |
| Web, « WebSocket ou requêtes répétées » | 30 requêtes/min « dépassent presque » la limite de 60 | « consomme déjà la moitié de la limite » |
| Programmation, `CompteurImpulsions` | la méthode `debit()` renvoie un volume en litres | renommée `volume()` |
| Bus, tableau comparatif | I2C : « 127 adresses » | 128 adresses sur 7 bits, 112 utilisables (16 sont réservées) |
| UML, « Exigences → plan de test » | le corrigé plaçait 1.3 dans 1 sans que l'énoncé le dise | l'énoncé le dit |
| Systèmes, EBIOS RM | atelier 3 : « gravité × vraisemblance » | gravité seulement ; la vraisemblance s'évalue à l'atelier 4 |
| Systèmes, sauvegardes | règle 3-2-1-1-0 attribuée à l'ANSSI | « la règle 3-2-1 renforcée » |
| Systèmes, vocabulaire | une norme serait « obligatoire » | en général volontaire, parfois certifiable |
| Maths, seuil de saturation du lien | vérification : 960 puis 1 037 | 959 puis 1 035 (958,6 et 1 035,3) ; la réponse, 28 mois, ne change pas |
| **Maths, matrices (4 énoncés)** | **la matrice s'affichait sur une seule ligne : exercice impossible à comprendre** | deux lignes ; un test surveille maintenant ce défaut |
| Oral de maths, repérer la décision | « perd 4 % par jour » pouvait se lire comme une suite géométrique | « 4 points de pourcentage par jour (100 %, 96 %, 92 %…) » |
| Anglais, réseau | phrase confuse sur « server is down » et « outage » | réécrite |
| Oral, panne Internet | les commandes s'affichaient avec des barres obliques | commandes propres |
| Sujet blanc 4, jeton | JWT dit « révocable » | mention retirée : il expire, on ne le révoque pas facilement |
| Sujet blanc 5, RGPD | localisation classée en données « sensibles » | « données de localisation » (« sensible » a un sens précis dans le RGPD) |
| Sujet blanc 6, base | pH de 0 à 14 stocké en `DECIMAL(3,2)`, limité à 9,99 | `DECIMAL(4,2)` |

## Reste à savoir

- Relu par une seule personne (Claude). Un enseignant n'a pas relu.
- Beaucoup de chapitres ont moins de trois questions : leur baie ne propose donc pas « Quiz ». Ce n'est pas une panne.
