/* ===================== U3 MATHÉMATIQUES (d'après les cours du dossier cours/) =====================
   Exercices : [niveau 1-3, titre, contexte, énoncé, « en mots simples », indice, correction, points]
   Formules : \( … \) en ligne, \[ … \] centrées (rendues en MathML, hors ligne). */
REV.ep('m-num',{ep:'u3',name:'Numération, calcul et logique',abbr:'NUM',color:'#3d8be0',icon:'keyboard',cov:'cours',
desc:'Règles de calcul (fractions, puissances), bases 2, 10 et 16, table ASCII, algèbre de Boole, lois de De Morgan, tableaux de Karnaugh. Tes cours : « Règles et méthodes algébriques », « La table ASCII », « Algèbre de Boole ».',
fiche:[
{h:'Règles de calcul et puissances',cov:'cours',
simple:R`Avant tout calcul, les **priorités** {{cours:Règles et méthodes algébriques}} : parenthèses, puis puissances, puis × et ÷, puis + et −. Un trait de fraction est une **parenthèse cachée** : \(\dfrac{2+4}{3}\) se tape (2+4)/3 à la calculatrice.
Les **puissances** sont partout en informatique : un octet a \(2^8 = 256\) valeurs, un réseau /24 a \(2^8 - 2 = 254\) hôtes, 1 kio = \(2^{10}\) = 1 024 octets.`,
exam:R`- « **Simplifier** » une expression avec des puissances ou des fractions.
- « **Combien** de valeurs / d’adresses / de combinaisons ? » → une puissance de 2.
- Écrire un calcul **complet** avant le résultat : la méthode rapporte des points même si le résultat est faux.`,
memo:R`| Règle | Exemple |
|---|---|
| \(a^m \times a^n = a^{m+n}\) | \(2^3 \times 2^5 = 2^8 = 256\) |
| \(\dfrac{a^m}{a^n} = a^{m-n}\) | \(\dfrac{2^{10}}{2^4} = 2^6 = 64\) |
| \((a^m)^n = a^{mn}\) | \((2^4)^2 = 2^8\) |
| \(a^{-n} = \dfrac{1}{a^n}\) | \(10^{-3} = 0{,}001\) (milli) |
| \(\dfrac{a}{b} + \dfrac{c}{d} = \dfrac{ad + bc}{bd}\) | \(\dfrac{1}{2} + \dfrac{1}{3} = \dfrac{5}{6}\) |
| \(\dfrac{a}{b} \div \dfrac{c}{d} = \dfrac{a}{b} \times \dfrac{d}{c}\) | diviser = multiplier par l’inverse |
++ Puissances de 2 à connaître : 1, 2, 4, 8, 16, 32, 64, 128, 256, 512, **1 024**, 2 048, 4 096, 8 192, 16 384, 32 768, **65 536**.`,
pieges:R`!! \(-2^2 = -4\) mais \((-2)^2 = 4\) : la puissance passe **avant** le signe moins.
!! \(\dfrac{a+b}{a}\) ne se simplifie **pas** en \(b\) : on ne simplifie que des **facteurs**, jamais des termes.
!! 1 ko = 1 000 octets (préfixe SI) mais 1 kio = 1 024 octets (préfixe binaire).`,
exemples:R`Nombre d’adresses d’un réseau /20 : \(2^{32-20} = 2^{12} = 4\,096\) adresses, donc \(4\,096 - 2 = 4\,094\) hôtes.`},
{h:'Bases 2, 10, 16 et code ASCII',cov:'cours',
simple:R`Un nombre s’écrit avec des **chiffres** et une **base**. En base 10 on compte par paquets de 10 ; en **base 2** (binaire) par paquets de 2 avec les chiffres 0 et 1 ; en **base 16** (hexadécimal) avec 0…9 puis A=10, B=11, C=12, D=13, E=14, F=15.
Un chiffre hexadécimal = **4 bits** exactement : c’est pour ça qu’on écrit les adresses MAC et les octets en hexa (FF = 1111 1111 = 255).
La table **ASCII** {{cours:La table ASCII}} associe un nombre à chaque caractère : « A » = 65 = 0x41, « a » = 97 = 0x61, « 0 » = 48 = 0x30.`,
exam:R`- Convertir un octet décimal ↔ binaire ↔ hexadécimal (masques, trames, registres).
- Décoder une trame : 0x48 0x69 → « Hi ».
- Donner le nombre de bits nécessaires pour coder N valeurs : le plus petit \(n\) tel que \(2^n \geq N\).`,
memo:R`| Décimal | Binaire | Hexa |
|---|---|---|
| 10 | 1010 | A |
| 15 | 1111 | F |
| 128 | 1000 0000 | 80 |
| 192 | 1100 0000 | C0 |
| 255 | 1111 1111 | FF |
- Binaire → décimal : on additionne les poids des bits à 1 (128, 64, 32, 16, 8, 4, 2, 1).
- Décimal → binaire : divisions successives par 2, on lit les **restes de bas en haut** (ou on « paie » avec les plus grosses puissances).
- Hexa → binaire : chaque chiffre hexa devient 4 bits : 0x3C = 0011 1100.
- ASCII : majuscule + 32 = minuscule (bit 5 à 1).`,
pieges:R`!! On lit les restes de la division par 2 **de bas en haut**.
!! 0x10 vaut **16**, pas 10.
!! Un octet a toujours **8 bits** : 5 s’écrit 0000 0101 dans une trame.`},
{h:'Algèbre de Boole : De Morgan et Karnaugh',cov:'cours',
simple:R`En logique, une variable vaut **0 ou 1** (interrupteur ouvert ou fermé) {{cours:Algèbre de Boole}}. Trois opérations de base : **NON** \(\overline{a}\), **ET** \(a \cdot b\) (vaut 1 seulement si les deux valent 1), **OU** \(a + b\) (vaut 1 si au moins un vaut 1).
Les **lois de De Morgan** permettent de transformer un NON appliqué à un groupe : le NON « traverse » la parenthèse en **inversant** ET et OU.
Un **tableau de Karnaugh** range la table de vérité pour repérer visuellement les regroupements de 1 et simplifier l’équation.`,
exam:R`- Écrire la **table de vérité** d’une fonction logique.
- **Simplifier** une équation avec les lois de l’algèbre de Boole ou un tableau de Karnaugh.
- Relier à un **masque** : adresse ET masque = adresse réseau (ET bit à bit).`,
memo:R`| Loi | Formule |
|---|---|
| De Morgan 1 | \(\overline{a \cdot b} = \overline{a} + \overline{b}\) |
| De Morgan 2 | \(\overline{a + b} = \overline{a} \cdot \overline{b}\) |
| Absorption | \(a + a \cdot b = a\) |
| Complément | \(a + \overline{a} = 1\), \(a \cdot \overline{a} = 0\) |
| Double négation | \(\overline{\overline{a}} = a\) |
| Distributivité | \(a \cdot (b + c) = a b + a c\) |
| XOR | \(a \oplus b = a\overline{b} + \overline{a} b\) (1 si les bits diffèrent) |
++ Karnaugh : l’ordre des colonnes est **00, 01, 11, 10** (code de Gray : un seul bit change d’une case à la voisine). On regroupe les 1 par paquets de 1, 2, 4 ou 8 cases **rectangulaires**, le plus gros possible.`,
pieges:R`!! \(\overline{a \cdot b} \ne \overline{a} \cdot \overline{b}\) : le NON d’un ET devient un **OU**.
!! Dans Karnaugh, l’ordre 00, 01, **10**, 11 est faux : c’est 00, 01, **11**, 10.
!! Priorité : le ET passe avant le OU, comme × avant +.`}
],
ex:[
[1,'Puissances de 2 et réseaux','',R`1. Calculer \(2^{10}\), \(2^{16}\) et \(\dfrac{2^{12}}{2^4}\).
2. Combien d’hôtes peut contenir un réseau /26 ?`,R`Applique les règles des puissances, puis la formule « 2 puissance (nombre de bits d’hôte) moins 2 ».`,R`Un masque /26 laisse \(32 - 26 = 6\) bits pour les hôtes.`,R`1. \(2^{10} = 1\,024\) ; \(2^{16} = 65\,536\) ; \(\dfrac{2^{12}}{2^4} = 2^{12-4} = 2^8 = 256\).
2. Bits d’hôte : \(32 - 26 = 6\). Adresses : \(2^6 = 64\). On retire l’adresse réseau et le broadcast : \(64 - 2 = \) **62 hôtes**.`,2],
[1,'Conversions d’un octet','',R`Convertir **172** en binaire puis en hexadécimal, et **0x2F** en décimal.`,R`Écris 172 comme une somme de puissances de 2, puis regroupe les bits par 4.`,R`172 = 128 + 32 + 8 + 4.`,R`- 172 = 128 + 32 + 8 + 4 → **1010 1100**.
- Par paquets de 4 bits : 1010 = A, 1100 = C → **0xAC**.
- 0x2F = \(2 \times 16 + 15 = \) **47**.`,2],
[2,'Décoder un message ASCII','Un capteur envoie sur la liaison série les octets : 0x4F 0x4B 0x0D 0x0A.',R`Décoder ce message (aide : « A » = 0x41, « 0 » = 0x30, 0x0D = retour chariot CR, 0x0A = saut de ligne LF).`,R`Chaque octet est un caractère : trouve la lettre qui correspond à chaque code.`,R`Les majuscules se suivent à partir de 0x41 = A : 0x42 = B, 0x43 = C…`,R`- 0x4F = 0x41 + 14 → la 15ᵉ lettre : **O**.
- 0x4B = 0x41 + 10 → la 11ᵉ lettre : **K**.
- 0x0D 0x0A = **CR LF**, la fin de ligne.
Le capteur envoie **« OK »** suivi d’un retour à la ligne : c’est un acquittement.`,2],
[2,'Nombre de bits pour coder','Un automate doit identifier 300 capteurs différents avec un numéro binaire.',R`Combien de bits faut-il au minimum ? Justifier.`,R`Cherche la plus petite puissance de 2 qui dépasse 300.`,R`\(2^8 = 256\) et \(2^9 = 512\).`,R`Avec \(n\) bits on code \(2^n\) valeurs. \(2^8 = 256 < 300\) : pas assez ; \(2^9 = 512 \geq 300\) : suffisant.
Il faut **9 bits** au minimum.`,2],
[2,'Table de vérité et De Morgan','',R`Soit \(F = \overline{a \cdot b} + a \cdot \overline{b}\).
1. Dresser la table de vérité de \(F\).
2. Simplifier \(F\) avec les lois de De Morgan.`,R`Fais les 4 lignes (a, b) = 00, 01, 10, 11 ; puis transforme le NON du ET.`,R`\(\overline{a \cdot b} = \overline{a} + \overline{b}\), puis absorption.`,R`1. | a | b | \(\overline{a b}\) | \(a\overline{b}\) | F |
|---|---|---|---|---|
| 0 | 0 | 1 | 0 | **1** |
| 0 | 1 | 1 | 0 | **1** |
| 1 | 0 | 1 | 1 | **1** |
| 1 | 1 | 0 | 0 | **0** |
2. \(F = \overline{a} + \overline{b} + a\overline{b}\). Or \(\overline{b} + a\overline{b} = \overline{b}\) (absorption), donc \(F = \overline{a} + \overline{b} = \overline{a \cdot b}\) : c’est une porte **NAND**, conforme à la table (0 seulement pour a = b = 1).`,3],
[3,'Karnaugh : alarme de salle serveur','L’alarme S d’une salle serveur se déclenche (S = 1) quand la température est trop haute (T = 1) ET que la climatisation est arrêtée (C = 0), OU quand la porte est ouverte (P = 1) en dehors des heures de travail (H = 0). Variables : T, C, P, H.',R`1. Écrire l’équation de S.
2. Vérifier avec un tableau de Karnaugh qu’elle ne se simplifie pas davantage.`,R`Traduis « ET » par un produit, « OU » par une somme, « arrêtée » par un NON.`,R`Place les 1 de \(T\overline{C}\) puis ceux de \(P\overline{H}\) dans un tableau 4 × 4 (lignes TC, colonnes PH, ordre 00 01 11 10).`,R`1. \(S = T \cdot \overline{C} + P \cdot \overline{H}\).
2. Dans le tableau (lignes TC = 00, 01, 11, 10 ; colonnes PH = 00, 01, 11, 10) :
- \(T\overline{C}\) = la ligne **TC = 10** entière (4 cases) ;
- \(P\overline{H}\) = la colonne **PH = 10** entière (4 cases).
Ces deux groupes de 4 sont les plus gros possibles et recouvrent tous les 1 : l’équation \(S = T\overline{C} + P\overline{H}\) est **déjà minimale**.`,3]
],
});
REV.ep('m-suites',{ep:'u3',name:'Suites numériques',abbr:'SUI',color:'#39c5bb',icon:'sync',cov:'cours',
desc:'Suites définies de façon explicite ou par récurrence, sens de variation, suites arithmétiques et géométriques, somme des termes, limite. Ton cours : « Suites numériques ».',
fiche:[
{h:'Arithmétique ou géométrique ?',cov:'cours',
simple:R`Une **suite** est une liste de nombres numérotés : \(u_0, u_1, u_2…\) {{cours:Suites numériques}}. Elle décrit un phénomène **étape par étape** : nombre d’abonnés chaque mois, débit après chaque mise à niveau, charge d’un condensateur à chaque période…
- **Arithmétique** : on **ajoute** toujours le même nombre \(r\) (la raison) → croissance « en ligne droite ».
- **Géométrique** : on **multiplie** toujours par le même nombre \(q\) → croissance (ou décroissance) « en pourcentage ».
Une hausse de 5 % par an = multiplier par \(q = 1{,}05\) ; une baisse de 20 % = multiplier par \(q = 0{,}8\).`,
exam:R`- « **Montrer** que la suite est arithmétique / géométrique » → calculer \(u_{n+1} - u_n\) (constant ?) ou \(\dfrac{u_{n+1}}{u_n}\) (constant ?).
- « **Exprimer** \(u_n\) en fonction de \(n\) » → formule explicite.
- « **Au bout de combien** de mois / d’années… ? » → tableau de valeurs à la calculatrice ou logarithme.
- « **Calculer la somme** » des premiers termes (coût total, données cumulées).`,
memo:R`| | Arithmétique (raison \(r\)) | Géométrique (raison \(q\)) |
|---|---|---|
| Récurrence | \(u_{n+1} = u_n + r\) | \(u_{n+1} = q \times u_n\) |
| Explicite | \(u_n = u_0 + n r\) | \(u_n = u_0 \times q^n\) |
| D’un rang p à n | \(u_n = u_p + (n-p) r\) | \(u_n = u_p \times q^{n-p}\) |
| Somme | \(\text{nb de termes} \times \dfrac{\text{premier} + \text{dernier}}{2}\) | \(\text{premier} \times \dfrac{1 - q^{\text{nb de termes}}}{1 - q}\) |
| Variations | croissante si \(r > 0\) | si \(u_0 > 0\) : croissante si \(q > 1\), décroissante si \(0 < q < 1\) |
++ Somme utile : \(1 + 2 + … + n = \dfrac{n(n+1)}{2}\) et \(1 + q + … + q^n = \dfrac{1 - q^{n+1}}{1 - q}\).`,
pieges:R`!! De \(u_0\) à \(u_n\) il y a \(n + 1\) termes, pas \(n\).
!! « Augmente de 3 % » → \(q = 1{,}03\) (et non 0,03 ni 3).
!! Si \(u_1\) est le premier terme, la formule devient \(u_n = u_1 + (n-1)r\) ou \(u_n = u_1 \times q^{n-1}\).`,
exemples:R`Ton cours : \(u_n = -4n + 5\) est arithmétique de raison \(-4\) car \(u_{n+1} - u_n = -4(n+1) + 5 - (-4n + 5) = -4\).`},
{h:'Limite et seuil',cov:'cours',
simple:R`Quand \(n\) devient très grand, une suite géométrique \(q^n\) :
- **explose** vers \(+\infty\) si \(q > 1\) (croissance exponentielle : virus, données stockées) ;
- **tend vers 0** si \(0 < q < 1\) (décharge, atténuation d’un signal à chaque répéteur).
Le « **seuil** » est le premier rang où la suite dépasse (ou passe sous) une valeur : on le trouve avec un **algorithme** (boucle while) ou avec le **logarithme** népérien.`,
memo:R`- \(\lim\limits_{n \to +\infty} q^n = +\infty\) si \(q > 1\) ; \(= 0\) si \(-1 < q < 1\).
- Seuil : \(u_0 q^n > S \iff n > \dfrac{\ln(S / u_0)}{\ln q}\) si \(q > 1\) (attention au sens si \(0 < q < 1\) : \(\ln q < 0\) **change le sens** de l’inégalité).
~~~python
u, n = 1000, 0          # 1000 abonnés au départ
while u < 5000:         # seuil cherché
    u = u * 1.12        # +12 % par mois
    n = n + 1
print(n)                # premier mois où on dépasse 5000
~~~`,
pieges:R`!! Diviser par \(\ln q\) avec \(0 < q < 1\) : \(\ln q\) est **négatif**, l’inégalité **change de sens**.
!! Le résultat d’un seuil est un **entier** : on prend l’entier immédiatement supérieur.`}
],
ex:[
[1,'Abonnements fibre','Un fournisseur compte 2 000 abonnés fibre en janvier (mois 0) et en gagne 150 chaque mois.',R`1. Quelle est la nature de la suite \((u_n)\) des abonnés ? 2. Exprimer \(u_n\). 3. Combien d’abonnés au mois 12 ?`,R`On ajoute toujours le même nombre : quel type de suite ? Puis utilise la formule explicite.`,R`Arithmétique, \(u_0 = 2\,000\), \(r = 150\).`,R`1. On ajoute 150 chaque mois : c’est une suite **arithmétique** : \(u_0 = 2\,000\) et la raison vaut \(r = 150\).
2. \(u_n = 2\,000 + 150n\).
3. \(u_{12} = 2\,000 + 150 \times 12 = \) **3 800 abonnés**.`,2],
[1,'Atténuation dans une fibre','Un signal optique perd 4 % de sa puissance par kilomètre. Puissance injectée : 2 mW.',R`1. Justifier que la puissance \(P_n\) après \(n\) km forme une suite géométrique ; donner sa raison. 2. Calculer \(P_{10}\) (arrondi au µW).`,R`Perdre 4 %, c’est garder 96 %.`,R`\(q = 1 - 0{,}04 = 0{,}96\).`,R`1. Chaque kilomètre multiplie la puissance par \(1 - 0{,}04 = 0{,}96\) : suite **géométrique** de raison \(q = 0{,}96\), \(P_0 = 2\) mW.
2. \(P_{10} = 2 \times 0{,}96^{10} \approx 2 \times 0{,}6648 \approx \) **1,330 mW** (1 330 µW).`,2],
[2,'Stockage des sauvegardes','Une entreprise stocke 500 Go de sauvegardes en 2026 et ce volume augmente de 20 % par an.',R`1. Exprimer le volume \(V_n\) l’année 2026 + n. 2. Quel volume en 2031 ? 3. Volume **total** écrit sur 6 ans (2026 à 2031 inclus).`,R`+20 % par an : multiplier par 1,2. Pour le total, c’est une somme de termes géométriques.`,R`\(S = u_0 \times \dfrac{1 - q^{n}}{1 - q}\), avec \(n = 6\) termes.`,R`1. \(V_n = 500 \times 1{,}2^n\) (Go).
2. 2031 → \(n = 5\) : \(V_5 = 500 \times 1{,}2^5 = 500 \times 2{,}48832 \approx\) **1 244 Go**.
3. 6 termes (\(n = 0\) à 5) : \(S = 500 \times \dfrac{1 - 1{,}2^6}{1 - 1{,}2} = 500 \times \dfrac{1 - 2{,}985984}{-0{,}2} \approx\) **4 965 Go** (environ 5 To).`,3],
[2,'Montrer qu’une suite est géométrique',R`\(u_0 = 3\) et pour tout \(n\), \(u_{n+1} = 2u_n - 5\). On pose \(v_n = u_n - 5\).`,R`1. Montrer que \((v_n)\) est géométrique. 2. En déduire \(u_n\) en fonction de \(n\).`,R`Calcule \(v_{n+1}\) en remplaçant \(u_{n+1}\) par son expression, puis fais apparaître \(v_n\).`,R`\(v_{n+1} = u_{n+1} - 5 = 2u_n - 10 = 2(u_n - 5)\).`,R`1. \(v_{n+1} = u_{n+1} - 5 = 2u_n - 5 - 5 = 2u_n - 10 = 2(u_n - 5) = 2v_n\). Donc \((v_n)\) est **géométrique de raison 2**, avec \(v_0 = u_0 - 5 = -2\).
2. \(v_n = -2 \times 2^n\) donc \(u_n = v_n + 5 = \) **\(5 - 2^{n+1}\)**.`,3],
[2,'Seuil : quand saturer le lien ?','Le trafic d’un lien est de 120 Mbit/s et augmente de 8 % par mois. Le lien sature à 1 Gbit/s (1 000 Mbit/s).',R`Au bout de combien de mois le lien sature-t-il ?`,R`Résous \(120 \times 1{,}08^n \geq 1\,000\) avec le logarithme, ou par essais.`,R`\(n \geq \dfrac{\ln(1000/120)}{\ln 1{,}08}\).`,R`On cherche le plus petit \(n\) tel que \(120 \times 1{,}08^n \geq 1\,000\), soit \(1{,}08^n \geq 8{,}333\).
\(n \geq \dfrac{\ln 8{,}333}{\ln 1{,}08} \approx \dfrac{2{,}1203}{0{,}07696} \approx 27{,}55\).
Le lien sature au bout de **28 mois**. (Vérif : \(120 \times 1{,}08^{27} \approx 959\), \(120 \times 1{,}08^{28} \approx 1\,035\).)`,3],
[3,'Algorithme et limite','',R`On considère l’algorithme Python ci-dessous.
~~~python
u = 100
n = 0
while u > 1:
    u = 0.7 * u
    n = n + 1
print(n)
~~~
1. Que représente la valeur affichée ? 2. La calculer. 3. Quelle est la limite de la suite ?`,R`La boucle s’arrête quand u devient inférieur ou égal à 1 : cherche ce rang.`,R`\(100 \times 0{,}7^n \leq 1 \iff n \geq \dfrac{\ln 0{,}01}{\ln 0{,}7}\) (sens inversé car \(\ln 0{,}7 < 0\)).`,R`1. \(u_n = 100 \times 0{,}7^n\) ; l’algorithme affiche le **premier rang** où \(u_n \leq 1\).
2. \(0{,}7^n \leq 0{,}01 \iff n \ln 0{,}7 \leq \ln 0{,}01 \iff n \geq \dfrac{\ln 0{,}01}{\ln 0{,}7} \approx 12{,}9\) → affichage **13**.
3. \(0 < 0{,}7 < 1\) donc \(0{,}7^n \to 0\) : la suite **tend vers 0**.`,3]
],
});
REV.ep('m-fonc',{ep:'u3',name:'Fonctions de référence, exp et ln',abbr:'FON',color:'#4cc56f',icon:'chart',cov:'cours',
desc:'Fonctions affines, carré, inverse, racine, exponentielle, logarithme népérien, fonctions sinusoïdales : propriétés, courbes, équations. Tes cours : « Fonctions de référence », « Fonctions exponentielle et logarithme népérien », « Fonctions trigonométriques ».',
fiche:[
{h:'Exponentielle et logarithme',cov:'cours',
simple:R`L’**exponentielle** \(e^x\) décrit ce qui varie **proportionnellement à soi-même** : charge et décharge d’un condensateur, croissance d’un virus, atténuation. Elle est **toujours positive** et transforme les sommes en produits : \(e^{a+b} = e^a \times e^b\).
Le **logarithme népérien** \(\ln\) est sa fonction « inverse » : \(\ln(e^x) = x\). Il sert à **résoudre** \(e^x = k\) (\(x = \ln k\)) et transforme les produits en sommes — c’est le principe des **décibels** en télécoms.`,
exam:R`- Résoudre \(e^{ax} = k\) ou \(\ln x = k\).
- Simplifier avec les propriétés algébriques.
- Charge d’un condensateur : \(u(t) = E(1 - e^{-t/\tau})\) ; trouver l’instant où \(u\) atteint une valeur.`,
memo:R`| Exponentielle | Logarithme |
|---|---|
| \(e^0 = 1\), \(e^1 = e \approx 2{,}718\) | \(\ln 1 = 0\), \(\ln e = 1\) |
| \(e^{a+b} = e^a e^b\) | \(\ln(ab) = \ln a + \ln b\) |
| \(e^{-a} = \dfrac{1}{e^a}\) | \(\ln\dfrac{1}{a} = -\ln a\) |
| \((e^a)^n = e^{na}\) | \(\ln(a^n) = n\ln a\) |
| \(e^x > 0\) pour tout \(x\) | \(\ln x\) n’existe que pour \(x > 0\) |
| \((e^{u})' = u' e^{u}\) | \((\ln u)' = \dfrac{u'}{u}\) |
- \(e^x = k \iff x = \ln k\) (si \(k > 0\)) ; \(\ln x = k \iff x = e^k\).
- Gain en décibels : \(G = 10\log\dfrac{P_s}{P_e}\) avec \(\log x = \dfrac{\ln x}{\ln 10}\).`,
pieges:R`!! \(\ln(a + b) \ne \ln a + \ln b\) : c’est le **produit** qui devient une somme.
!! \(e^x = -3\) n’a **pas** de solution (une exponentielle est toujours positive).
!! \(\ln\) n’est défini que pour \(x > 0\) : vérifie le domaine avant de résoudre.`,
exemples:R`Charge d’un condensateur avec \(E = 5\) V et \(\tau = 2\) ms : \(u = 4\) V quand \(1 - e^{-t/\tau} = 0{,}8\), soit \(e^{-t/\tau} = 0{,}2\), \(t = -\tau\ln 0{,}2 \approx 3{,}22\) ms.`},
{h:'Fonctions sinusoïdales',cov:'cours',
simple:R`Une tension alternative s’écrit \(u(t) = U_{max}\sin(\omega t + \varphi)\) : \(U_{max}\) est l’**amplitude**, \(\omega = 2\pi f\) la **pulsation** (rad/s), \(\varphi\) la **phase** à l’origine. La **période** est \(T = \dfrac{1}{f} = \dfrac{2\pi}{\omega}\).
Sur le cercle trigonométrique, \(\cos\) se lit en abscisse et \(\sin\) en ordonnée.`,
memo:R`| Angle | 0 | \(\dfrac{\pi}{6}\) | \(\dfrac{\pi}{4}\) | \(\dfrac{\pi}{3}\) | \(\dfrac{\pi}{2}\) | \(\pi\) |
|---|---|---|---|---|---|---|
| \(\cos\) | 1 | \(\dfrac{\sqrt{3}}{2}\) | \(\dfrac{\sqrt{2}}{2}\) | \(\dfrac{1}{2}\) | 0 | −1 |
| \(\sin\) | 0 | \(\dfrac{1}{2}\) | \(\dfrac{\sqrt{2}}{2}\) | \(\dfrac{\sqrt{3}}{2}\) | 1 | 0 |
- \(\cos^2 x + \sin^2 x = 1\) ; \(\cos(-x) = \cos x\) ; \(\sin(-x) = -\sin x\).
- Degrés → radians : multiplier par \(\dfrac{\pi}{180}\).`,
pieges:R`!! Calculatrice en mode **radian** pour \(\sin(\omega t)\).
!! \(\omega\) n’est **pas** la fréquence : \(\omega = 2\pi f\).`}
],
ex:[
[1,'Simplifier avec exp et ln','',R`Simplifier : \(A = e^{3} \times e^{-1}\), \(B = \dfrac{e^{5}}{e^{2}}\), \(C = \ln 8 - \ln 2\), \(D = \ln(e^{4})\).`,R`Applique les propriétés : produit → somme des exposants, quotient de ln → ln du quotient.`,R`\(\ln 8 - \ln 2 = \ln\dfrac{8}{2}\).`,R`- \(A = e^{3 + (-1)} = e^2\)
- \(B = e^{5-2} = e^3\)
- \(C = \ln\dfrac{8}{2} = \ln 4 = 2\ln 2 \approx 1{,}386\)
- \(D = 4\)`,2],
[1,'Caractéristiques d’un signal',R`\(u(t) = 12\sin(100\pi t)\) (en volts, \(t\) en secondes).`,R`Donner l’amplitude, la pulsation, la fréquence et la période.`,R`Identifie \(U_{max}\) et \(\omega\) dans la formule, puis \(f = \omega / (2\pi)\).`,R`\(\omega = 100\pi\).`,R`- Amplitude : **12 V**.
- Pulsation : \(\omega = 100\pi \approx\) **314 rad/s**.
- Fréquence : \(f = \dfrac{\omega}{2\pi} = \dfrac{100\pi}{2\pi} = \) **50 Hz**.
- Période : \(T = \dfrac{1}{f} = \) **20 ms**.`,2],
[2,'Charge d’un condensateur',R`\(u_C(t) = 5(1 - e^{-t/\tau})\) avec \(\tau = RC = 10\) ms.`,R`1. Que vaut \(u_C\) pour \(t = \tau\) ? pour \(t = 5\tau\) ? 2. À quel instant \(u_C = 2{,}5\) V ?`,R`Remplace t ; pour 2., isole l’exponentielle puis prends le logarithme.`,R`\(5(1 - e^{-t/\tau}) = 2{,}5 \iff e^{-t/\tau} = 0{,}5\).`,R`1. \(u_C(\tau) = 5(1 - e^{-1}) \approx 5 \times 0{,}632 = \) **3,16 V** (63 %) ; \(u_C(5\tau) = 5(1 - e^{-5}) \approx\) **4,97 V** (99 % : on considère la charge terminée).
2. \(e^{-t/\tau} = 0{,}5 \iff -\dfrac{t}{\tau} = \ln 0{,}5 \iff t = -\tau\ln 0{,}5 = \tau\ln 2 \approx\) **6,93 ms**.`,3],
[2,'Atténuation en décibels','Un câble reçoit 20 mW en entrée et délivre 5 mW en sortie.',R`Calculer le gain \(G = 10\log\dfrac{P_s}{P_e}\) en dB. Interpréter.`,R`Calcule le rapport Ps/Pe puis son logarithme décimal.`,R`\(\log 0{,}25 = \dfrac{\ln 0{,}25}{\ln 10}\).`,R`\(G = 10\log\dfrac{5}{20} = 10\log 0{,}25 \approx 10 \times (-0{,}602) = \) **−6,0 dB**.
Le gain est négatif : c’est une **atténuation** de 6 dB, c’est-à-dire que la puissance est divisée par 4 (−3 dB = moitié de la puissance).`,2],
[3,'Équation avec ln','',R`Résoudre dans \(]0 ; +\infty[\) : \(\ln(2x) + \ln 3 = \ln 18\).`,R`Regroupe les ln en un seul avec la propriété du produit.`,R`\(\ln(2x) + \ln 3 = \ln(6x)\).`,R`Pour \(x > 0\) : \(\ln(2x) + \ln 3 = \ln(6x)\). L’équation devient \(\ln(6x) = \ln 18\), et comme \(\ln\) est strictement croissante, \(6x = 18\), donc **\(x = 3\)** (qui est bien dans \(]0;+\infty[\)).`,2],
[3,'Décharge et seuil logique',R`Un condensateur se décharge : \(u(t) = 3{,}3\,e^{-t/\tau}\) avec \(\tau = 47\) µs. Une entrée logique lit « 0 » dès que \(u < 0{,}8\) V.`,R`Au bout de combien de temps l’entrée lit-elle 0 ?`,R`Résous \(3{,}3e^{-t/\tau} < 0{,}8\).`,R`\(t > -\tau\ln\dfrac{0{,}8}{3{,}3}\).`,R`\(3{,}3e^{-t/\tau} < 0{,}8 \iff e^{-t/\tau} < \dfrac{0{,}8}{3{,}3} \approx 0{,}2424 \iff -\dfrac{t}{\tau} < \ln 0{,}2424 \approx -1{,}417\)
donc \(t > 1{,}417\,\tau \approx 1{,}417 \times 47 \approx\) **66,6 µs**.`,3]
],
});
REV.ep('m-deriv',{ep:'u3',name:'Dérivation et variations',abbr:'DÉR',color:'#f0c93c',icon:'target',cov:'cours',
desc:'Nombre dérivé, tangente, dérivées usuelles, produit, quotient, composée, sens de variation, extremum, optimisation. Ton cours : « Dérivation ».',
fiche:[
{h:'Calculer une dérivée',cov:'cours',
simple:R`La **dérivée** mesure la **vitesse de variation** d’une fonction : la pente de la tangente à la courbe {{cours:Dérivation}}. Si la position d’un objet est \(x(t)\), sa vitesse est \(x'(t)\). En électricité, le courant dans un condensateur est \(i = C\dfrac{du}{dt}\).
On ne recalcule pas les dérivées « à la main » : on applique un **tableau** de formules.`,
exam:R`- « Calculer \(f'(x)\) » puis « étudier son signe » → **tableau de variations**.
- « Équation de la tangente en \(a\) » : \(y = f'(a)(x - a) + f(a)\).
- « Pour quelle valeur la fonction est-elle **maximale** ? » → là où \(f'\) s’annule en changeant de signe.`,
memo:R`| \(f(x)\) | \(f'(x)\) |
|---|---|
| \(k\) (constante) | 0 |
| \(x^n\) | \(n x^{n-1}\) |
| \(\dfrac{1}{x}\) | \(-\dfrac{1}{x^2}\) |
| \(\sqrt{x}\) | \(\dfrac{1}{2\sqrt{x}}\) |
| \(e^{x}\) | \(e^{x}\) |
| \(\ln x\) | \(\dfrac{1}{x}\) |
| \(\sin(\omega t)\) | \(\omega\cos(\omega t)\) |
| \(\cos(\omega t)\) | \(-\omega\sin(\omega t)\) |
| Opération | Dérivée |
|---|---|
| \(u + v\) | \(u' + v'\) |
| \(k u\) | \(k u'\) |
| \(u v\) | \(u'v + uv'\) |
| \(\dfrac{u}{v}\) | \(\dfrac{u'v - uv'}{v^2}\) |
| \(e^{u}\) | \(u' e^{u}\) |`,
pieges:R`!! \((uv)' \ne u'v'\) : c’est \(u'v + uv'\).
!! Dans la dérivée d’un quotient, l’ordre compte : \(u'v - uv'\) (et pas l’inverse).
!! \((e^{-2x})' = -2e^{-2x}\) : ne pas oublier la dérivée de l’exposant.`},
{h:'Variations et optimisation',cov:'cours',
simple:R`- Si \(f'(x) > 0\) sur un intervalle, \(f\) est **croissante** ; si \(f'(x) < 0\), elle est **décroissante**.
- Là où \(f'\) s’annule **en changeant de signe**, \(f\) a un **extremum** (maximum ou minimum).
Méthode : dériver, factoriser, étudier le signe (tableau de signes), en déduire le tableau de variations, conclure dans le contexte.`,
memo:R`Exemple : \(f(x) = x^3 - 3x\), \(f'(x) = 3x^2 - 3 = 3(x - 1)(x + 1)\).
| \(x\) | \(-\infty\) | | −1 | | 1 | | \(+\infty\) |
|---|---|---|---|---|---|---|---|
| \(f'(x)\) | | + | 0 | − | 0 | + | |
| \(f\) | | ↗ | max = 2 | ↘ | min = −2 | ↗ | |`,
pieges:R`!! Un extremum se lit dans \(f\), pas dans \(f'\) : on donne \(f(a)\), pas \(f'(a) = 0\).`}
],
ex:[
[1,'Dérivées usuelles','',R`Dériver : \(f(x) = 4x^3 - 5x + 2\) ; \(g(x) = 3e^{x} + \ln x\) ; \(h(t) = 10\sin(50t)\).`,R`Dérive terme à terme avec le tableau des dérivées.`,R`\((x^3)' = 3x^2\) ; \((\sin(\omega t))' = \omega\cos(\omega t)\).`,R`- \(f'(x) = 12x^2 - 5\)
- \(g'(x) = 3e^{x} + \dfrac{1}{x}\)
- \(h'(t) = 10 \times 50\cos(50t) = 500\cos(50t)\)`,2],
[1,'Tangente',R`\(f(x) = x^2 - 4x + 1\).`,R`Déterminer l’équation de la tangente à la courbe au point d’abscisse 3.`,R`Calcule f(3) et f'(3), puis applique y = f'(a)(x − a) + f(a).`,R`\(f'(x) = 2x - 4\).`,R`\(f(3) = 9 - 12 + 1 = -2\) ; \(f'(3) = 2 \times 3 - 4 = 2\).
Tangente : \(y = 2(x - 3) - 2\), soit **\(y = 2x - 8\)**.`,2],
[2,'Produit et exponentielle',R`\(f(x) = (2x + 1)e^{-x}\) sur \(\mathbb{R}\).`,R`1. Calculer \(f'(x)\). 2. Dresser le tableau de variations de \(f\).`,R`Produit \(u v\) avec \(u = 2x + 1\) et \(v = e^{-x}\).`,R`\(f'(x) = 2e^{-x} - (2x + 1)e^{-x} = (1 - 2x)e^{-x}\).`,R`1. \(u' = 2\), \(v' = -e^{-x}\) : \(f'(x) = 2e^{-x} + (2x + 1)(-e^{-x}) = (1 - 2x)e^{-x}\).
2. \(e^{-x} > 0\), donc \(f'\) a le signe de \(1 - 2x\) : positive pour \(x < \dfrac{1}{2}\), négative ensuite.
\(f\) est **croissante** sur \(]-\infty ; \dfrac{1}{2}]\), **décroissante** sur \([\dfrac{1}{2} ; +\infty[\), maximum \(f(\dfrac{1}{2}) = 2e^{-1/2} \approx\) **1,213**.`,3],
[2,'Courant dans un condensateur',R`La tension aux bornes d’un condensateur de capacité \(C = 10\) µF est \(u(t) = 230\sqrt{2}\sin(100\pi t)\).`,R`Exprimer le courant \(i(t) = C\dfrac{du}{dt}\) et donner sa valeur maximale.`,R`Dérive le sinus : \((\sin(\omega t))' = \omega\cos(\omega t)\).`,R`\(\dfrac{du}{dt} = 230\sqrt{2} \times 100\pi\cos(100\pi t)\).`,R`\(i(t) = 10 \times 10^{-6} \times 230\sqrt{2} \times 100\pi\cos(100\pi t)\).
\(I_{max} = 10^{-5} \times 230\sqrt{2} \times 100\pi \approx\) **1,02 A**. (Le courant est un cosinus : il est déphasé de 90° en avance sur la tension.)`,3],
[3,'Optimiser un coût de stockage',R`Le coût mensuel (en €) d’un service de stockage pour \(x\) To est \(C(x) = 2x + \dfrac{50}{x} + 10\) pour \(x\) entre 1 et 20.`,R`Pour quelle quantité le coût est-il minimal ? Quel est ce coût ?`,R`Dérive, cherche où la dérivée s’annule.`,R`\(C'(x) = 2 - \dfrac{50}{x^2}\).`,R`\(C'(x) = 2 - \dfrac{50}{x^2} = \dfrac{2x^2 - 50}{x^2} = \dfrac{2(x - 5)(x + 5)}{x^2}\).
Sur \([1 ; 20]\), \(C'(x) < 0\) avant 5 et \(> 0\) après : **minimum pour \(x = 5\) To**.
\(C(5) = 10 + 10 + 10 = \) **30 €**.`,3],
[3,'Quotient',R`\(f(x) = \dfrac{3x - 1}{x + 2}\) sur \(]-2 ; +\infty[\).`,R`Calculer \(f'(x)\) et en déduire le sens de variation de \(f\).`,R`Formule \(\left(\dfrac{u}{v}\right)' = \dfrac{u'v - uv'}{v^2}\).`,R`\(u' = 3\), \(v' = 1\).`,R`\(f'(x) = \dfrac{3(x + 2) - (3x - 1) \times 1}{(x + 2)^2} = \dfrac{7}{(x + 2)^2}\).
Ce quotient est **toujours positif** : \(f\) est **croissante** sur \(]-2 ; +\infty[\).`,2]
],
});
REV.ep('m-integ',{ep:'u3',name:'Primitives et intégrales',abbr:'INT',color:'#e8853d',icon:'bolt',cov:'cours',
desc:'Primitives, intégrale et aire, propriétés, valeur moyenne, valeur efficace d’un signal, intégration par parties. Ton cours : « Calcul intégral ».',
fiche:[
{h:'Primitive et intégrale',cov:'cours',
simple:R`Une **primitive** \(F\) de \(f\) est une fonction dont la dérivée est \(f\) : c’est le calcul « à l’envers » {{cours:Calcul intégral}}. Il y en a une infinité (on peut toujours ajouter une constante).
L’**intégrale** \(\int_a^b f(x)\,dx = F(b) - F(a)\) mesure l’**aire** sous la courbe (quand \(f \geq 0\)). En physique : l’énergie est l’intégrale de la puissance, la charge est l’intégrale du courant.`,
exam:R`- « Vérifier que \(F\) est une primitive de \(f\) » → dériver \(F\).
- « Calculer l’intégrale » → trouver une primitive, puis \(F(b) - F(a)\).
- « **Valeur moyenne** » d’une tension sur une période ; « **valeur efficace** » (RMS).`,
memo:R`| \(f(x)\) | une primitive \(F(x)\) |
|---|---|
| \(k\) | \(kx\) |
| \(x^n\) | \(\dfrac{x^{n+1}}{n+1}\) |
| \(\dfrac{1}{x}\) | \(\ln x\) (\(x > 0\)) |
| \(e^{ax}\) | \(\dfrac{1}{a}e^{ax}\) |
| \(\cos(\omega t)\) | \(\dfrac{1}{\omega}\sin(\omega t)\) |
| \(\sin(\omega t)\) | \(-\dfrac{1}{\omega}\cos(\omega t)\) |
- \(\int_a^b f(x)\,dx = \Big[F(x)\Big]_a^b = F(b) - F(a)\)
- Linéarité : \(\int (f + g) = \int f + \int g\) ; \(\int k f = k\int f\).
- Chasles : \(\int_a^c f = \int_a^b f + \int_b^c f\).
- Valeur moyenne sur \([a ; b]\) : \(\mu = \dfrac{1}{b - a}\int_a^b f(x)\,dx\).
- Valeur efficace sur une période \(T\) : \(U_{eff} = \sqrt{\dfrac{1}{T}\int_0^T u(t)^2\,dt}\) (pour un sinus : \(U_{eff} = \dfrac{U_{max}}{\sqrt{2}}\)).`,
pieges:R`!! Primitive de \(x^n\) : on **ajoute 1** à l’exposant et on **divise** par le nouvel exposant.
!! Une intégrale peut être **négative** (courbe sous l’axe) : l’aire, elle, est toujours positive.
!! La valeur moyenne d’un sinus sur une période est **0**, sa valeur efficace ne l’est pas.`}
],
ex:[
[1,'Primitives','',R`Donner une primitive de : \(f(x) = 6x^2 - 4x + 3\) ; \(g(x) = e^{2x}\) ; \(h(x) = \dfrac{5}{x}\) sur \(]0;+\infty[\).`,R`Utilise le tableau des primitives, terme à terme.`,R`\(x^2 \to \dfrac{x^3}{3}\).`,R`- \(F(x) = 2x^3 - 2x^2 + 3x\)
- \(G(x) = \dfrac{1}{2}e^{2x}\)
- \(H(x) = 5\ln x\)
(On peut ajouter n’importe quelle constante.)`,2],
[1,'Calcul d’intégrale','',R`Calculer \(I = \int_0^2 (3x^2 + 1)\,dx\).`,R`Trouve une primitive puis fais F(2) − F(0).`,R`Primitive : \(x^3 + x\).`,R`\(I = \Big[x^3 + x\Big]_0^2 = (8 + 2) - (0 + 0) = \) **10**.`,2],
[2,'Valeur moyenne d’un signal',R`Une tension vaut \(u(t) = 4t\) (V) pour \(t \in [0 ; 5]\) ms puis le motif recommence (dent de scie).`,R`Calculer la valeur moyenne de \(u\) sur une période (t en ms).`,R`\(\mu = \dfrac{1}{5}\int_0^5 4t\,dt\).`,R`Primitive de \(4t\) : \(2t^2\).`,R`\(\int_0^5 4t\,dt = \Big[2t^2\Big]_0^5 = 50\). Donc \(\mu = \dfrac{50}{5} = \) **10 V** (logique : la tension monte de 0 à 20 V régulièrement, la moyenne est au milieu).`,2],
[2,'Énergie consommée',R`La puissance d’un serveur pendant un pic de charge est \(P(t) = 200 + 60t\) (W), \(t\) en heures, \(t \in [0 ; 3]\).`,R`Calculer l’énergie consommée \(E = \int_0^3 P(t)\,dt\) en Wh.`,R`Intègre P(t) entre 0 et 3.`,R`Primitive : \(200t + 30t^2\).`,R`\(E = \Big[200t + 30t^2\Big]_0^3 = 600 + 270 = \) **870 Wh** (0,87 kWh).`,2],
[3,'Valeur efficace d’une tension carrée',R`Une tension carrée vaut +5 V pendant la première moitié de la période \(T\) et 0 V pendant la seconde.`,R`Calculer sa valeur moyenne et sa valeur efficace.`,R`Découpe l’intégrale en deux morceaux (Chasles).`,R`\(\int_0^T u^2 = 25 \times \dfrac{T}{2}\).`,R`- Moyenne : \(\mu = \dfrac{1}{T}\left(\int_0^{T/2} 5\,dt + \int_{T/2}^{T} 0\,dt\right) = \dfrac{1}{T} \times \dfrac{5T}{2} = \) **2,5 V**.
- Efficace : \(U_{eff}^2 = \dfrac{1}{T} \times 25 \times \dfrac{T}{2} = 12{,}5\), donc \(U_{eff} = \sqrt{12{,}5} \approx\) **3,54 V**.
C’est le principe du **rapport cyclique** en PWM : ici 50 %.`,3],
[3,'Intégration par parties','',R`Calculer \(J = \int_0^1 x e^{x}\,dx\) (formule : \(\int_a^b u v' = \Big[uv\Big]_a^b - \int_a^b u' v\)).`,R`Choisis \(u = x\) (qui se simplifie en dérivant) et \(v' = e^x\).`,R`\(u' = 1\), \(v = e^x\).`,R`\(J = \Big[x e^{x}\Big]_0^1 - \int_0^1 e^{x}\,dx = e - \Big[e^x\Big]_0^1 = e - (e - 1) = \) **1**.`,3]
],
});
REV.ep('m-cplx',{ep:'u3',name:'Nombres complexes',abbr:'CPX',color:'#a78bdb',icon:'sparkle',cov:'cours',
desc:'Forme algébrique, conjugué, module et argument, formes trigonométrique et exponentielle, équations du second degré, impédances complexes. Tes cours : « Les nombres complexes », « Impédances complexes ».',
fiche:[
{h:'Les trois écritures d’un complexe',cov:'cours',
simple:R`Un nombre complexe \(z = a + jb\) est un **point du plan** : \(a\) en abscisse (partie réelle), \(b\) en ordonnée (partie imaginaire) {{cours:Les nombres complexes}}. En électricité on écrit **j** (et non i) avec \(j^2 = -1\), pour ne pas confondre avec l’intensité.
- Son **module** \(|z|\) = la distance à l’origine (la « taille » : en électricité, l’amplitude ou l’impédance en ohms).
- Son **argument** \(\arg z\) = l’angle (en électricité, le **déphasage**).
On passe de la forme algébrique \(a + jb\) à la forme exponentielle \(|z|e^{j\theta}\) : la première est pratique pour **additionner**, la seconde pour **multiplier et diviser**.`,
exam:R`- Mettre un quotient sous forme algébrique (multiplier par le **conjugué** du dénominateur).
- Calculer module et argument ; passer en forme exponentielle.
- **Impédance** d’un circuit RC ou RL : \(Z_R = R\), \(Z_L = jL\omega\), \(Z_C = \dfrac{1}{jC\omega}\).`,
memo:R`| Notion | Formule |
|---|---|
| Conjugué | \(\overline{a + jb} = a - jb\), et \(z\overline{z} = a^2 + b^2\) |
| Module | \(|z| = \sqrt{a^2 + b^2}\) |
| Argument | \(\cos\theta = \dfrac{a}{|z|}\), \(\sin\theta = \dfrac{b}{|z|}\) (ou \(\tan\theta = \dfrac{b}{a}\) si \(a > 0\)) |
| Trigonométrique | \(z = |z|(\cos\theta + j\sin\theta)\) |
| Exponentielle | \(z = |z|e^{j\theta}\) |
| Produit | \(|zz'| = |z||z'|\), \(\arg(zz') = \arg z + \arg z'\) |
| Quotient | \(\left|\dfrac{z}{z'}\right| = \dfrac{|z|}{|z'|}\), \(\arg\dfrac{z}{z'} = \arg z - \arg z'\) |
| Impédances | \(Z_R = R\) ; \(Z_L = jL\omega\) ; \(Z_C = \dfrac{1}{jC\omega} = -\dfrac{j}{C\omega}\) |
- Second degré à \(\Delta < 0\) : \(z = \dfrac{-b \pm j\sqrt{-\Delta}}{2a}\).`,
pieges:R`!! \(\tan\theta = \dfrac{b}{a}\) ne suffit pas si \(a < 0\) : vérifie le **quadrant** (signe de cos et sin).
!! \(\dfrac{1}{j} = -j\) (multiplier haut et bas par \(j\)).
!! Le module d’une somme n’est **pas** la somme des modules.`,
exemples:R`Ton cours : \(z = \sqrt{3} - j\) : \(|z| = \sqrt{3 + 1} = 2\), \(\cos\theta = \dfrac{\sqrt{3}}{2}\), \(\sin\theta = -\dfrac{1}{2}\) donc \(\theta = -\dfrac{\pi}{6}\) et \(z = 2e^{-j\pi/6}\).`}
],
ex:[
[1,'Opérations en forme algébrique',R`\(z_1 = 3 + 2j\) et \(z_2 = 1 - 4j\).`,R`Calculer \(z_1 + z_2\), \(z_1 \times z_2\) et \(\overline{z_1}\).`,R`Développe le produit comme avec des polynômes, puis remplace \(j^2\) par −1.`,R`\((3 + 2j)(1 - 4j) = 3 - 12j + 2j - 8j^2\).`,R`- \(z_1 + z_2 = 4 - 2j\)
- \(z_1 z_2 = 3 - 12j + 2j - 8j^2 = 3 - 10j + 8 = \) **\(11 - 10j\)**
- \(\overline{z_1} = 3 - 2j\)`,2],
[1,'Module et argument',R`\(z = 1 + j\).`,R`Calculer le module, l’argument, puis écrire \(z\) sous forme exponentielle.`,R`Module = racine de \((a^{2} + b^{2})\) ; puis cos θ = a / |z|.`,R`\(\cos\theta = \sin\theta = \dfrac{1}{\sqrt{2}}\).`,R`\(|z| = \sqrt{1 + 1} = \sqrt{2}\). \(\cos\theta = \dfrac{\sqrt{2}}{2}\) et \(\sin\theta = \dfrac{\sqrt{2}}{2}\) donc \(\theta = \dfrac{\pi}{4}\).
\(z = \sqrt{2}\,e^{j\pi/4}\).`,2],
[2,'Quotient : forme algébrique','',R`Mettre sous forme algébrique \(z = \dfrac{4 - j}{1 + 2j}\).`,R`Multiplie numérateur et dénominateur par le conjugué du dénominateur.`,R`Conjugué de \(1 + 2j\) : \(1 - 2j\) ; \((1 + 2j)(1 - 2j) = 5\).`,R`\(z = \dfrac{(4 - j)(1 - 2j)}{(1 + 2j)(1 - 2j)} = \dfrac{4 - 8j - j + 2j^2}{1 + 4} = \dfrac{2 - 9j}{5} = \) **\(\dfrac{2}{5} - \dfrac{9}{5}j\)**.`,2],
[2,'Impédance d’un circuit RC série',R`\(R = 1\) kΩ et \(C = 100\) nF en série, alimentés à \(f = 1\,000\) Hz.`,R`1. Écrire l’impédance complexe \(Z = R + \dfrac{1}{jC\omega}\) sous forme algébrique. 2. Calculer son module et son argument (déphasage).`,R`\(\omega = 2\pi f\), puis \(\dfrac{1}{jC\omega} = -\dfrac{j}{C\omega}\).`,R`\(\dfrac{1}{C\omega} \approx 1\,592\) Ω.`,R`1. \(\omega = 2\pi \times 1\,000 \approx 6\,283\) rad/s ; \(\dfrac{1}{C\omega} = \dfrac{1}{100 \times 10^{-9} \times 6\,283} \approx 1\,592\) Ω.
\(Z = 1\,000 - 1\,592j\) (Ω).
2. \(|Z| = \sqrt{1\,000^2 + 1\,592^2} \approx\) **1 880 Ω** ; \(\tan\theta = \dfrac{-1\,592}{1\,000}\) avec \(a > 0\), donc \(\theta \approx\) **−57,9°** (le courant est en avance sur la tension).`,3],
[3,'Équation du second degré','',R`Résoudre dans \(\mathbb{C}\) : \(z^2 - 4z + 13 = 0\). Donner les solutions sous forme algébrique et calculer leur module.`,R`Calcule Δ ; s’il est négatif, les solutions sont complexes conjuguées.`,R`\(\Delta = 16 - 52 = -36\), \(\sqrt{-\Delta} = 6\).`,R`\(\Delta = (-4)^2 - 4 \times 13 = -36 < 0\).
\(z = \dfrac{4 \pm 6j}{2}\) : **\(z_1 = 2 + 3j\)** et **\(z_2 = 2 - 3j\)** (conjugués).
\(|z_1| = |z_2| = \sqrt{4 + 9} = \sqrt{13} \approx 3{,}61\).`,3],
[3,'Produit en forme exponentielle',R`\(z_1 = 2e^{j\pi/3}\) et \(z_2 = 3e^{-j\pi/6}\).`,R`Calculer \(z_1 z_2\) et \(\dfrac{z_1}{z_2}\) en forme exponentielle, puis \(z_1 z_2\) en forme algébrique.`,R`Multiplier : on multiplie les modules et on additionne les arguments.`,R`\(\dfrac{\pi}{3} - \dfrac{\pi}{6} = \dfrac{\pi}{6}\).`,R`- \(z_1 z_2 = 6e^{j(\pi/3 - \pi/6)} = 6e^{j\pi/6}\)
- \(\dfrac{z_1}{z_2} = \dfrac{2}{3}e^{j(\pi/3 + \pi/6)} = \dfrac{2}{3}e^{j\pi/2} = \dfrac{2}{3}j\)
- \(z_1 z_2 = 6\left(\cos\dfrac{\pi}{6} + j\sin\dfrac{\pi}{6}\right) = 3\sqrt{3} + 3j \approx 5{,}20 + 3j\)`,3]
],
});
REV.ep('m-proba',{ep:'u3',name:'Probabilités et statistiques',abbr:'PRO',color:'#e88aa8',icon:'dice',cov:'cours',
desc:'Univers fini, union, probabilités conditionnelles, indépendance, arbres, loi binomiale ; statistiques à une variable (médiane, quartiles, moyenne, écart type) et à deux variables (nuage de points, régression, corrélation). Tes cours : « Probabilités sur un univers fini », « Statistiques à une variable », « Statistiques à deux variables ».',
fiche:[
{h:'Probabilités et arbres',cov:'cours',
simple:R`Une **probabilité** est un nombre entre 0 et 1 qui mesure la chance qu’un événement se produise {{cours:Probabilités sur un univers fini}}. Quand tous les cas sont équiprobables : \(P(A) = \dfrac{\text{cas favorables}}{\text{cas possibles}}\).
La **probabilité conditionnelle** \(P_A(B)\) = la probabilité de \(B\) **sachant que** \(A\) est réalisé (ex. : un paquet est perdu **sachant que** le lien est saturé). Un **arbre pondéré** l’organise : on **multiplie le long d’une branche**, on **additionne** les branches qui mènent au même résultat.`,
exam:R`- Lire ou compléter un **arbre** ; calculer \(P(A \cap B)\) puis \(P(B)\) (probabilités totales).
- Inverser le conditionnement : \(P_B(A) = \dfrac{P(A \cap B)}{P(B)}\).
- **Loi binomiale** : \(n\) essais indépendants identiques (paquets, composants) → probabilité d’exactement \(k\) succès.`,
memo:R`- \(P(\overline{A}) = 1 - P(A)\)
- \(P(A \cup B) = P(A) + P(B) - P(A \cap B)\)
- \(P_A(B) = \dfrac{P(A \cap B)}{P(A)}\), donc \(P(A \cap B) = P(A) \times P_A(B)\)
- Probabilités totales : \(P(B) = P(A \cap B) + P(\overline{A} \cap B)\)
- Indépendance : \(P(A \cap B) = P(A) \times P(B)\)
- Loi binomiale \(\mathcal{B}(n ; p)\) : \(P(X = k) = \binom{n}{k}p^k(1 - p)^{n-k}\), espérance \(E(X) = np\).`,
pieges:R`!! \(P_A(B) \ne P_B(A)\) : « panne sachant alerte » n’est pas « alerte sachant panne ».
!! « Indépendants » ne veut pas dire « incompatibles » (\(A \cap B = \varnothing\)).
!! « Au moins un » : passe par le contraire, \(1 - P(\text{aucun})\).`},
{h:'Statistiques à une et deux variables',cov:'cours',
simple:R`Pour résumer une série de mesures (latences, débits, températures) {{cours:Statistiques à une variable}} :
- la **moyenne** \(\bar{x}\) et l’**écart type** \(\sigma\) (dispersion autour de la moyenne) ;
- la **médiane** (la moitié des valeurs en dessous) et les **quartiles** \(Q_1\), \(Q_3\) — moins sensibles aux valeurs extrêmes.
Avec **deux variables** (ex. : charge d’un serveur et temps de réponse) {{cours:Statistiques à deux variables}}, on trace un **nuage de points** et, s’il est « allongé », on cherche la **droite de régression** \(y = ax + b\) pour **prévoir**. Le coefficient de corrélation \(r\) dit si l’ajustement est bon (proche de 1 ou −1).`,
memo:R`- Moyenne : \(\bar{x} = \dfrac{1}{N}\sum n_i x_i\)
- Variance : \(V = \dfrac{1}{N}\sum n_i (x_i - \bar{x})^2\), écart type \(\sigma = \sqrt{V}\)
- Médiane : valeur du milieu de la série **rangée** ; écart interquartile \(Q_3 - Q_1\)
- Covariance : \(\text{cov}(x, y) = \dfrac{1}{N}\sum (x_i - \bar{x})(y_i - \bar{y})\)
- Droite des moindres carrés : \(a = \dfrac{\text{cov}(x, y)}{V(x)}\), \(b = \bar{y} - a\bar{x}\) (elle passe par le point moyen \(G(\bar{x} ; \bar{y})\))
- Corrélation : \(r = \dfrac{\text{cov}(x, y)}{\sigma_x \sigma_y}\), ajustement affine justifié si \(|r|\) est proche de 1 (souvent \(|r| > 0{,}9\))`,
pieges:R`!! Range la série **avant** de chercher la médiane.
!! Une forte corrélation ne prouve **pas** une causalité.
!! Ne pas extrapoler loin des données mesurées.`}
],
ex:[
[1,'Lancer et tirage','Un mot de passe de 4 chiffres (0 à 9) est choisi au hasard.',R`1. Combien de mots de passe possibles ? 2. Probabilité de deviner le bon en un essai ? 3. Probabilité qu’il commence par 0 ?`,R`Chaque chiffre a 10 possibilités ; les choix se multiplient.`,R`\(10^4\) combinaisons.`,R`1. \(10 \times 10 \times 10 \times 10 = 10^4 = \) **10 000**.
2. \(P = \dfrac{1}{10\,000} = \) **0,0001**.
3. Le premier chiffre est 0 dans 1 cas sur 10 : \(P = \) **0,1**.`,1],
[2,'Arbre : détection d’intrusion','Un IDS analyse des connexions : 2 % sont malveillantes. Il détecte 95 % des connexions malveillantes mais signale aussi à tort 3 % des connexions normales.',R`1. Construire l’arbre. 2. Probabilité qu’une connexion déclenche une alerte. 3. Sachant qu’il y a une alerte, probabilité que la connexion soit vraiment malveillante.`,R`Première branche : malveillante ou non ; seconde : alerte ou non. Puis probabilités totales et formule de \(P_A(M)\).`,R`\(P(A) = 0{,}02 \times 0{,}95 + 0{,}98 \times 0{,}03\).`,R`1. M (0,02) → A (0,95) / non-A (0,05) ; non-M (0,98) → A (0,03) / non-A (0,97).
2. \(P(A) = 0{,}02 \times 0{,}95 + 0{,}98 \times 0{,}03 = 0{,}019 + 0{,}0294 = \) **0,0484**.
3. \(P_A(M) = \dfrac{0{,}019}{0{,}0484} \approx\) **0,393** : seulement 39 % des alertes sont de vraies attaques ! Avec peu d’attaques, les **faux positifs** dominent.`,3],
[2,'Loi binomiale : paquets perdus',R`Sur un lien radio, chaque paquet est perdu avec une probabilité de 0,05, indépendamment des autres. On envoie 20 paquets. \(X\) = nombre de paquets perdus.`,R`1. Quelle loi suit \(X\) ? 2. Calculer \(P(X = 0)\) et \(P(X \geq 1)\). 3. Nombre moyen de paquets perdus ?`,R`20 essais identiques indépendants, succès = « perdu ».`,R`\(P(X = 0) = 0{,}95^{20}\).`,R`1. \(X\) suit la loi binomiale \(\mathcal{B}(20 ; 0{,}05)\).
2. \(P(X = 0) = 0{,}95^{20} \approx\) **0,358** ; \(P(X \geq 1) = 1 - 0{,}358 = \) **0,642**.
3. \(E(X) = 20 \times 0{,}05 = \) **1 paquet** en moyenne.`,3],
[1,'Moyenne et médiane de latences','Latences mesurées (ms) : 12, 15, 11, 14, 90, 13, 12.',R`Calculer la moyenne et la médiane. Laquelle résume le mieux la série ? Pourquoi ?`,R`Range la série pour la médiane.`,R`Série rangée : 11, 12, 12, 13, 14, 15, 90.`,R`- Moyenne : \(\dfrac{12 + 15 + 11 + 14 + 90 + 13 + 12}{7} = \dfrac{167}{7} \approx\) **23,9 ms**.
- Série rangée : 11, 12, 12, **13**, 14, 15, 90 → médiane **13 ms**.
La **médiane** résume mieux : la valeur 90 ms (un pic isolé) tire la moyenne vers le haut.`,2],
[2,'Écart type','Débits relevés (Mbit/s) : 90, 95, 100, 105, 110.',R`Calculer la moyenne, la variance et l’écart type.`,R`Moyenne, puis moyenne des carrés des écarts.`,R`Écarts : −10, −5, 0, 5, 10.`,R`\(\bar{x} = 100\). Écarts au carré : 100, 25, 0, 25, 100 → \(V = \dfrac{250}{5} = 50\).
\(\sigma = \sqrt{50} \approx\) **7,07 Mbit/s**.`,2],
[3,'Régression : prévoir le temps de réponse',R`Charge d’un serveur \(x\) (requêtes/s) et temps de réponse \(y\) (ms) : (100 ; 20), (200 ; 26), (300 ; 31), (400 ; 37), (500 ; 41).`,R`1. Calculer le point moyen. 2. Déterminer la droite de régression de \(y\) en \(x\) (coefficients arrondis à \(10^{-3}\)). 3. Estimer le temps de réponse pour 650 requêtes/s.`,R`Calcule \(\bar{x}\), \(\bar{y}\), puis cov(x, y) et V(x).`,R`\(\bar{x} = 300\), \(\bar{y} = 31\) ; \(V(x) = 20\,000\) ; \(\text{cov} = 1\,060\).`,R`1. \(G(300 ; 31)\).
2. Écarts \(x_i - \bar{x}\) : −200, −100, 0, 100, 200 ; \(y_i - \bar{y}\) : −11, −5, 0, 6, 10.
\(\text{cov} = \dfrac{2\,200 + 500 + 0 + 600 + 2\,000}{5} = 1\,060\) ; \(V(x) = \dfrac{40\,000 + 10\,000 + 0 + 10\,000 + 40\,000}{5} = 20\,000\).
\(a = \dfrac{1\,060}{20\,000} = 0{,}053\) ; \(b = 31 - 0{,}053 \times 300 = 15{,}1\) → **\(y = 0{,}053x + 15{,}1\)**.
3. \(y(650) = 0{,}053 \times 650 + 15{,}1 \approx\) **49,5 ms** (extrapolation prudente : on sort un peu des mesures).`,3]
],
});
REV.ep('m-mat',{ep:'u3',name:'Calcul matriciel',abbr:'MAT',color:'#b7d36a',icon:'grid',cov:'cours',
desc:'Matrices, somme, produit par un réel, produit de matrices, puissance, inverse, systèmes linéaires, matrice d’adjacence d’un réseau. Tes cours : « Matrices ».',
fiche:[
{h:'Opérations sur les matrices',cov:'cours',
simple:R`Une **matrice** est un **tableau de nombres** {{cours:Matrices}}. En réseau, la **matrice d’adjacence** d’un graphe met un 1 à la ligne \(i\), colonne \(j\) quand le routeur \(i\) est relié au routeur \(j\). Ses **puissances** comptent les chemins : le coefficient \((i, j)\) de \(M^2\) = nombre de chemins de longueur 2 entre \(i\) et \(j\).
Le **produit** \(AB\) se calcule « **ligne de A × colonne de B** » : on multiplie terme à terme et on additionne. Il n’est possible que si le nombre de **colonnes de A** = nombre de **lignes de B**.`,
exam:R`- Calculer une somme, un produit, une puissance (calculatrice autorisée pour les grosses matrices).
- Vérifier qu’une matrice est l’**inverse** d’une autre : \(AB = I\).
- Résoudre un **système** \(AX = Y\) par \(X = A^{-1}Y\).
- Interpréter \(M^n\) dans un **graphe** (chemins, accessibilité).`,
memo:R`- Produit : \((AB)_{i,j} = \sum_k a_{i,k}\,b_{k,j}\)
\[\begin{pmatrix}a & b\\ c & d\end{pmatrix}\begin{pmatrix}e & f\\ g & h\end{pmatrix} = \begin{pmatrix}ae + bg & af + bh\\ ce + dg & cf + dh\end{pmatrix}\]
- Identité : \(I_2 = \begin{pmatrix}1 & 0\\ 0 & 1\end{pmatrix}\), \(AI = IA = A\).
- Inverse \(2 \times 2\) : si \(\det A = ad - bc \ne 0\), \(A^{-1} = \dfrac{1}{ad - bc}\begin{pmatrix}d & -b\\ -c & a\end{pmatrix}\).
- Transposée : on échange lignes et colonnes.`,
pieges:R`!! En général \(AB \ne BA\) : l’ordre du produit compte.
!! Un produit \((2 \times 3) \times (2 \times 3)\) est **impossible** (3 colonnes ≠ 2 lignes).
!! Si \(\det A = 0\), \(A\) n’a **pas** d’inverse.`}
],
ex:[
[1,'Somme et produit par un réel',R`\(A = \begin{pmatrix}1 & 2\\ 0 & -1\end{pmatrix}\), \(B = \begin{pmatrix}3 & 0\\ 2 & 4\end{pmatrix}\).`,R`Calculer \(A + B\) et \(2A - B\).`,R`Opérations case par case.`,R`\(2A = \begin{pmatrix}2 & 4\\ 0 & -2\end{pmatrix}\).`,R`\(A + B = \begin{pmatrix}4 & 2\\ 2 & 3\end{pmatrix}\) ; \(2A - B = \begin{pmatrix}2 - 3 & 4 - 0\\ 0 - 2 & -2 - 4\end{pmatrix} = \begin{pmatrix}-1 & 4\\ -2 & -6\end{pmatrix}\).`,1],
[2,'Produit de matrices',R`\(A = \begin{pmatrix}1 & 2\\ 3 & 4\end{pmatrix}\), \(B = \begin{pmatrix}0 & 1\\ 1 & 0\end{pmatrix}\).`,R`Calculer \(AB\) et \(BA\). Que constate-t-on ?`,R`Ligne de la première × colonne de la seconde.`,R`\((AB)_{1,1} = 1 \times 0 + 2 \times 1 = 2\).`,R`\(AB = \begin{pmatrix}2 & 1\\ 4 & 3\end{pmatrix}\) (les colonnes de \(A\) sont échangées) ; \(BA = \begin{pmatrix}3 & 4\\ 1 & 2\end{pmatrix}\) (les lignes sont échangées).
\(AB \ne BA\) : le produit de matrices **n’est pas commutatif**.`,2],
[2,'Inverse et système','Un technicien achète des câbles : 2 câbles cat. 6 et 1 câble fibre coûtent 26 € ; 1 câble cat. 6 et 3 câbles fibre coûtent 48 €.',R`1. Écrire le système sous forme \(AX = Y\). 2. Calculer \(A^{-1}\). 3. En déduire le prix de chaque câble.`,R`\(X\) = (prix cat. 6 ; prix fibre). Utilise la formule de l’inverse \(2 \times 2\).`,R`\(\det A = 2 \times 3 - 1 \times 1 = 5\).`,R`1. \(\begin{pmatrix}2 & 1\\ 1 & 3\end{pmatrix}\begin{pmatrix}x\\ y\end{pmatrix} = \begin{pmatrix}26\\ 48\end{pmatrix}\).
2. \(\det A = 6 - 1 = 5\), \(A^{-1} = \dfrac{1}{5}\begin{pmatrix}3 & -1\\ -1 & 2\end{pmatrix}\).
3. \(X = A^{-1}Y = \dfrac{1}{5}\begin{pmatrix}3 \times 26 - 48\\ -26 + 2 \times 48\end{pmatrix} = \dfrac{1}{5}\begin{pmatrix}30\\ 70\end{pmatrix} = \begin{pmatrix}6\\ 14\end{pmatrix}\).
Câble cat. 6 : **6 €**, câble fibre : **14 €**.`,3],
[3,'Graphe d’un réseau de routeurs','Quatre routeurs A, B, C, D : A–B, A–C, B–C, C–D sont reliés directement (liens bidirectionnels).',R`1. Écrire la matrice d’adjacence \(M\) (ordre A, B, C, D). 2. Calculer \(M^2\). 3. Combien de chemins de longueur 2 relient A à D ? Lesquels ?`,R`1 en (i, j) si i et j sont reliés. Pour \(M^{2}\) : ligne × colonne.`,R`Ligne de A : (0 1 1 0) ; colonne de D : (0 0 1 0).`,R`1. \(M = \begin{pmatrix}0 & 1 & 1 & 0\\ 1 & 0 & 1 & 0\\ 1 & 1 & 0 & 1\\ 0 & 0 & 1 & 0\end{pmatrix}\)
2. \(M^2 = \begin{pmatrix}2 & 1 & 1 & 1\\ 1 & 2 & 1 & 1\\ 1 & 1 & 3 & 0\\ 1 & 1 & 0 & 1\end{pmatrix}\)
3. \((M^2)_{A,D} = 0 \times 0 + 1 \times 0 + 1 \times 1 + 0 \times 0 = 1\) : **un seul** chemin de longueur 2, **A → C → D**. Le routeur C est un **point unique de défaillance** pour joindre D.`,3],
[2,'Puissance d’une matrice',R`\(A = \begin{pmatrix}1 & 1\\ 0 & 1\end{pmatrix}\).`,R`Calculer \(A^2\) et \(A^3\), puis conjecturer \(A^n\).`,R`Calcule \(A^2 = A \times A\), puis \(A^3 = A^2 \times A\).`,R`Le coefficient en haut à droite augmente de 1 à chaque fois.`,R`\(A^2 = \begin{pmatrix}1 & 2\\ 0 & 1\end{pmatrix}\), \(A^3 = \begin{pmatrix}1 & 3\\ 0 & 1\end{pmatrix}\). Conjecture : \(A^n = \begin{pmatrix}1 & n\\ 0 & 1\end{pmatrix}\).`,2],
[1,'Dimensions compatibles','\\(A\\) est une matrice \\(2 \\times 3\\), \\(B\\) une matrice \\(3 \\times 4\\), \\(C\\) une matrice \\(2 \\times 2\\).',R`Lesquels de ces produits existent : \(AB\), \(BA\), \(CA\), \(AC\) ? Donner la taille du résultat.`,R`Colonnes de la première = lignes de la seconde.`,R`\((2 \times 3)(3 \times 4)\) → \(2 \times 4\).`,R`- \(AB\) : 3 = 3 → **existe**, taille \(2 \times 4\).
- \(BA\) : 4 ≠ 2 → impossible.
- \(CA\) : 2 = 2 → **existe**, taille \(2 \times 3\).
- \(AC\) : 3 ≠ 2 → impossible.`,1]
],
});
/* ---------------- quiz U3 ---------------- */
REV.quiz.push(
['m-num',R`\(2^{10}\) vaut…`,['100','512','1 024','2 048'],2,R`\(2^{10} = 1\,024\) : c’est 1 kio.`],
['m-num','0x1F en décimal ?',['31','25','16','115'],0,R`\(1 \times 16 + 15 = 31\).`],
['m-num',R`\(\overline{a + b}\) est égal à…`,[R`\(\overline{a} + \overline{b}\)`,R`\(\overline{a} \cdot \overline{b}\)`,R`\(a \cdot b\)`,R`\(a \oplus b\)`],1,'De Morgan : le NON d’un OU devient un ET des NON.'],
['m-num','Combien de bits pour coder 1 000 valeurs ?',['8','9','10','11'],2,R`\(2^9 = 512 < 1\,000 \leq 2^{10} = 1\,024\).`],
['m-suites','Une suite géométrique de raison 1,05 modélise…',['une hausse de 5 % à chaque étape','une hausse de 1,05 à chaque étape','une baisse de 5 %','une hausse de 105 %'],0,'Multiplier par 1,05 = augmenter de 5 %.'],
['m-suites',R`\(u_0 = 4\), arithmétique de raison 3 : \(u_{10}\) = ?`,['30','34','37','43'],1,R`\(u_{10} = 4 + 10 \times 3 = 34\).`],
['m-suites',R`Si \(0 < q < 1\), \(q^n\) tend vers…`,[R`\(+\infty\)`,'1','0','q'],2,'Multiplier sans cesse par un nombre plus petit que 1 fait tendre vers 0.'],
['m-fonc',R`\(\ln(ab)\) = ?`,[R`\(\ln a \times \ln b\)`,R`\(\ln a + \ln b\)`,R`\(\ln(a + b)\)`,R`\(a\ln b\)`],1,'Le logarithme transforme les produits en sommes.'],
['m-fonc',R`\(e^{x} = -2\) a pour solution…`,[R`\(\ln 2\)`,R`\(-\ln 2\)`,R`\(\ln(-2)\)`,'aucune solution'],3,'Une exponentielle est toujours strictement positive.'],
['m-fonc',R`\(u(t) = 5\sin(100\pi t)\) : la fréquence vaut…`,['100 Hz','50 Hz','314 Hz','5 Hz'],1,R`\(f = \omega / (2\pi) = 100\pi / 2\pi = 50\) Hz.`],
['m-deriv',R`\(e^{-3x}\) : sa dérivée est…`,[R`\(e^{-3x}\)`,R`\(-3e^{-3x}\)`,R`\(-3xe^{-3x-1}\)`,R`\(3e^{-3x}\)`],1,R`\((e^{u})' = u'e^{u}\) avec \(u' = -3\).`],
['m-deriv',R`\((uv)'\) = ?`,[R`\(u'v'\)`,R`\(u'v + uv'\)`,R`\(u'v - uv'\)`,R`\(\dfrac{u'}{v'}\)`],1,'Formule du produit.'],
['m-deriv',R`Si \(f' > 0\) sur un intervalle, \(f\) y est…`,['croissante','décroissante','constante','nulle'],0,'Dérivée positive → fonction croissante.'],
['m-integ',R`Une primitive de \(x^3\) est…`,[R`\(3x^2\)`,R`\(\dfrac{x^4}{4}\)`,R`\(x^4\)`,R`\(\dfrac{x^3}{3}\)`],1,'On ajoute 1 à l’exposant et on divise par le nouvel exposant.'],
['m-integ','Valeur efficace d’un sinus d’amplitude 10 V ?',['10 V','5 V','7,07 V','0 V'],2,R`\(U_{eff} = U_{max}/\sqrt{2} \approx 7{,}07\) V.`],
['m-integ',R`\(\int_0^1 2x\,dx\) = ?`,['1','2','0,5','0'],0,R`\(\Big[x^2\Big]_0^1 = 1\).`],
['m-cplx',R`\(j^2\) vaut…`,['1','−1','j','−j'],1,R`Par définition, \(j^2 = -1\).`],
['m-cplx',R`Le module de \(3 + 4j\) est…`,['7','5','25','1'],1,R`\(\sqrt{9 + 16} = 5\).`],
['m-cplx','L’impédance d’un condensateur est…',[R`\(jC\omega\)`,R`\(\dfrac{1}{jC\omega}\)`,R`\(C\omega\)`,R`\(jL\omega\)`],1,R`\(Z_C = \dfrac{1}{jC\omega} = -\dfrac{j}{C\omega}\).`],
['m-proba',R`\(P(\overline{A})\) = ?`,[R`\(P(A)\)`,R`\(1 - P(A)\)`,R`\(\dfrac{1}{P(A)}\)`,'0'],1,'Événement contraire.'],
['m-proba',R`A et B indépendants : \(P(A \cap B)\) = ?`,[R`\(P(A) + P(B)\)`,R`\(P(A) \times P(B)\)`,'0',R`\(P_A(B) + P(A)\)`],1,'Définition de l’indépendance.'],
['m-proba','La médiane d’une série…',['est toujours égale à la moyenne','est sensible aux valeurs extrêmes','partage la série rangée en deux moitiés','est l’écart type'],2,'Moitié des valeurs en dessous, moitié au-dessus.'],
['m-mat','Le produit de matrices est…',['toujours commutatif','en général non commutatif','impossible pour des matrices carrées','une addition case par case'],1,R`En général \(AB \ne BA\).`],
['m-mat','Une matrice \\(2 \\times 2\\) est inversible si…',['son déterminant est nul','son déterminant n’est pas nul','elle est symétrique','elle contient un 1'],1,R`\(A^{-1}\) existe si et seulement si \(\det A \ne 0\).`]
);
/* ---------------- flashcards U3 ---------------- */
REV.flash.push(
['m-num','Lois de De Morgan',R`\(\overline{a \cdot b} = \overline{a} + \overline{b}\) et \(\overline{a + b} = \overline{a} \cdot \overline{b}\)`],
['m-num','Ordre des colonnes d’un tableau de Karnaugh (2 variables)','00, 01, **11**, 10 (code de Gray)'],
['m-num','Nombre d’hôtes d’un réseau /n',R`\(2^{32-n} - 2\)`],
['m-suites','Formule explicite d’une suite arithmétique / géométrique',R`\(u_n = u_0 + nr\) ; \(u_n = u_0 \times q^n\)`],
['m-suites','Somme des termes d’une suite géométrique',R`\(\text{premier} \times \dfrac{1 - q^{\text{nb de termes}}}{1 - q}\)`],
['m-suites',R`Somme \(1 + 2 + … + n\)`,R`\(\dfrac{n(n+1)}{2}\)`],
['m-fonc',R`Résoudre \(e^{x} = k\) (k > 0)`,R`\(x = \ln k\)`],
['m-fonc','Propriétés de ln',R`\(\ln(ab) = \ln a + \ln b\), \(\ln\dfrac{a}{b} = \ln a - \ln b\), \(\ln(a^n) = n\ln a\)`],
['m-fonc','Charge d’un condensateur',R`\(u_C = E(1 - e^{-t/\tau})\) : 63 % à \(t = \tau\), 99 % à \(t = 5\tau\)`],
['m-deriv','Dérivée d’un quotient',R`\(\left(\dfrac{u}{v}\right)' = \dfrac{u'v - uv'}{v^2}\)`],
['m-deriv','Équation de la tangente en a',R`\(y = f'(a)(x - a) + f(a)\)`],
['m-deriv',R`Dérivée de \(\sin(\omega t)\)`,R`\(\omega\cos(\omega t)\)`],
['m-integ','Intégrale avec une primitive F',R`\(\int_a^b f(x)\,dx = F(b) - F(a)\)`],
['m-integ','Valeur moyenne sur [a ; b]',R`\(\mu = \dfrac{1}{b - a}\int_a^b f(x)\,dx\)`],
['m-integ','Valeur efficace',R`\(U_{eff} = \sqrt{\dfrac{1}{T}\int_0^T u^2\,dt}\) ; sinus : \(\dfrac{U_{max}}{\sqrt{2}}\)`],
['m-cplx',R`Module et argument de \(a + jb\)`,R`\(|z| = \sqrt{a^2 + b^2}\) ; \(\cos\theta = \dfrac{a}{|z|}\), \(\sin\theta = \dfrac{b}{|z|}\)`],
['m-cplx','Forme algébrique d’un quotient','Multiplier haut et bas par le **conjugué** du dénominateur'],
['m-cplx','Impédances R, L, C',R`\(Z_R = R\), \(Z_L = jL\omega\), \(Z_C = \dfrac{1}{jC\omega}\)`],
['m-proba','Probabilité conditionnelle',R`\(P_A(B) = \dfrac{P(A \cap B)}{P(A)}\)`],
['m-proba',R`Loi binomiale \(\mathcal{B}(n ; p)\)`,R`\(P(X = k) = \binom{n}{k}p^k(1 - p)^{n-k}\), \(E(X) = np\)`],
['m-proba','Droite des moindres carrés',R`\(a = \dfrac{\text{cov}(x, y)}{V(x)}\), \(b = \bar{y} - a\bar{x}\)`],
['m-mat','Inverse d’une matrice \\(2 \\times 2\\)',R`\(\dfrac{1}{ad - bc}\begin{pmatrix}d & -b\\ -c & a\end{pmatrix}\) si \(ad - bc \ne 0\)`],
['m-mat',R`Que compte \(M^2\) pour une matrice d’adjacence ?`,'Le nombre de chemins de longueur 2 entre deux sommets']
);
