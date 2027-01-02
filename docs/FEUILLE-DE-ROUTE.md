# Feuille de route

Mise à jour : 2 janvier 2027 (version 3.2.0 en préparation). Ce fichier est tenu à jour à chaque version.

La question posée pour chaque idée : **est-ce que ça fait gagner des points ou du temps à l'élève ?**
Si la réponse est non, l'idée n'est pas faite.

## Fait

| Version | Ce que ça change |
|---|---|
| 2.1.1 | Le compte à rebours vise le BTS (il était bloqué sur un examen blanc passé). Date fausse corrigée : les écrits communs commencent en mai, pas en juin. |
| 2.2.0 | Réponses immédiates dans la recherche et page « Outils rapides » : masques, conversions, ports, commandes, formules, glossaire. Redirection de port dans le simulateur réseau, avec un nouveau lab. |
| 2.3.0 | Séances de 5 et 15 minutes, lancées en un appui depuis l'accueil. |
| 2.4.0 | « Je ne comprends pas » : aide par étapes dans chaque exercice, avant la correction. |
| 2.5.0 | Objets connectés : 16 nouveaux exercices (34 au total), une durée LoRaWAN corrigée. |
| 3.0.0 | Refonte complète : un seul style (« Le fil ») sur tous les écrans, cinq onglets, gestes, taille du texte, dates officielles de 2027. |
| 3.1.0 | « Le réseau » : tout le programme dans un centre de données en 3D, qui devient l'accueil ([LE-RESEAU.md](LE-RESEAU.md)). |

## En cours

**3.2.0, « Une seule appli »** : la salle mène à tout (cours, exercices, cartes, quiz, labo) et toutes les pages prennent ses couleurs.
Détails et avancement dans [UNE-SEULE-APPLI.md](UNE-SEULE-APPLI.md).

Ensuite : **3.3.0, examen blanc complet** (prêt sur la branche `examen-blanc`), puis **3.4.0, schémas à manipuler** (prêts sur la branche `schemas-animes`). Les deux attendent un essai.

## À faire ensuite, une version par ajout

| Rang | Ajout | Pourquoi |
|---|---|---|
| 1 | **Examen blanc complet** : plein écran, chrono, barème par élément attendu, bilan détaillé | Savoir exactement où partent les points, comme avec un correcteur. |
| 2 | **Schémas animés à manipuler** : encapsulation, TCP, DHCP, ARP, NAT et VLAN sont faits (3.4.0). Restent TLS et le routage | Voir une trame changer à chaque étape fait comprendre ce que le texte n'explique pas. |
| 3 | **Espace E5 et E6** : projet, preuves, questions du jury, répétition chronométrée | 2 exercices chacun aujourd'hui, c'est trop peu. |
| 4 | **Carte de progression du programme** | Faite par « Le réseau » en 3.1.0. |
| 5 | **Programme adaptatif jusqu'au jour J** | Chaque séance part de ce qui rapporte le plus de points. |
| 6 | **Labo d'analyse de trames et missions réseau** vérifiés automatiquement | Plus de missions, du même niveau que l'épreuve. |
| 7 | **Reprise exacte d'un appareil à l'autre** | Commencer sur PC, finir dans le bus. |
| 8 | **Fiches à imprimer**, **anglais et CGE**, **signaler une erreur** | Repris de l'ancienne liste. |

## Résultat de l'audit (1er janvier 2027)

**Élève débutant.** Les cours sont en mots simples, mais devant un énoncé il n'avait qu'un indice, puis la réponse. Corrigé en 2.4.0.

**Élève avec 5 minutes sur son téléphone.** Il pouvait seulement lancer un quiz. La recherche ne répondait pas aux questions
courtes : « enable secret » ou une formule ne donnaient rien, « /26 » renvoyait vers des cours. Corrigé en 2.2.0. Les
séances courtes sont arrivées en 2.3.0.

**Élève qui prépare l'E4 sur PC.** C'est le public le mieux servi : 562 exercices, 6 sujets blancs, 30 labs réseau, 12 captures,
37 exercices de code. Le point faible était le thème des objets connectés, renforcé en 2.5.0.

### Contenu par épreuve

| Épreuve | Contenu | État |
|---|---|---|
| E4, domaine professionnel | 11 thèmes, 484 exercices | Solide, sauf objets connectés |
| E4, physique | 78 exercices, 113 capacités comparées une par une (`docs/couverture-physique-E4.md`) | Solide |
| U3, maths | 8 chapitres, 48 exercices, générateurs, oral | Correct |
| U2, anglais | 7 chapitres, 20 exercices, 193 mots | Léger |
| CGE | 4 chapitres, 8 exercices | Léger |
| E5 et E6 | 2 exercices chacun, plus méthode et jury | Insuffisant |

## Ce qui reste à confirmer par une source officielle

- **Date de l'E4.** Elle ne figure pas dans le calendrier national : l'élève la note d'après sa convocation. En attendant,
  l'appli vise le premier écrit commun et le dit clairement.
- **Coefficients.** Non affichés dans l'appli tant qu'ils ne sont pas lus dans le référentiel officiel.
- **Référentiel professionnel complet de l'option A.** La comparaison ligne par ligne n'est faite que pour la physique.

## Dates officielles de la session 2027

Source : Bulletin officiel n° 38 du 8 octobre 2026, NOR ESRE2625597A
(<https://www.education.gouv.fr/bo/2026/Hebdo38/ESRE2625597A>).

| Épreuve | Date | Horaire | Durée |
|---|---|---|---|
| Culture générale et expression | mardi 11 mai 2027 | 9 h à 12 h | 3 h |
| Mathématiques, filière industrielle | vendredi 14 mai 2027 | 10 h 30 à 12 h 30 | 2 h |

Ces dates sont écrites à un seul endroit : `OFFICIAL` dans `data/planner.js`, vérifié par `tests/planner.test.js`.

## Règles qui ne bougent pas

- Gratuit, utilisable sans compte et hors ligne. Pas de publicité, pas de pistage, pas de classement entre élèves.
- `cours/` n'est jamais publié ni recopié (contrôle : `node scripts/anti-copie.js`).
- La progression d'un élève n'est jamais perdue.
- Connexion et synchronisation : modifiées seulement pour une vraie raison, dans une version à part, expliquée avant.
