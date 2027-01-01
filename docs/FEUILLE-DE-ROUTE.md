# Feuille de route

Mise à jour : 1er janvier 2027 (version 2.2.0). Ce fichier est tenu à jour à chaque version.

La question posée pour chaque idée : **est-ce que ça fait gagner des points ou du temps à l'élève ?**
Si la réponse est non, l'idée n'est pas faite.

## Fait

| Version | Ce que ça change |
|---|---|
| 2.1.1 | Le compte à rebours vise le BTS (il était bloqué sur un examen blanc passé). Date fausse corrigée : les écrits communs commencent en mai, pas en juin. |
| 2.2.0 | Réponses immédiates dans la recherche et page « Outils rapides » : masques, conversions, ports, commandes, formules, glossaire. Redirection de port dans le simulateur réseau, avec un nouveau lab. |

## En cours

Rien : la prochaine version commence après la vérification de la 2.2.0 en ligne.

## À faire, du plus utile au moins utile

| Rang | Idée | Pourquoi | Ce qu'il faut |
|---|---|---|---|
| 1 | **Séances de 5 et 15 minutes** | La plus courte dure 30 minutes : rien pour un trajet en bus. Petites révisions fréquentes = meilleure mémoire. | Étendre le programme du jour (`data/planner.js`), sans changer le format des données. |
| 2 | **« Je ne comprends pas l'énoncé »** | Aujourd'hui : un seul indice, puis la correction. Un élève bloqué regarde la réponse et n'apprend pas. | Par étapes : ce qu'on te demande, ce qu'on te donne, par où commencer, indice, correction. Les exercices E4 ont déjà une version en mots simples à exploiter. |
| 3 | **Objets connectés : plus d'exercices** | 18 exercices seulement, contre 44 à 78 dans les grands thèmes, alors que les sujets E4 2025 et 2026 parlent de LoRaWAN, de NFC et de capteurs. | LoRaWAN (charge utile, portée, autonomie), MQTT, NFC, lecture de documentation. |
| 4 | **Oraux E5 et E6** | 2 exercices chacun. L'E6 pèse lourd dans la note finale. | Plan de présentation, questions de jury, chronomètre, suivi de projet (tâches, preuves, captures). |
| 5 | **Sujets complets avec barème détaillé** | 6 sujets blancs existent ; le barème se fait à la louche par question. | Points par élément attendu, comme un correcteur. |
| 6 | **Fiches à imprimer** | Réviser sans écran, la veille de l'épreuve. | Mise en page d'impression d'un thème sur 1 ou 2 pages. |
| 7 | **Signaler une erreur** | Une erreur dans une correction fait perdre des points à toute la classe. | Bouton qui prépare un message à copier (numéro de l'exercice, version), sans envoi automatique ni donnée personnelle. |
| 8 | **Anglais et CGE** | 2 à 4 exercices par chapitre. | Compréhension de documents techniques, entraînement au corpus. |
| 9 | **Pages longues sur téléphone** | « Priorités » dépasse 5 500 pixels de haut, « S'entraîner » mélange 9 cartes, « Plus » répète le menu. | Regrouper, replier, retirer les doublons. |
| 10 | **Schémas animés** | Comprendre une poignée de main TCP ou un VLAN en la voyant. | Seulement là où l'image aide plus que le texte. |

## Résultat de l'audit (1er janvier 2027)

**Élève débutant.** Les cours sont en mots simples, mais devant un énoncé il n'a qu'un indice, puis la réponse (rang 2).

**Élève avec 5 minutes sur son téléphone.** Il pouvait seulement lancer un quiz. La recherche ne répondait pas aux questions
courtes : « enable secret » ou une formule ne donnaient rien, « /26 » renvoyait vers des cours. Corrigé en 2.2.0. Restent
les séances courtes (rang 1).

**Élève qui prépare l'E4 sur PC.** C'est le public le mieux servi : 562 exercices, 6 sujets blancs, 30 labs réseau, 12 captures,
37 exercices de code. Le point faible est le thème des objets connectés (rang 3).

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

- **Date de l'E4.** L'appli prend le mardi 11 mai 2027 comme repère (calendrier des écrits communs relayé par plusieurs
  organismes). Le texte officiel n'a pas pu être lu automatiquement. À ouvrir à la main :
  <https://www.education.gouv.fr/bo/2026/Hebdo38/ESRE2625597A>. La date qui compte est celle de la convocation.
- **Coefficients.** Non affichés dans l'appli tant qu'ils ne sont pas lus dans le référentiel officiel.
- **Référentiel professionnel complet de l'option A.** La comparaison ligne par ligne n'est faite que pour la physique.

## Règles qui ne bougent pas

- Gratuit, utilisable sans compte et hors ligne. Pas de publicité, pas de pistage, pas de classement entre élèves.
- `cours/` n'est jamais publié ni recopié (contrôle : `node scripts/anti-copie.js`).
- La progression d'un élève n'est jamais perdue.
- Connexion et synchronisation : modifiées seulement pour une vraie raison, dans une version à part, expliquée avant.
