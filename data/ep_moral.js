/* ===================== U3 : ORAL DE MATHÉMATIQUES =====================
   Méthode, fiches outils, questions du professeur, grille, checklist et formats
   de simulation. Textes rédigés pour l'appli ; exemples et valeurs inventés. */
REV.ep('m-oral',{ep:'u3',group:'oral',name:'Oral de maths : la méthode en 7 étapes',abbr:'ORAL',color:'#3d8be0',icon:'target',cov:'hors',
desc:'Une heure pour préparer un sujet qui mélange deux thèmes, puis un exposé et un entretien : la marche à suivre, étape par étape.',
fiche:[
{h:'Comment se passe l’oral',
simple:R`Tu tires un **sujet** : une situation technique (réseau, capteur, signal…) qui fait appel à **deux thèmes de maths** et qui se termine par une **décision** à prendre (choisir une étape, accepter ou refuser, choisir une configuration).
1. **Préparation** (1 h) : tu cherches au brouillon, sans document.
2. **Exposé** : tu expliques ton raisonnement et ta décision.
3. **Entretien** : le prof te fait préciser, vérifier ou reprendre un point.
Ce qui compte : **traduire** la situation en maths, **choisir** un outil et dire pourquoi, **calculer proprement**, **contrôler**, puis **conclure dans le contexte**. Les connaissances en réseau ou en électronique ne remplacent jamais le calcul : les règles techniques utiles sont toujours données dans le sujet.`,
exam:R`- L’exposé et l’entretien ont chacun une durée **maximale**, fixée par le centre : vérifie ta convocation. Un exposé complet en 10 minutes, c’est très bien.
- La calculatrice suit les consignes du centre (mode examen activé **uniquement** quand on te le demande).
- Une **autre démarche correcte et justifiée** est acceptée : il n’y a pas « une seule bonne méthode ».`,
memo:R`| Compétence évaluée | Ce que tu dois montrer |
|---|---|
| **Modéliser** | Les données deviennent des objets mathématiques (suite, fonction, matrice, série, événement) avec des lettres définies |
| **Choisir un outil** | Tu choisis une méthode et tu dis **pourquoi** elle convient |
| **Justifier** | Tu cites la propriété utilisée **et** tu vérifies qu’elle s’applique |
| **Calculer** | Calcul lisible, bons réglages de calculatrice, arrondis au bon moment |
| **Interpréter** | Tous les critères sont comparés et la décision est dite avec ses unités |`,
pieges:R`!! Donner un nombre sans **décision** : le sujet demande toujours de trancher.
!! Raconter de l’électronique au lieu de calculer : la technique est dans l’énoncé, ton travail est mathématique.
!! S’arrêter au premier critère favorable : **chaque** condition doit être vérifiée.`},
{h:'Les 7 étapes : brouillon et phrase à dire',
simple:R`Garde ces 7 étapes sous les yeux pendant l’heure de préparation. À chaque étape, écris **une trace courte** au brouillon. Tu peux revenir en arrière : si un contrôle échoue, retourne au modèle ou au calcul, c’est normal.`,
memo:R`| Étape | Au brouillon | Une phrase à dire à l’oral |
|---|---|---|
| **1. Lire la décision** | Recopier la question finale ; souligner le verbe (choisir, valider, déterminer) et lister **chaque critère** chiffré | « On me demande de choisir… à condition que… et que… » |
| **2. Nommer les données** | Une lettre par grandeur, avec sa **nature** (entier, réel) et son **unité** | « J’appelle n le nombre d’étapes, c’est un entier entre 0 et 8 ; t est un temps réel en ms. » |
| **3. Traduire** | Le modèle écrit avec ces lettres : formule de suite, fonction, matrice ou événement | « Comme on ajoute toujours la même quantité, j’ai une suite arithmétique. » |
| **4. Choisir l’outil** | L’outil retenu et une raison en 3 mots (« petit nombre de cas », « raison positive ») | « Je résous l’inéquation, et je contrôlerai avec une table de valeurs. » |
| **5. Calculer** | Une égalité par ligne ; la valeur exacte avant l’arrondi | « Je trouve n supérieur ou égal à 4,2, donc le premier entier possible est 5. » |
| **6. Contrôler** | Rang précédent, appartenance au domaine, unité, probabilité entre 0 et 1, produit MX = Y | « Je vérifie : au rang 4 le seuil n’est pas atteint, au rang 5 il l’est. » |
| **7. Décider** | Tableau des critères : ✔ ou ✘ pour chacun, puis la décision | « Les deux critères sont respectés, je valide donc l’étape 5. » |
++ Bloqué ? Dis **à quelle étape** tu es bloqué : « J’ai le modèle, mais je n’arrive pas à résoudre cette inéquation. » C’est une information précieuse pour le prof.`},
{h:'Traduire les mots des critères',
simple:R`La moitié des erreurs vient d’une **mauvaise traduction** d’un mot. Traduis chaque critère en symbole **avant** de calculer.`,
memo:R`| Dans le sujet | En maths | Attention |
|---|---|---|
| « au moins 50 » | \(x \geq 50\) | 50 est **accepté** |
| « au plus 50 » | \(x \leq 50\) | 50 est **accepté** |
| « strictement inférieur à 50 » | \(x < 50\) | 50 est **refusé** |
| « plus de 50 », « dépasse 50 » | \(x > 50\) | 50 est refusé |
| « entre 2 et 5 » | \(2 \leq x \leq 5\) | bornes comprises, sauf mention contraire |
| « toutes les conditions » | chaque critère doit être vrai | **un seul** échec suffit pour refuser |
| « au moins un essai réussit » | contraire de « aucun ne réussit » | \(P = 1 - P(\text{aucun})\) |
!! Un **entier** et un **réel** ne se traitent pas pareil : si le calcul donne \(n \geq 3{,}2\) et que n est entier, la réponse est **4**, pas 3.`},
{h:'Organiser deux thèmes en une heure',
simple:R`Le sujet contient **deux groupes de données**, souvent indépendants. Commence par le plus facile pour toi, termine-le, puis attaque l’autre. Les deux résultats se rejoignent à la fin, dans la décision.`,
memo:R`| Minutes | Travail | Trace |
|---|---|---|
| 0 → 5 | Repérer la question finale et chaque critère chiffré | Liste des critères à vérifier |
| 5 → 10 | Repérer les deux thèmes, nommer les données | Deux petits blocs de données |
| 10 → 35 | Résoudre la première partie, puis la seconde | Modèles, calculs, propriétés |
| 35 → 45 | Reprendre un blocage ou tenter une autre méthode | Démarche, même partielle |
| 45 → 55 | Contrôler : bornes, unités, entiers, domaine | Un contrôle visible par résultat |
| 55 → 60 | Préparer l’exposé | Plan en 4 points |
**Plan d’exposé en 4 points** : 1) ce qu’on cherche et les deux thèmes ; 2) première partie : modèle, outil, résultat, contrôle ; 3) seconde partie, même logique ; 4) les critères réunis et la décision.
++ Une partie inachevée n’est pas perdue : écris le **modèle** et la **piste** de calcul, et dis clairement ce que tu as prouvé et ce qu’il te reste à faire.`}
],
ex:[
[1,'Traduire des critères','Un routeur doit traiter un débit d’au moins 400 Mbit/s, avec une latence strictement inférieure à 12 ms et un taux de perte au plus égal à 0,5 %.',R`Traduire chaque critère par une inégalité, en nommant les grandeurs.`,R`Trois critères, trois inégalités : attention aux bornes comprises ou non.`,R`« au moins » → ≥ ; « strictement inférieur » → < ; « au plus » → ≤.`,R`On note D le débit (Mbit/s), L la latence (ms) et p le taux de perte (%).
- \(D \geq 400\) (400 est accepté) ;
- \(L < 12\) (12 ms est **refusé**) ;
- \(p \leq 0{,}5\) (0,5 % est accepté).
Les trois conditions doivent être vraies **en même temps** pour valider le routeur.`,2],
[1,'Repérer la décision','« Un capteur envoie une mesure toutes les 3 minutes ; sa batterie, pleine au départ, perd 4 points de pourcentage par jour (100 %, 96 %, 92 %…). Les mesures de la semaine sont données. Le technicien remplace le capteur si la batterie descend sous 30 % avant la fin du mois **ou** si l’écart type des mesures dépasse 1,5 °C. Que doit-il faire ? »',R`Quelle est la décision à prendre et quels sont les critères ? Quels sont les deux thèmes mathématiques ?`,R`Cherche la question finale, puis les conditions chiffrées.`,R`Le mot « ou » change tout : un seul critère suffit pour remplacer.`,R`- **Décision** : remplacer ou garder le capteur.
- **Critères** : batterie sous 30 % avant la fin du mois **ou** écart type au-delà de 1,5 °C. Avec « ou », **un seul** critère vrai suffit pour remplacer.
- **Thèmes** : une **suite arithmétique** (on enlève 4 points de pourcentage par jour) et des **statistiques** (écart type de population de la série).`,2],
[2,'Premier rang et contrôle','Un tampon contient 18 paquets à l’instant n = 0 et en reçoit 7 de plus à chaque cycle (n entier de 0 à 10). On cherche le premier cycle où il contient au moins 60 paquets.',R`Résoudre, puis contrôler le résultat comme à l’oral.`,R`Suite arithmétique, inéquation, puis test du rang précédent.`,R`\(u_n = 18 + 7n\) ; résous \(18 + 7n \geq 60\).`,R`- Modèle : \(u_0 = 18\), \(u_{n+1} = u_n + 7\), donc \(u_n = 18 + 7n\).
- \(18 + 7n \geq 60 \iff 7n \geq 42 \iff n \geq 6\).
- **Contrôle** : \(u_5 = 53 < 60\) et \(u_6 = 60 \geq 60\). La suite est croissante (on ajoute 7 > 0), donc aucun rang avant 6 ne convient.
- **Décision** : le premier cycle est **n = 6** (6 appartient bien à 0…10).
À l’oral : « Le rang 5 échoue avec 53 paquets, le rang 6 atteint exactement 60 ; comme la suite augmente, 6 est le premier. »`,3],
[2,'Seuil réel, réponse entière',R`Le calcul d’un nombre minimal de répéteurs donne \(k \geq 2{,}35\).`,R`Quelle réponse donner ? Et si la question portait sur une durée réelle ?`,R`Un nombre de répéteurs est un entier.`,R`On ne peut pas installer 2,35 répéteurs.`,R`- k est un **entier** : le plus petit entier \(\geq 2{,}35\) est **3** (2 ne suffit pas, car 2 < 2,35).
- Si k était une **durée réelle** en secondes, la réponse serait l’intervalle \([2{,}35 \,;\, \ldots]\) limité au domaine du sujet.`,2],
[3,'Présenter une partie inachevée','Ta partie « matrice » est construite (matrice et équations écrites) mais tu n’as pas fini de résoudre le système. L’autre partie est terminée.',R`Que dis-tu pendant l’exposé ?`,R`Dire ce qui est sûr, ce qui manque, et comment tu le finirais.`,R`Établi / à faire / comment vérifier.`,R`« J’ai **terminé** la partie statistique : la moyenne et l’écart type respectent les deux limites. Pour la partie codage, j’ai **construit** la matrice et écrit les deux équations, mais je n’ai **pas fini** la résolution. Je peux quand même **vérifier** n’importe quel couple candidat en l’injectant dans les deux équations. La décision finale dépend de ce résultat : si le couple est valide, je valide ; sinon je refuse. »
Le prof voit que tu sais modéliser, choisir l’outil et contrôler, même sans le calcul final.`,3]
],
});
REV.ep('m-outils',{ep:'u3',group:'oral',name:'Oral de maths : fiches outils',abbr:'OUTILS',color:'#3d8be0',icon:'gear',cov:'hors',
desc:'Suites, fonctions, complexes, matrices 2×2, statistiques, probabilités : l’essentiel pour l’oral, avec le contrôle à faire à chaque fois.',
fiche:[
{h:'Suites arithmétique et géométrique',
simple:R`- On **ajoute** toujours la même quantité r → **arithmétique** : \(u_{n+1} = u_n + r\), donc \(u_n = u_0 + nr\).
- On **multiplie** toujours par le même nombre q → **géométrique** : \(u_{n+1} = q\,u_n\), donc \(u_n = u_0\,q^n\).
Regarde bien **le premier rang** : la suite commence-t-elle à \(u_0\) ou à \(u_1\) ? Si elle commence à \(u_1\), alors \(u_n = u_1 + (n-1)r\).`,
memo:R`| Je cherche | Méthode | Contrôle obligatoire |
|---|---|---|
| Le premier rang où \(u_n \geq S\) | Inéquation, ou table de valeurs des rangs autorisés | Calculer le **rang précédent** : il doit échouer |
| Le sens de variation | Arithmétique : signe de r ; géométrique à termes positifs : q > 1 croît, 0 < q < 1 décroît | Dire la raison **à l’oral** (« on ajoute 7 > 0 ») |
Exemple inventé : \(u_0 = 120\), on garde 80 % à chaque saut (\(q = 0{,}8\)). Premier n tel que \(u_n \leq 50\) ? \(u_3 = 61{,}44\), \(u_4 \approx 49{,}15\) → **n = 4** (et \(u_3 > 50\) le confirme).`,
pieges:R`!! Compter \(u_0\) comme une première étape : au rang 0, **rien** n’a encore été fait.
!! Confondre « ajouter la moitié de la valeur de départ » (arithmétique) et « garder la moitié à chaque fois » (géométrique).`},
{h:'Fonctions affine et quadratique',
simple:R`- **Affine** \(f(t) = at + b\) : croissante si a > 0, décroissante si a < 0. Pour un **seuil**, résous l’inéquation puis **garde seulement** les valeurs du domaine.
- **Quadratique** \(g(t) = a(t - h)^2 + k\) avec a > 0 : un carré n’est jamais négatif, donc \(g(t) \geq k\), avec égalité en t = h. Le **minimum** vaut k, atteint en h **si h est dans le domaine**.`,
memo:R`| Méthode pour le minimum | Ce qu’on écrit |
|---|---|
| **Forme avec un carré** | \(t^2 - 8t + 21 = (t-4)^2 + 5 \geq 5\), égalité en t = 4 |
| **Dérivée** | \(g'(t) = 2t - 8\) : négative avant 4, positive après → minimum en 4 |
Exemple inventé de seuil : \(f(t) = 3t - 5\) sur [0 ; 10], on veut \(f(t) \geq 13\) → \(t \geq 6\) → solutions **[6 ; 10]** ; en temps entiers : 6, 7, 8, 9, 10.`,
pieges:R`!! Lire un minimum sur un graphique sans le **justifier** (carré ou signe de la dérivée).
!! Oublier de vérifier que la valeur trouvée est **dans le domaine**.
!! Si on demande un entier : comparer les entiers voisins.`},
{h:'Nombres complexes : module et puissances de j',
simple:R`Un complexe s’écrit \(z = a + jb\) avec \(j^2 = -1\) : a est la partie réelle, b la partie imaginaire. Son **module** est \(|z| = \sqrt{a^2 + b^2}\) (un réel ≥ 0). Si le sujet dit « amplitude de sortie = amplitude d’entrée × |z| », écris d’abord cette relation, puis calcule.`,
memo:R`| À savoir | Valeur |
|---|---|
| \(j^1, j^2, j^3, j^4\) | \(j,\; -1,\; -j,\; 1\) (puis ça recommence : \(j^5 = j\)) |
| Module de \(6 - 8j\) | \(\sqrt{36 + 64} = \sqrt{100} = 10\) |
| Multiplier par j | (a ; b) devient (−b ; a) : le module ne change pas, car \(|j| = 1\) |
Exemple inventé : entrée 2 V, gain complexe \(z = 0{,}6 + 0{,}8j\) → \(|z| = 1\) → sortie **2 V**.`,
pieges:R`!! Écrire \(|a + jb| = a + b\) : c’est faux, il faut la racine de la somme des **carrés**.
!! Oublier le carré de la partie imaginaire, ou traiter j comme 1.`},
{h:'Matrices 2×2 : produit, déterminant, inverse',
simple:R`Une matrice range des **règles de mélange** : chaque ligne fabrique une sortie à partir des entrées. Pour **retrouver les entrées**, on utilise l’inverse (si le déterminant n’est pas nul) ou on résout le système. On **contrôle toujours** en remultipliant : \(MX = Y\).`,
memo:R`| Opération | Formule pour \(M = \begin{pmatrix} a & b \\ c & d \end{pmatrix}\) |
|---|---|
| Produit | \(M\begin{pmatrix} x \\ y \end{pmatrix} = \begin{pmatrix} ax + by \\ cx + dy \end{pmatrix}\) |
| Déterminant | \(\det M = ad - bc\) |
| Inverse (si det ≠ 0) | \(M^{-1} = \dfrac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}\) |
Exemple inventé : \(M = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}\), sorties \(Y = \begin{pmatrix} 17 \\ 11 \end{pmatrix}\). det = 1 ≠ 0, \(M^{-1} = \begin{pmatrix} 1 & -1 \\ -1 & 2 \end{pmatrix}\), \(X = \begin{pmatrix} 6 \\ 5 \end{pmatrix}\). **Contrôle** : \(2\times6 + 5 = 17\) ✔ et 6 + 5 = 11 ✔.`,
pieges:R`!! Inverser chaque coefficient séparément (\(1/a\), \(1/b\)…) : c’est faux.
!! Multiplier dans le mauvais ordre : \(MX\) et non \(XM\).
!! Ne contrôler qu’**une** des deux sorties.`},
{h:'Statistiques : moyenne, médiane, écart type, fréquence',
simple:R`- **Moyenne** : somme des valeurs ÷ nombre de valeurs (même unité que les mesures).
- **Médiane** : valeurs rangées ; au milieu si l’effectif est impair, moyenne des deux du milieu s’il est pair.
- **Écart type de population** \(\sigma\) : dispersion autour de la moyenne, avec une division par **N**. Sur la calculatrice, prends **σx** (et **pas sx**, qui divise par N − 1).
- **Fréquence** d’une catégorie : nombre de valeurs dans la catégorie ÷ effectif total (entre 0 et 1).`,
memo:R`| Formule | |
|---|---|
| Moyenne | \(\bar{x} = \dfrac{x_1 + x_2 + \cdots + x_N}{N}\) |
| Variance de population | \(V = \dfrac{(x_1 - \bar{x})^2 + \cdots + (x_N - \bar{x})^2}{N}\) |
| Écart type | \(\sigma = \sqrt{V}\) |
Exemple inventé : délais 10 ; 12 ; 14 ; 12 ; 12 ms → moyenne 12 ms, médiane 12 ms, écarts −2 ; 0 ; 2 ; 0 ; 0 → \(V = 8/5 = 1{,}6\), \(\sigma \approx 1{,}265\) ms. Fréquence « au plus 12 ms » : 4/5 = 0,8.`,
pieges:R`!! Prendre **sx** au lieu de **σx** : la valeur est un peu plus grande et peut changer la décision.
!! Oublier que « au plus 12 » **inclut** 12.
!! Arrondir l’écart type avant de le comparer au seuil.`},
{h:'Probabilités : essais indépendants et « au moins un »',
simple:R`Des essais **indépendants** : on **multiplie** leurs probabilités. Pour « au moins un succès », passe par le **contraire** : « aucun succès ».
- Tous réussissent : \(p^n\).
- Aucun ne réussit : \((1 - p)^n\).
- Au moins un réussit : \(1 - (1 - p)^n\).`,
memo:R`| Événement (n essais, succès p) | Probabilité |
|---|---|
| Tous les essais réussissent | \(p^n\) |
| Aucun essai ne réussit | \((1-p)^n\) |
| Au moins un essai réussit | \(1 - (1-p)^n\) |
Exemple inventé : une trame passe avec p = 0,8 ; on l’envoie 3 fois. Au moins une arrivée : \(1 - 0{,}2^3 = 1 - 0{,}008 = 0{,}992\).`,
pieges:R`!! **Additionner** les probabilités des essais (0,8 + 0,8 = 1,6 > 1 : impossible).
!! Oublier de dire **où** l’indépendance sert : « comme les envois sont indépendants, je fais le produit ».
!! Une probabilité est toujours entre 0 et 1 : sinon, il y a une erreur.`}
],
ex:[
[1,'Arithmétique ou géométrique ?','a) Un disque se remplit de 25 Go par semaine. b) Le débit utile perd 15 % à chaque traversée de mur. c) Une pile de 9 V perd 0,3 V par mois.',R`Pour chaque cas, donner le type de suite et la relation de récurrence.`,R`Ajout constant ou multiplication constante ?`,R`Perdre 15 %, c’est garder 85 %.`,R`a) Arithmétique : \(u_{n+1} = u_n + 25\).
b) Géométrique : \(u_{n+1} = 0{,}85\,u_n\).
c) Arithmétique : \(u_{n+1} = u_n - 0{,}3\) (raison négative).`,2],
[2,'Minimum par un carré',R`Le temps de réponse d’un service, en ms, vaut \(g(t) = t^2 - 10t + 32\) pour une charge t dans [0 ; 8].`,R`Déterminer le minimum et la charge correspondante, en justifiant.`,R`Écris g sous la forme \((t - h)^{2} + k\).`,R`\(t^2 - 10t = (t-5)^2 - 25\).`,R`\(g(t) = (t-5)^2 - 25 + 32 = (t-5)^2 + 7\).
Un carré n’est jamais négatif, donc \(g(t) \geq 7\), avec égalité pour t = 5, qui appartient à [0 ; 8].
**Minimum : 7 ms, atteint pour une charge de 5.**
Contrôle par la dérivée : \(g'(t) = 2t - 10\), négative avant 5 et positive après.`,3],
[2,'Retrouver les entrées',R`Deux capteurs envoient x et y ; on transmet \(Y = MX\) avec \(M = \begin{pmatrix} 3 & 1 \\ 1 & 1 \end{pmatrix}\). On reçoit \(Y = \begin{pmatrix} 26 \\ 12 \end{pmatrix}\).`,R`Retrouver x et y, puis contrôler.`,R`Déterminant, inverse, produit, puis remultiplication.`,R`det = \(3 \times 1 - 1 \times 1\).`,R`det M = 3 − 1 = 2 ≠ 0, donc M est inversible.
\(M^{-1} = \dfrac{1}{2}\begin{pmatrix} 1 & -1 \\ -1 & 3 \end{pmatrix}\), d’où \(X = \dfrac{1}{2}\begin{pmatrix} 26 - 12 \\ -26 + 36 \end{pmatrix} = \begin{pmatrix} 7 \\ 5 \end{pmatrix}\).
**Contrôle** : \(3\times7 + 5 = 26\) ✔ ; 7 + 5 = 12 ✔. Donc x = 7 et y = 5.`,3],
[2,'σx ou sx ?','Série de 4 mesures : 20 ; 22 ; 22 ; 24 (en °C). Critère : écart type au plus 1,5 °C.',R`Calculer l’écart type de population et conclure. Que se passerait-il avec sx ?`,R`Moyenne, écarts, carrés, division par N.`,R`Les écarts valent −2 ; 0 ; 0 ; 2.`,R`Moyenne 22 °C. Variance de population \(\dfrac{4 + 0 + 0 + 4}{4} = 2\), \(\sigma = \sqrt{2} \approx 1{,}414\) °C ≤ 1,5 → **critère respecté**.
Avec sx (division par 3) : \(\sqrt{8/3} \approx 1{,}633\) > 1,5 → on refuserait **à tort**. D’où l’importance de σx.`,2],
[2,'Combien d’envois ?','Une trame arrive avec une probabilité 0,6 ; les envois sont indépendants. On veut une probabilité d’au moins une arrivée d’au moins 0,95.',R`Trouver le nombre minimal d’envois n.`,R`\(1 - 0{,}4^n \geq 0{,}95\).`,R`Calcule \(0{,}4^n\) pour n = 2, 3, 4.`,R`On veut \(0{,}4^n \leq 0{,}05\).
- n = 3 : \(0{,}4^3 = 0{,}064\) > 0,05 → 1 − 0,064 = 0,936 < 0,95 ✘
- n = 4 : \(0{,}4^4 = 0{,}0256\) ≤ 0,05 → 0,9744 ≥ 0,95 ✔
La probabilité augmente avec n, donc **n = 4** envois minimum (et le rang 3 échoue, ce qui le confirme).`,3],
[1,'Puissances de j',R`Calculer \(j^6\), \(j^{11}\) et le module de \(z = 5 - 12j\).`,R`Utiliser le cycle des puissances de j.`,R`Le cycle est de longueur 4.`,R`6 = 4 + 2 ; 11 = 8 + 3.`,R`\(j^6 = j^2 = -1\) ; \(j^{11} = j^3 = -j\) ; \(|5 - 12j| = \sqrt{25 + 144} = \sqrt{169} = 13\).`,2]
],
});
REV.ep('m-prof',{ep:'u3',group:'oral',name:'Oral de maths : les questions du prof',abbr:'ENTRETIEN',color:'#3d8be0',icon:'bulb',cov:'hors',
desc:'Ce que le prof peut te demander pendant l’entretien, et comment répondre, même quand tu t’es trompé ou que tu n’as pas fini.',
fiche:[
{h:'Les questions fréquentes',
simple:R`L’entretien n’est pas un piège : le prof cherche à voir **ce que tu as compris**. Écoute la question jusqu’au bout, reformule si besoin, puis reviens aux **données** ou à la **propriété** sans tout recalculer.`,
memo:R`| Question possible | Comment répondre |
|---|---|
| « Pourquoi une suite géométrique ? » | Montre le mot de l’énoncé : « on garde 80 % à chaque saut, donc on multiplie par 0,8 à chaque fois. » |
| « Comment savez-vous que c’est le **premier** rang ? » | « La suite est croissante et le rang précédent échoue : j’ai calculé \(u_4\) et \(u_5\). » |
| « Pourquoi ce minimum est-il le plus petit sur tout l’intervalle ? » | « Le carré n’est jamais négatif, donc g(t) ≥ k sur tout l’intervalle ; on a l’égalité en h, qui appartient au domaine. » |
| « Pourquoi avoir multiplié les probabilités ? » | « Parce que les essais sont indépendants, c’est écrit dans l’énoncé. » |
| « Quel écart type avez-vous pris ? » | « L’écart type de population, σx, avec une division par N. » |
| « Pourquoi la matrice est-elle inversible ? » | « Son déterminant vaut … , il n’est pas nul. » |
| « Pouvez-vous vérifier ce résultat autrement ? » | Remultiplier (MX = Y), tester le rang voisin, faire une table de valeurs, calculer par la dérivée au lieu du carré |
| « Que se passe-t-il si le seuil devient … ? » | Reprendre **seulement** l’étape concernée et dire si la décision change |`},
{h:'Présenter une recherche incomplète',
simple:R`Tu n’as pas tout fini ? C’est fréquent, et ce n’est pas grave si tu le présentes bien. Le prof évalue des **compétences** : un modèle juste et une méthode expliquée rapportent des points, même sans le résultat final.`,
memo:R`| Dis… | Exemple |
|---|---|
| Ce qui est **établi** | « La partie probabilité est terminée : il faut 3 envois. » |
| Ce qui **manque** | « Pour la fonction, j’ai la forme avec le carré mais je n’ai pas fini de conclure. » |
| Comment tu **finirais** | « Il me resterait à vérifier que h appartient au domaine, puis à comparer le minimum au seuil. » |
| Ce que la décision **devient** | « Si ce minimum est sous 9 ms, je valide ; sinon je refuse. » |`,
pieges:R`!! Cacher une partie inachevée ou inventer un résultat : le prof le verra à la première question.`},
{h:'Réagir à une erreur trouvée pendant l’entretien',
memo:R`| Étape | Exemple de phrase |
|---|---|
| Reconnaître | « Oui, ici j’ai divisé par N − 1 au lieu de N. » |
| Corriger l’étape | « Avec σx, l’écart type devient 0,92 V. » |
| Propager | « Le seuil est 1 V : la série est donc acceptée, la décision change. » |`,
simple:R`Le prof te montre une erreur, ou tu la repères toi-même ? Bonne nouvelle : **corriger** une erreur est une compétence évaluée.
1. Reconnais-la calmement : « Oui, j’ai pris sx au lieu de σx. »
2. Corrige **seulement** l’étape fausse.
3. Dis **ce que ça change** pour la décision : « Avec σx, l’écart type passe sous le seuil, donc la décision devient : j’accepte. »`,
pieges:R`!! Défendre un calcul faux par principe.
!! Tout recommencer depuis le début : corrige la ligne concernée et propage.`}
],
ex:[
[2,'Répondre à « Pourquoi ce rang ? »',R`Tu as annoncé que le premier rang est 7 pour \(u_n = 40 + 9n \geq 100\).`,R`Préparer la réponse à « Comment être sûr que 7 est le premier ? ».`,R`Variation de la suite + rang précédent.`,R`Calcule \(u_6\) et \(u_7\).`,R`« La suite est croissante, car on ajoute 9, qui est positif. \(u_6 = 94 < 100\) : le rang 6 ne suffit pas ; \(u_7 = 103 \geq 100\). Donc 7 est bien le **premier** rang qui convient. »`,2],
[3,'Une erreur repérée','Pendant l’entretien, le prof te fait remarquer que tu as calculé « au moins un succès sur 2 essais (p = 0,7) » par 0,7 + 0,7.',R`Que réponds-tu ?`,R`Reconnaître, corriger, propager à la décision.`,R`Passe par l’événement contraire.`,R`« Vous avez raison : additionner donne 1,4, ce qui est impossible pour une probabilité. Les essais sont indépendants, donc la probabilité qu’aucun ne réussisse est \(0{,}3^2 = 0{,}09\), et celle d’au moins un succès est \(1 - 0{,}09 = 0{,}91\). Le seuil demandé était 0,9 : **la décision reste : je valide**, mais maintenant elle est justifiée. »`,3]
],
});
/* ---------------- grille, checklist et simulation ---------------- */
REV.moral = {
  levels: [['N1', 'Non acquis', 1], ['N2', 'Fragile', 2], ['N3', 'Attendu', 3], ['N4', 'Approfondi', 4]],
  grid: [
    ['Modéliser', 4, 'Transformer les données en objets mathématiques avec des lettres, des unités et des hypothèses claires.',
      ['Les données restent du texte, aucun objet mathématique exploitable.', 'Un modèle existe mais une variable ou une hypothèse est floue.', 'Les bons modèles sont construits, variables et hypothèses précisées.', 'Les modèles sont reliés entre eux et leur domaine de validité est discuté.']],
    ['Choisir un outil', 4, 'Choisir une méthode adaptée et expliquer pourquoi elle convient.',
      ['Pas de démarche, ou un outil qui ne répond pas à la question.', 'L’outil marche, mais le choix n’est pas expliqué ou vient d’une aide.', 'Outil pertinent, avec son intérêt expliqué.', 'Plusieurs démarches comparées, la plus efficace est retenue.']],
    ['Justifier', 4, 'Citer la propriété utilisée et vérifier qu’elle s’applique.',
      ['Une affirmation sans argument.', 'Argument incomplet : une condition d’application est oubliée.', 'Propriété énoncée et conditions vérifiées.', 'Propriété prouvée, cas limite ou généralisation discutés.']],
    ['Calculer', 4, 'Mener un calcul juste et lisible, avec les bons réglages et les bons arrondis.',
      ['Calcul inexploitable ou paramètres incohérents.', 'Calcul en partie juste, contrôles insuffisants.', 'Calcul rigoureux, paramètres et arrondis maîtrisés.', 'Résultat contrôlé par une autre méthode, précision utile conservée.']],
    ['Interpréter', 4, 'Comparer tous les critères et conclure dans le contexte, avec les unités.',
      ['Conclusion sans lien avec les calculs.', 'Une partie des critères seulement, ou conclusion vague.', 'Tous les critères comparés, décision claire avec unités.', 'Portée de la décision et limites du modèle discutées.']],
  ],
  note: 'Barème d’entraînement : 1 à 4 points par compétence selon le niveau, total sur 20. Le jour de l’oral, le prof applique le barème propre au sujet.',
  checklist: [
    'J’ai répondu à la **question finale** (une décision), pas seulement calculé un nombre.',
    'Chaque lettre est définie, avec sa **nature** (entier ou réel) et son **unité**.',
    'La **propriété** utilisée est citée et ses conditions sont vérifiées.',
    'Chaque résultat est **dans le domaine** autorisé.',
    '« Au moins », « au plus », « strictement » : les **bornes** sont bien traitées.',
    'Pour un premier rang, j’ai **testé le rang précédent**.',
    'Matrice : le produit MX redonne **chacune des deux** sorties.',
    'Probabilité : l’événement calculé est le bon, et le résultat est **entre 0 et 1**.',
    'Chaque critère est vérifié avec des valeurs **non arrondies** jusqu’à la comparaison finale.',
    'Je sais dire la décision en **deux phrases**, dans le contexte.',
  ],
  presets: [
    { name: 'Simulation complète : préparation 1 h + exposé + entretien', phases: [
      { name: 'Préparation', min: 60, at: [[5, 'Décision et critères relevés'], [10, 'Deux thèmes et données nommés'], [35, 'Les deux parties doivent être résolues'], [45, 'Fin des reprises : passe aux contrôles'], [55, 'Contrôles faits : prépare ton exposé en 4 points']] },
      { name: 'Exposé', min: 15, adj: true, at: [[1, 'Question et deux thèmes annoncés'], [-2, 'Il faut conclure : critères et décision']] },
      { name: 'Entretien', min: 20, adj: true, at: [] }],
      note: 'Exposé et entretien : règle leur durée maximale selon ta convocation, elle dépend du centre.' },
    { name: 'Préparation seule (1 h)', phases: [
      { name: 'Préparation', min: 60, at: [[5, 'Décision et critères relevés'], [10, 'Deux thèmes et données nommés'], [35, 'Les deux parties doivent être résolues'], [45, 'Fin des reprises : passe aux contrôles'], [55, 'Contrôles faits : prépare ton exposé en 4 points']] }] },
    { name: 'Exposé + entretien', phases: [
      { name: 'Exposé', min: 15, adj: true, at: [[1, 'Question et deux thèmes annoncés'], [-2, 'Il faut conclure : critères et décision']] },
      { name: 'Entretien', min: 20, adj: true, at: [] }],
      note: 'Pour t’entraîner à présenter un sujet déjà préparé.' },
  ],
};
/* chrono de l'écrit : 2 h (Bulletin officiel n° 38 du 8 octobre 2026). Les repères sont des conseils, pas un règlement. */
REV.mecrit = { presets: [
  { name: 'Écrit de mathématiques (2 h)', phases: [{ name: 'Écrit de mathématiques', min: 120, at: [[5, 'Sujet lu en entier, questions faciles repérées'], [60, 'Mi-temps : laisse de côté ce qui te bloque'], [-15, 'Reste 15 min : relis unités, arrondis et phrases de conclusion']] }],
    note: 'Durée officielle : 2 h. Cet écrit ne te concerne pas si tu passes les maths en contrôle en cours de formation.' },
] };
REV.flash.push(
['m-oral','Les 7 étapes de l’oral de maths','Lire la décision → nommer les données → traduire → choisir l’outil → calculer → contrôler → décider.'],
['m-oral','« au moins 20 » en maths','\\(x \\geq 20\\) : 20 est accepté.'],
['m-oral','« strictement inférieur à 20 »','\\(x < 20\\) : 20 est refusé.'],
['m-oral','Calcul : \\(n \\geq 4{,}3\\), n entier','Réponse **5** (le plus petit entier ≥ 4,3).'],
['m-oral','« Toutes les conditions » : quand refuser ?','Dès qu’**une seule** condition est fausse.'],
['m-outils','Contrôle d’un premier rang','Montrer que le **rang précédent échoue** et que la suite est monotone.'],
['m-outils','Minimum de \\(a(t-h)^2 + k\\) (a > 0)','k, atteint en t = h (si h est dans le domaine), car un carré n’est jamais négatif.'],
['m-outils','\\(j^2,\\ j^3,\\ j^4\\)','\\(-1,\\ -j,\\ 1\\)'],
['m-outils','Module de \\(a + jb\\)','\\(\\sqrt{a^2 + b^2}\\) (jamais a + b).'],
['m-outils','Inverse de \\(\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}\\)','\\(\\dfrac{1}{ad-bc}\\begin{pmatrix} d & -b \\\\ -c & a \\end{pmatrix}\\), si \\(ad - bc \\neq 0\\).'],
['m-outils','Écart type à prendre sur la calculatrice','**σx** (population, division par N), pas sx.'],
['m-outils','P(au moins un succès sur n essais indépendants)','\\(1 - (1-p)^n\\)'],
['m-prof','Le prof trouve une erreur : que faire ?','La reconnaître, corriger **l’étape** concernée, dire ce que ça change pour la **décision**.'],
['m-prof','Présenter une partie inachevée','Ce qui est établi → ce qui manque → comment je finirais → ce que la décision deviendrait.']
);
REV.quiz.push(
['m-oral','« Le délai doit être au plus de 40 ms. » Un délai de 40 ms est…',['refusé','accepté','à arrondir','hors sujet'],1,'« Au plus » se traduit par ≤ : la borne est comprise.'],
['m-oral','Le calcul donne n ≥ 6,1 avec n entier. Le premier rang est…',['6','6,1','7','5'],2,'Le plus petit entier supérieur ou égal à 6,1 est 7.'],
['m-outils','Sur la calculatrice, l’écart type de population est…',['sx','σx','x̄','Σx'],1,'σx divise par N ; sx divise par N − 1.'],
['m-outils','Deux essais indépendants réussissent chacun avec p = 0,5. P(au moins un succès) =',['1','0,25','0,75','0,5'],2,'\\(1 - 0{,}5^{2} = 0{,}75\\).'],
['m-outils','\\(|3 + 4j|\\) vaut…',['7','5','25','1'],1,'\\(\\sqrt{9 + 16} = 5\\).'],
['m-outils','Une matrice \\(2\\times2\\) est inversible si…',['ad + bc ≠ 0','ad − bc ≠ 0','a ≠ 0','tous ses coefficients sont non nuls'],1,'Le déterminant ad − bc doit être non nul.']
);
/* mise en avant dans l'espace U3 */
(function () {
  var u3 = REV.epreuves.filter(function (e) { return e.id === 'u3'; })[0];
  if (u3) u3.feature = { kicker: 'Épreuve orale', icon: 'chat', title: 'Oral de maths',
    intro: 'Une heure de préparation sur un sujet qui mélange **deux thèmes**, puis un exposé et un entretien. Entraîne-toi sur des sujets inventés, avec la correction en 7 étapes, le chrono de la vraie épreuve et la grille des 5 compétences.',
    tools: [['#ep/u3/sujet', 'dice', 'Sujets d’oral', 'Deux thèmes, une décision, correction en 7 étapes'],
      ['#ep/u3/simu', 'clock', 'Simulation d’oral', 'Préparation 1 h avec repères, exposé et entretien réglables'],
      ['#ep/u3/grille', 'check', 'Auto-évaluation /20', '5 compétences, historique, 10 contrôles avant de conclure']] };
})();
