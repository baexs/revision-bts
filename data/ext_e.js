/* ===================== COMPLÉMENTS RÉFÉRENTIEL (lot E) : physique, protocoles, cadre cyber, gestion de projet ===================== */
(function(){
function fiche(id,chaps,desc){var t=REV.themes[id];if(!t)return;t.fiche=(t.fiche||[]).concat(chaps);if(desc)t.desc+=' '+desc;}
function docs(id,d){var t=REV.themes[id];if(t)t.docs=Object.assign(t.docs||{},d);}

/* ============================ PHYSIQUE ============================ */
fiche('phys',[
{h:'Diviseur de tension et lois de Kirchhoff',cov:'hors',
simple:R`{{hors}}
L’électricité, c’est **de l’eau dans des tuyaux** : la **tension** (V) est la **pression**, le **courant** (A) est le **débit**, une **résistance** est un **tuyau étroit**.
- **Loi d’Ohm** : \(U = R \times I\) (plus le tuyau est étroit, plus il faut de pression pour le même débit).
- **Loi des nœuds** : à un carrefour de tuyaux, **ce qui entre = ce qui sort** (Σ courants entrants = Σ courants sortants).
- **Loi des mailles** : en faisant **le tour d’une boucle**, la somme des tensions (comptées avec leur sens) vaut **0** — comme une balade en montagne qui revient au point de départ : tout ce qu’on a monté, on l’a redescendu.
Le **diviseur de tension**, c’est **deux résistances en série** : la tension se **partage** entre elles **en proportion** de leurs valeurs. On récupère une **fraction** de la tension d’entrée, par exemple pour ramener **12 V** d’une batterie sous les **3,3 V** qu’accepte l’entrée analogique d’un ESP32, ou pour lire un **capteur résistif** (thermistance, photorésistance, potentiomètre).`,
exam:R`- « **Calculer la tension de sortie** » d’un diviseur ou « **choisir R1 et R2** » pour adapter une tension à un CAN (ADC).
- « **Calculer le courant** et la **puissance** dissipée » \((P = U \times I = R \times I^{2})\).
- « **Appliquer les lois des nœuds et des mailles** » pour trouver une tension ou un courant inconnu.
- « **Retrouver la grandeur mesurée** » à partir de la valeur numérique du CAN (lien avec la fiche CAN).`,
memo:R`| Loi | Formule |
|---|---|
| Ohm | **\(U = R \times I\)** |
| Puissance | **\(P = U \times I = R \times I^{2} = U^{2} / R\)** |
| Nœuds | **Σ I entrants = Σ I sortants** |
| Mailles | **Σ U = 0** sur une boucle (en respectant les sens) |
| Résistances en série | **Req = R1 + R2** |
| Résistances en parallèle | **Req = R1 × R2 / (R1 + R2)** (deux résistances) |
| Diviseur de tension (à vide) | **\(V_s = V_e \times \dfrac{R_2}{R_1 + R_2}\)** (\(V_s\) prise aux bornes de \(R_2\)) |
| Courant dans le diviseur | **I = Ve / (R1 + R2)** |
~~~text
Ve ──[ R1 ]──┬── Vs  (vers l'entrée du CAN)
             │
           [ R2 ]
             │
GND ─────────┴──
~~~
- Pour remonter à la tension mesurée : **\(V_e = V_s \times \dfrac{R_1 + R_2}{R_2}\)**.
- Choix des valeurs : quelques **kΩ à 100 kΩ** (courant faible, mais pas trop grand devant l’impédance d’entrée du CAN).`,
pieges:R`!! Vs se prend aux bornes de **R2** (celle reliée à la masse) : inverser R1 et R2 donne le **complément**.
!! La formule n’est valable **qu’à vide** : si on branche une charge qui consomme (résistance comparable à R2), Vs **baisse** (R2 devient R2 ∥ Rcharge).
!! Un diviseur **n’est pas une alimentation** : on ne s’en sert pas pour alimenter un module en 3,3 V.
!! Prévoir la tension **maximale** (batterie 12 V chargée = **14,4 V**) et pas seulement la nominale.`},
{h:'Capteurs : étendue, sensibilité, linéarité, temps de réponse',cov:'part',
simple:R`Un **capteur**, c’est **un traducteur** : il transforme une grandeur physique (température, pression…) en **signal** utilisable (tension, courant, valeur numérique). Pour le choisir, on regarde sa **fiche d’identité** :
- **Étendue de mesure (EM)** = de combien à combien il mesure (−40 à +85 °C → EM = 125 °C). C’est la **taille de la règle**.
- **Sensibilité** = de combien la sortie **bouge** quand la grandeur bouge de 1 (10 mV/°C). C’est la **pente** de la courbe.
- **Résolution** = le **plus petit changement** qu’on peut voir (0,1 °C). Ce sont les **graduations de la règle**.
- **Précision / exactitude** = l’**écart** possible avec la vraie valeur (± 0,5 °C). Une règle très finement graduée peut être **fausse** !
- **Linéarité** = la courbe est-elle une **droite** ? On donne l’**écart maximal** à la droite idéale, souvent **en % de l’EM**.
- **Temps de réponse** = le temps pour **suivre un changement** brusque. Une sonde dans de l’eau chaude ne monte pas d’un coup : elle atteint **63 %** du saut en **τ** (constante de temps), **95 %** en **3τ**.`,
exam:R`- « **D’après la datasheet** (souvent **en anglais**), donner l’étendue, la sensibilité, la précision… »
- « **Calculer la tension / le courant** de sortie pour une valeur donnée » (ex : transmetteur **4-20 mA**).
- « **Calculer l’erreur de linéarité** en % de l’EM ».
- « **Le capteur est-il assez rapide ?** » (temps de réponse comparé à la période de mesure).
- « **Choisir entre deux capteurs** » en justifiant avec ces critères.`,
memo:R`| Caractéristique | Formule / unité | Exemple |
|---|---|---|
| Étendue de mesure | \(EM = \text{max} - \text{min}\) | 0 à 10 bar → 10 bar |
| Sensibilité | S = Δsortie / Δgrandeur | 16 mA / 10 bar = 1,6 mA/bar |
| Linéarité | écart max à la droite / sortie pleine échelle × 100 | \(0{,}1 \,\text{mA} / 16 \,\text{mA} = 0{,}625 \,\%\) EM |
| Résolution | plus petit écart détectable | 0,1 °C |
| Temps de réponse (1ᵉʳ ordre) | 63 % en τ ; 95 % en 3τ ; 99 % en ≈ 4,6τ | τ = 10 s → t95 = 30 s |
- Réponse à un saut (1ᵉʳ ordre) : **x(t) = x0 + Δx × \((1 - e^{-t/\tau})\)**.
- Transmetteur 4-20 mA : **I = 4 + 16 × (X − Xmin) / EM** ; inversement **X = Xmin + EM × (I − 4) / 16**.
- Capteur **actif** (produit lui-même un signal : thermocouple, piézo) / **passif** (doit être alimenté : thermistance, jauge). Sortie **analogique**, **numérique** (I2C, SPI, 1-Wire) ou **TOR** (tout ou rien).`,
pieges:R`!! Confondre **résolution** et **précision** : un affichage de 21,37 °C peut être faux de plusieurs dixièmes : beaucoup de chiffres n’est pas une garantie d’exactitude.
!! La **sensibilité** a une **unité** (mV/°C, mA/bar) : ne jamais l’oublier.
!! Le temps de réponse « à 63 % » (τ) n’est **pas** le temps pour atteindre la valeur finale (≈ 5τ).
!! Dans une datasheet, **typ.** n’est pas une garantie : pour dimensionner, prendre **min.** ou **max.**`},
{h:'Chaîne d’information, chaîne d’action, boucle fermée',cov:'hors',
simple:R`{{hors}}
Un système automatisé, c’est **un corps humain** :
- la **chaîne d’information** = **les sens et le cerveau** : **acquérir** (capteurs) → **traiter** (microcontrôleur, automate) → **communiquer** (afficheur, réseau) ;
- la **chaîne d’action** (ou d’énergie) = **les muscles** : **alimenter** (secteur, batterie) → **distribuer** (pré-actionneur : relais, contacteur, transistor, variateur) → **convertir** (actionneur : moteur, résistance chauffante, vérin) → **transmettre** (réducteur, courroie) → **agir** sur la matière (effecteur : pince, roue, vanne).
**Boucle ouverte** = on **commande sans regarder** le résultat (un grille-pain réglé sur « 3 »). **Boucle fermée** = on **mesure** le résultat et on **corrige** (un four avec thermostat).
En boucle fermée : la **consigne** (ce qu’on veut : 20 °C) est comparée à la **mesure** (ce qu’on a : 18 °C) ; la différence est l’**erreur** ε = consigne − mesure ; le **correcteur** calcule la **commande** à partir de l’erreur.
- **Régulation** = consigne **fixe**, il faut résister aux **perturbations** (porte ouverte) : chauffage.
- **Asservissement** = consigne **qui change**, il faut la **suivre** : servomoteur qui suit une position.`,
exam:R`- « **Compléter le schéma-bloc** » (consigne, comparateur, correcteur, pré-actionneur, actionneur, système, capteur).
- « **Classer les composants** » dans la chaîne d’information ou d’action.
- « **Boucle ouverte ou fermée ?** » et justifier.
- « **Calculer la commande** d’un correcteur proportionnel » ; « **expliquer l’erreur statique** ».
- « **Compléter le code** d’une régulation tout-ou-rien avec hystérésis ».`,
memo:R`~~~text
consigne ──►(+)── ε ──► Correcteur ──► Pré-actionneur ──► Actionneur ──► Système ──┬──► grandeur réglée
             ▲(−)                      (relais, variateur)  (moteur, résistance)   │       ▲ perturbations
             └────────────── mesure ◄── Capteur ◄──────────────────────────────────┘
~~~
| Correcteur | Loi de commande | Effet |
|---|---|---|
| Tout ou rien (TOR) + hystérésis | marche si mesure < consigne − h ; arrêt si mesure > consigne + h | simple, oscille autour de la consigne |
| Proportionnel (P) | commande = **Kp × ε** | plus rapide si Kp ↑, mais **erreur statique** ; trop grand → oscillations |
| Intégral (I) | ajoute Ki × Σε | **annule l’erreur statique**, plus lent |
| Dérivé (D) | ajoute Kd × Δε | anticipe, amortit |
| Performance | Ce qu’on regarde |
|---|---|
| Stabilité | le système finit-il par se stabiliser (pas d’oscillations qui grandissent) ? |
| Précision | **erreur statique** = écart restant une fois stabilisé |
| Rapidité | **temps de réponse à 5 %** |
| Amortissement | **dépassement** de la consigne (en %) |`,
pieges:R`!! L’erreur se calcule **consigne − mesure** (pas l’inverse).
!! Le **pré-actionneur** (relais, variateur) **distribue** l’énergie, l’**actionneur** (moteur) la **convertit** : ne pas les confondre.
!! Un correcteur P seul laisse presque toujours une **erreur statique** ; augmenter Kp la réduit mais rend le système **oscillant**.
!! Sans **hystérésis**, un thermostat TOR commute des dizaines de fois par minute autour de la consigne (usure du relais).`},
{h:'Filtrage numérique : moyenne glissante',cov:'hors',
simple:R`{{hors}}
Une mesure de capteur est souvent **tremblotante** (bruit). Pour la **lisser**, on fait comme un prof qui ne juge pas un élève sur **une seule note** mais sur la **moyenne de ses dernières notes** : une mauvaise note isolée pèse moins.
La **moyenne glissante** (ou mobile) sur **N** valeurs : à chaque nouvelle mesure, on fait la moyenne des **N dernières** ; la fenêtre **glisse** d’un cran.
- **N grand** → courbe **très lisse**, mais **en retard** sur la réalité (réagit lentement).
- **N petit** → **réagit vite**, mais **lisse peu**.
C’est un **filtre passe-bas** : il laisse passer les variations **lentes** (la vraie tendance) et atténue les variations **rapides** (le bruit).
Un **pic aberrant** (mesure fausse) décale quand même la moyenne : pour l’éliminer, la **médiane glissante** est meilleure.`,
exam:R`- « **Calculer à la main** les sorties d’une moyenne glissante » sur une suite de mesures.
- « **Compléter le code** » (tableau circulaire, somme, division) en C++ ou Python.
- « **Choisir N** » : compromis lissage / retard (retard ≈ (N − 1) / 2 périodes d’échantillonnage).
- « **Comparer** » moyenne glissante, médiane, filtre exponentiel.`,
memo:R`- **y[n] = (x[n] + x[n−1] + … + x[n−N+1]) / N**
- Retard introduit ≈ **\((N - 1) / 2 \times T_e\)** (Te = période d’échantillonnage).
- Filtre **exponentiel** (une seule variable mémoire) : **\(y = \alpha \times x + (1 - \alpha) \times y_{\text{pr}}\)écédent**, 0 < α ≤ 1 (α petit = très lisse).
~~~cpp
const int N = 8;
float buf[N] = {0};
int idx = 0, nb = 0;
float somme = 0;

float filtrer(float x) {
    somme -= buf[idx];          // on retire la plus ancienne valeur
    buf[idx] = x;               // on range la nouvelle à sa place
    somme += x;
    idx = (idx + 1) % N;        // tableau circulaire
    if (nb < N) nb++;           // au démarrage, moins de N valeurs
    return somme / nb;
}
~~~
~~~py
from collections import deque
fenetre = deque(maxlen=5)       # garde automatiquement les 5 dernières valeurs

def filtrer(x):
    fenetre.append(x)
    return sum(fenetre) / len(fenetre)
~~~`,
pieges:R`!! Diviser par **N** dès le début alors que le tableau n’est pas encore rempli : les premières sorties sont **trop basses**.
!! Oublier le **modulo** ([[% N]]) : on écrit en dehors du tableau.
!! Croire qu’une moyenne supprime un pic aberrant : elle le **dilue** sur N sorties (la **médiane** le supprime).`}
],'Ajout : diviseur de tension et lois de Kirchhoff, caractéristiques des capteurs, chaîne d’action et boucle fermée, moyenne glissante.');

docs('phys',{
lm35en:['DT — Capteur de température LM35 : extrait de datasheet (en anglais)',R`**Features**
- Calibrated directly in **degrees Celsius**
- Linear **+10 mV/°C** scale factor
- **0.5 °C** ensured accuracy (at +25 °C)
- Rated for full **−55 °C to +150 °C** range (the **basic** single-supply configuration measures **+2 °C to +150 °C**; negative temperatures require a negative supply)
- Operates from **4 V to 30 V**
- Less than **60 µA** current drain; low self-heating, **0.08 °C** in still air
- Non-linearity only **±¼ °C** typical
**Output:** V_OUT = 10 mV/°C × T (°C), e.g. **250 mV at 25 °C**.`],
probeen:['DT — Sonde de température à thermistance « TP-100 » (en anglais)',R`**Probe type:** stainless steel tube, Ø 4 mm, NTC thermistor inside.
**Measurement range:** −20 °C to +105 °C
**Thermal time constant (τ):** **10 s** — time needed to reach **63.2 %** of a step change in temperature, measured in **stirred water**. In still air, τ is about **60 s**.
**Note:** the response time to **95 %** of a step change is approximately **3 τ**.`],
heaten:['DT — Régulateur de chauffe « HC-10 » : note d’application (en anglais)',R`The HC-10 uses a **proportional** control algorithm:
**output (%) = Kp × (setpoint − measured temperature)**, clamped between **0 %** and **100 %**.
- **Kp** is adjustable from 1 to 50 %/°C (default **10 %/°C**).
- A **high Kp** gives a **faster** response but may cause the temperature to **oscillate** around the setpoint.
- With proportional control **only**, the temperature **stabilizes slightly below** the setpoint: this **steady-state error** is needed to keep a non-zero heating output. Enabling the **integral** action removes it.`],
ntcen:['DT — Thermistance CTN 10 kΩ : extrait de datasheet (en anglais)',R`**Type:** NTC (Negative Temperature Coefficient) thermistor
**Resistance at 25 °C (R25):** **10 kΩ ± 1 %**
**B-value (25/85):** **3950 K ± 1 %**
**Operating range:** −40 °C to +125 °C
**Resistance–temperature relationship (Beta equation):**
\(\dfrac{1}{T} = \dfrac{1}{T_0} + \dfrac{1}{B}\ln\left(\dfrac{R}{R_0}\right)\)  with T and T0 in **kelvin**, T0 = 298.15 K, R0 = R25.
**Typical application:** the thermistor is used in a **voltage divider** with a fixed resistor of the same nominal value, connected to the input of an ADC.`]
});

REV.more('phys',[
[1,'Diviseur 5 V → 3,3 V','',R`Un capteur sort un signal logique de **0 / 5 V**, mais l’entrée de l’ESP32 n’accepte que **3,3 V** maximum. On utilise un diviseur : **R1 = 1,8 kΩ** (en haut), **R2 = 3,3 kΩ** (en bas, vers la masse).
a) Calculer la tension sur l’entrée de l’ESP32 quand le capteur sort 5 V. Est-ce acceptable ?
b) Calculer le courant dans le diviseur.
c) Que se passerait-il si on inversait R1 et R2 ?`,R`\(V_s = V_e \times \dfrac{R_2}{R_1 + R_2}\).`,R`R1 + R2 = 5,1 kΩ.`,R`a) \(V_s = 5 \times 3{,}3 / (1{,}8 + 3{,}3) = 5 \times 0{,}647\) = **3,24 V** ≤ 3,3 V → **acceptable**.
b) \(I = 5 / 5\,100\) = **0,98 mA**.
c) \(V_s = 5 \times 1{,}8 / 5{,}1\) = **1,76 V** : trop bas, l’ESP32 risque de ne pas lire un « 1 » logique (seuil haut ≈ 0,75 × 3,3 ≈ 2,5 V).`,2],
[1,'Lois des nœuds et des mailles','',R`Un générateur **E = 12 V** alimente **R1 = 100 Ω** en série avec l’ensemble **R2 = 200 Ω** en parallèle avec **R3 = 200 Ω**.
a) Calculer la résistance équivalente du circuit.
b) Calculer le courant I fourni par le générateur.
c) Calculer U1 (aux bornes de R1) et U23 (aux bornes de R2 et R3).
d) Calculer I2 et I3, puis vérifier la loi des nœuds et la loi des mailles.`,R`Commence par remplacer R2 ∥ R3 par une seule résistance.`,R`200 ∥ 200 = 100 Ω.`,R`a) R23 = \(200 \times 200 / 400 = 100 \,\Omega\) → Req = 100 + 100 = **200 Ω**.
b) \(I = 12 / 200\) = **60 mA**.
c) \(U_1 = 100 \times 0{,}06 = 6\,\text{V}\) ; \(U_{23} = 100 \times 0{,}06 = 6\,\text{V}\).
d) \(I_2 = I_3 = 6 / 200 = 0{,}030\,\text{A}\) = **30 mA**.
- Nœuds : 60 mA = 30 + 30 ✓
- Mailles : \(E - U_1 - U_{23} = 12 - 6 - 6 = 0\) ✓`,2],
[1,'Caractéristiques d’un transmetteur 4-20 mA','',R`Un transmetteur de pression mesure de **0 à 10 bar** et fournit **4 à 20 mA**.
a) Donner l’étendue de mesure et calculer la sensibilité.
b) Quelle pression correspond à **12 mA** ? Quel courant pour **2,5 bar** ?
c) Lors d’un essai, à 5 bar le transmetteur donne **12,1 mA**. Calculer l’erreur de linéarité en % de l’EM.
d) Pourquoi le signal commence-t-il à 4 mA et pas à 0 mA ?`,R`\(S = (20 - 4) / (10 - 0)\).`,R`\(I = 4 + 1{,}6 \times P\).`,R`a) EM = **10 bar** ; \(S = 16 \,\text{mA} / 10\) bar = **1,6 mA/bar**.
b) \(P = (12 - 4) / 1{,}6\) = **5 bar** ; \(I = 4 + 1{,}6 \times 2{,}5\) = **8 mA**.
c) Écart = 12,1 − 12 = 0,1 mA → \(0{,}1 / 1{,}6 = 0{,}0625\) bar → 0,0625 / 10 = **0,625 % de l’EM**.
d) 0 mA signifie alors forcément une **panne** (fil coupé, capteur hors tension) : on **distingue** « pression nulle » (4 mA) et « défaut » (< 3,8 mA environ). Le courant minimum sert aussi à **alimenter** le transmetteur 2 fils.`,2],
[1,'Chaîne d’information et chaîne d’action d’un portail','',R`Classer chaque élément d’un portail automatique dans la bonne fonction : **acquérir, traiter, communiquer, alimenter, distribuer, convertir, transmettre, agir**.
Moteur 24 V · carte à microcontrôleur · capteur de fin de course · réducteur à engrenages · relais de puissance · alimentation 230 V → 24 V · vantail du portail · récepteur radio de la télécommande · feu clignotant orange.`,R`Information : acquérir → traiter → communiquer. Action : alimenter → distribuer → convertir → transmettre → agir.`,R`Le relais « laisse passer ou non » l’énergie vers le moteur.`,R`| Fonction | Élément |
|---|---|
| Acquérir | capteur de fin de course, récepteur radio |
| Traiter | carte à microcontrôleur |
| Communiquer | feu clignotant orange (informe les personnes) |
| Alimenter | alimentation 230 V → 24 V |
| Distribuer | relais de puissance (pré-actionneur) |
| Convertir | moteur 24 V (énergie électrique → mécanique) |
| Transmettre | réducteur à engrenages |
| Agir | vantail du portail |`,2],
[2,'Mesurer une batterie 12 V avec un CAN 3,3 V','',R`On veut mesurer la tension d’une batterie au plomb **12 V** (jusqu’à **14,4 V** en charge) avec l’entrée analogique d’un ESP32 (**CAN 12 bits, 0 à 3,3 V**).
a) Calculer le rapport maximal R2 / (R1 + R2).
b) On choisit **R1 = 39 kΩ** et **R2 = 10 kΩ**. Vérifier et calculer le courant consommé à 14,4 V.
c) Le CAN renvoie **2 600**. Calculer la tension de la batterie.
d) Pourquoi ne pas prendre R1 = 39 Ω et R2 = 10 Ω ?`,R`Il faut Vs ≤ 3,3 V quand Ve = 14,4 V.`,R`\(V_s = N \times 3{,}3 / 4095\), puis \(V_e = V_s \times \dfrac{R_1 + R_2}{R_2}\).`,R`a) R2 / (R1 + R2) ≤ 3,3 / 14,4 = **0,229**.
b) 10 / 49 = **0,204** ≤ 0,229 ✓ → Vs max = \(14{,}4 \times 0{,}204\) = **2,94 V**. Courant : 14,4 / 49 000 ≈ **0,29 mA** (négligeable pour la batterie).
c) \(V_s = 2\,600 \times 3{,}3 / 4\,095\) = **2,095 V** → Vbat = \(2{,}095 \times 49 / 10\) = **10,27 V** (batterie très déchargée !).
d) Courant = 14,4 / 49 = **0,29 A** et puissance = \(14{,}4 \times 0{,}29\) ≈ **4,2 W** : la batterie se **viderait** dans le diviseur et les résistances **chaufferaient** (une résistance standard supporte 0,25 W).`,3],
[2,'Lire la datasheet du LM35 (doc en anglais)','@lm35en',R`À l’aide du document (en anglais) :
a) Donner l’étendue de mesure **en montage simple** (une seule alimentation) et la **sensibilité**.
b) Quelle tension sort le capteur à **37 °C** ? À la température maximale ?
c) Que signifient *accuracy* et *non-linearity* ? Donner leurs valeurs.
d) Le LM35 est relié à un CAN **12 bits / 3,3 V**. Calculer la résolution en °C. Est-ce la précision de la mesure ?
e) Peut-on l’alimenter directement avec le **3,3 V** de l’ESP32 ?`,R`*scale factor* = facteur d’échelle = sensibilité.`,R`\(q = 3{,}3 / 4096\) ; résolution = q / sensibilité.`,R`a) De **+2 °C à +150 °C** en montage simple (−55 à +150 °C avec une alimentation négative) ; sensibilité **10 mV/°C**.
b) 37 °C → **370 mV** ; 150 °C → **1,5 V**.
c) *Accuracy* = **précision (exactitude)** : **± 0,5 °C** à 25 °C. *Non-linearity* = **écart à la droite idéale** : **± 0,25 °C** typique.
d) \(q = 3{,}3 / 4\,096\) = **0,806 mV** → 0,806 / 10 = **0,08 °C**. Ce n’est **pas** la précision : la mesure reste juste à **± 0,5 °C** près (la résolution ne fait que voir de petites variations).
e) **Non** : il fonctionne de **4 V à 30 V** (« operates from 4 V to 30 V ») → l’alimenter en **5 V** ; sa sortie (≤ 1,5 V) reste compatible avec l’entrée 3,3 V.`,3],
[2,'Temps de réponse d’une sonde (doc en anglais)','@probeen',R`La sonde TP-100 passe brusquement d’un bain à **20 °C** à un bain d’eau agitée à **80 °C**.
a) Traduire la définition de *thermal time constant*.
b) Quelle température affiche-t-elle **10 s** puis **30 s** après le changement ?
c) Au bout de combien de temps atteint-elle **95 %** du saut ? Et **99 %** ?
d) Le procédé demande de détecter une montée de température en **moins de 20 s**, la sonde étant **dans l’air**. Conclure.`,R`\(x(t) = 20 + 60 \times (1 - e^{-t/\tau})\).`,R`\(e^{-1} \approx 0{,}368\) ; \(e^{-3} \approx 0{,}050\).`,R`a) Constante de temps thermique (τ) : **temps pour atteindre 63,2 %** d’un changement brusque de température, mesuré dans de l’**eau agitée**.
b) 10 s = τ → \(20 + 0{,}632 \times 60\) = **57,9 °C** ; 30 s = 3τ → \(20 + 0{,}950 \times 60\) = **77,0 °C**.
c) 95 % en **3τ = 30 s** ; 99 % en ≈ **4,6τ = 46 s**.
d) Dans l’air, **τ ≈ 60 s** → 95 % en **≈ 180 s** : la sonde est **beaucoup trop lente** pour 20 s. Il faut une sonde plus fine (τ plus petit) ou la placer dans le fluide.`,3],
[2,'Régulation tout-ou-rien avec hystérésis','',R`Un local technique doit rester à **20 °C**. Un ESP32 lit une sonde et commande un **relais** qui alimente un **radiateur** de 2 kW. On ajoute une **hystérésis de ± 0,5 °C**.
a) Identifier : consigne, mesure, erreur, correcteur, pré-actionneur, actionneur, perturbation possible.
b) Le système est-il en boucle ouverte ou fermée ? Justifier.
c) Compléter le code (C++ Arduino).
~~~cpp
const float CONSIGNE = 20.0, H = 0.5;
bool chauffe = false;
void loop() {
    float t = lireTemperature();
    if (__________) chauffe = true;
    else if (__________) chauffe = false;
    digitalWrite(RELAIS, chauffe ? HIGH : LOW);
    delay(1000);
}
~~~
d) Quel est l’intérêt de l’hystérésis ?`,R`On allume sous 19,5 °C, on éteint au-dessus de 20,5 °C.`,R`Entre les deux seuils, on ne change rien.`,R`a) Consigne **20 °C** ; mesure = **température lue** ; erreur ε = 20 − mesure ; correcteur = **programme TOR** de l’ESP32 ; pré-actionneur = **relais** ; actionneur = **radiateur** ; perturbation = porte ouverte, froid extérieur, chaleur des serveurs.
b) **Boucle fermée** : la température est **mesurée** et la commande dépend de cette mesure.
c)
~~~cpp
if (t < CONSIGNE - H) chauffe = true;
else if (t > CONSIGNE + H) chauffe = false;
~~~
d) Entre 19,5 et 20,5 °C, l’état **ne change pas** : le relais ne **claque pas** en permanence autour de 20 °C (usure, parasites). En contrepartie, la température **oscille** d’environ ± 0,5 °C.`,3],
[2,'Moyenne glissante à la main','',R`Un capteur renvoie successivement : **20 · 21 · 35 · 22 · 21 · 20** (°C). La valeur 35 est un **parasite**.
a) Calculer les sorties d’une **moyenne glissante sur N = 3** (à partir de la 3ᵉ mesure).
b) Calculer les sorties d’une **médiane glissante sur 3**.
c) Conclure : quel filtre choisir contre les parasites isolés ? Quel est l’inconvénient de prendre N = 50 ?`,R`Moyenne de (x1, x2, x3), puis (x2, x3, x4)…`,R`Médiane de 3 valeurs = celle du milieu une fois triées.`,R`a) (20 + 21 + 35) / 3 = **25,3** · (21 + 35 + 22) / 3 = **26,0** · (35 + 22 + 21) / 3 = **26,0** · (22 + 21 + 20) / 3 = **21,0**. Le parasite **pollue 3 sorties**.
b) méd(20, 21, 35) = **21** · méd(21, 35, 22) = **22** · méd(35, 22, 21) = **22** · méd(22, 21, 20) = **21** → le parasite a **disparu**.
c) Contre les pics isolés : la **médiane**. Avec N = 50, la moyenne est très lisse mais très **en retard** : ≈ 24,5 périodes de retard, une vraie montée de température serait vue tardivement.`,3],
[3,'Correcteur proportionnel (doc en anglais)','@heaten',R`Une étuve doit être maintenue à **60 °C** avec le régulateur HC-10 (Kp par défaut).
a) Traduire *setpoint*, *clamped*, *steady-state error*.
b) Calculer la commande (%) quand la mesure vaut **52 °C**, puis **58 °C**, puis **65 °C**.
c) Pour compenser les pertes de l’étuve à l’équilibre, il faut **30 %** de puissance. À quelle température l’étuve se stabilise-t-elle ? Quelle est l’erreur statique ?
d) On passe Kp à **20 %/°C**. Nouvelle température d’équilibre ? Quel risque d’après le document ?
e) Que propose le document pour supprimer complètement l’erreur ?`,R`commande = Kp × (consigne − mesure), limitée entre 0 et 100 %.`,R`À l’équilibre : Kp × ε = 30 %.`,R`a) *setpoint* = **consigne** ; *clamped* = **limité / écrêté** (entre 0 et 100 %) ; *steady-state error* = **erreur statique**.
b) ε = 8 → \(10 \times 8\) = **80 %** ; ε = 2 → **20 %** ; ε = −5 → −50 % **limité à 0 %** (chauffe coupée).
c) 10 × ε = 30 → ε = **3 °C** → l’étuve se stabilise à **57 °C** ; erreur statique = **3 °C**.
d) 20 × ε = 30 → ε = 1,5 °C → **58,5 °C** (plus précis), mais un Kp élevé peut faire **osciller** la température (« may cause the temperature to oscillate »).
e) Activer l’action **intégrale** (correcteur **PI**) : elle cumule l’erreur dans le temps jusqu’à l’**annuler**.`,4],
[3,'Thermistance CTN dans un diviseur (doc en anglais)','@ntcen',R`La CTN du document est montée **en bas** d’un diviseur (vers la masse), avec une résistance fixe **R = 10 kΩ** en haut, alimenté en **3,3 V**. Le point milieu va sur un CAN **12 bits / 3,3 V**.
a) Que signifie *Negative Temperature Coefficient* ? Comment varie la tension mesurée quand la température monte ?
b) Calculer la tension au point milieu à **25 °C**.
c) Le CAN renvoie **2 400**. Calculer la tension, puis la résistance de la CTN, puis la température (équation Beta).
d) À 0 °C la CTN vaut ≈ 33,6 kΩ. Calculer la tension. La sensibilité (V/°C) est-elle constante ? Que faut-il faire dans le programme ?`,R`Diviseur : \(V = 3{,}3 \times \dfrac{R_{\text{CTN}}}{R + R_{\text{CTN}}}\) → \(R_{\text{CTN}}\) = \(R \times V / (3{,}3 - V)\).`,R`T en kelvin ; T0 = 298,15 K ; \(\ln(1{,}416) \approx 0{,}348\).`,R`a) **Coefficient de température négatif** : la résistance **diminue** quand la température **augmente**. Comme la CTN est en bas, **V diminue** quand la température monte.
b) Rctn = R → \(V = 3{,}3 / 2\) = **1,65 V**.
c) \(V = 2\,400 \times 3{,}3 / 4\,095\) = **1,934 V** → Rctn = \(10\,000 \times 1{,}934 / (3{,}3 - 1{,}934)\) = **14,16 kΩ**.
\(1/T = 1/298{,}15 + \ln(14{,}16 / 10) / 3\,950 = 3{,}354\cdot 10^{-3} + 0{,}348 / 3\,950 = 3{,}354\cdot 10^{-3} + 0{,}0881\cdot 10^{-3} = 3{,}442\cdot 10^{-3}\) → T = **290,5 K ≈ 17,4 °C**.
d) \(V = 3{,}3 \times 33{,}6 / (10 + 33{,}6)\) = **2,54 V**. Entre 0 et 25 °C, V varie de 0,89 V (≈ 36 mV/°C) mais la courbe n’est **pas linéaire** : la sensibilité **change** avec la température. Le programme doit utiliser l’**équation Beta** (ou une table de correspondance), pas une simple règle de trois.`,5]
]);

/* ============================ PROTOCOLES ============================ */
fiche('proto',[
{h:'Messagerie, supervision, heure, VoIP : SMTP, POP, IMAP, SNMP, NTP, SIP, RTP',cov:'part',
simple:R`- **SMTP** = **le facteur** : il **transporte et dépose** le courrier (du logiciel de messagerie vers le serveur, puis de serveur en serveur). Il sert **uniquement à envoyer**.
- **POP3** = **vider sa boîte aux lettres** : on **télécharge** les messages sur **un** appareil, et ils sont (en général) **supprimés** du serveur.
- **IMAP** = **consulter son courrier à la poste** : les messages **restent sur le serveur**, synchronisés sur le PC, le téléphone, la tablette.
- **SNMP** = **le carnet de santé** des équipements réseau : un **superviseur** (Zabbix, Centreon) **interroge** les **agents** (switch, routeur, onduleur, imprimante) ; un agent peut aussi **lever la main** tout seul (**trap**) en cas de problème. Les informations sont rangées dans la **MIB**, chacune repérée par un **OID** (un numéro en arbre).
- **NTP** = **l’horloge parlante** : toutes les machines se calent sur une même heure. Indispensable pour **comparer des journaux**, pour **Kerberos / Active Directory** (5 min d’écart max) et pour la **validité des certificats**.
- **SIP** = **le standard téléphonique** : il **établit, fait sonner et raccroche** un appel (signalisation). **RTP** = **la voix elle-même**, en flux UDP. SIP ne transporte **pas** la voix !`,
exam:R`- « **Donner le port et le protocole de transport** » (tableau à compléter).
- « **POP3 ou IMAP ?** » selon l’usage (plusieurs appareils → IMAP).
- « **Analyser un échange** » SMTP (codes 220, 250, 354…), SIP (INVITE, 180, 200, ACK, BYE) ou SNMP (GET / RESPONSE / TRAP).
- « **Écrire les règles de pare-feu** » pour la supervision, la messagerie ou la VoIP.
- « **Justifier SNMPv3** » face à v2c, « **justifier un serveur NTP interne** ».`,
memo:R`| Protocole | Transport / port | Version sécurisée | Rôle |
|---|---|---|---|
| SMTP | TCP **25** (serveur ↔ serveur), **587** (envoi par un client, STARTTLS + authentification) | **465** (TLS direct) | envoyer |
| POP3 | TCP **110** | **995** (POP3S) | relever (télécharger) |
| IMAP | TCP **143** | **993** (IMAPS) | consulter sur le serveur |
| SNMP | UDP **161** (requêtes vers l’agent) · UDP **162** (traps vers le superviseur) | **SNMPv3** (authentification + chiffrement) | superviser |
| NTP | UDP **123** | NTS (NTP sécurisé) | synchroniser l’heure |
| SIP | UDP/TCP **5060** | TCP **5061** (SIP sur TLS) | établir / terminer l’appel |
| RTP | UDP, ports **dynamiques** (souvent 10000-20000) | **SRTP** | transporter voix / vidéo |
| SNMP | À retenir |
|---|---|
| Opérations | GET, GETNEXT, GETBULK (lire), SET (écrire), TRAP / INFORM (alerte de l’agent) |
| v1 / v2c | **communauté** (ex : [[public]]) envoyée **en clair** = mot de passe partagé |
| v3 | utilisateurs, **authentification** (SHA) et **chiffrement** (AES) : niveau [[authPriv]] |
| OID utiles | sysDescr **1.3.6.1.2.1.1.1.0** · sysUpTime **1.3.6.1.2.1.1.3.0** · sysName **1.3.6.1.2.1.1.5.0** · ifOperStatus **1.3.6.1.2.1.2.2.1.8.n** (1 = up, 2 = down) |
| Strate NTP | Source |
|---|---|
| 0 | horloge de référence (GPS, horloge atomique) |
| 1 | serveur directement relié à une strate 0 |
| 2, 3… | serveur synchronisé sur la strate précédente (+ 1 à chaque niveau) |
~~~sh
snmpget  -v2c -c public 192.168.1.2 1.3.6.1.2.1.1.5.0
snmpwalk -v2c -c public 192.168.1.2 1.3.6.1.2.1.2.2.1.8
snmpget  -v3 -l authPriv -u supervision -a SHA -A 'MotDePasseAuth' -x AES -X 'CleChiffrement' 192.168.1.2 1.3.6.1.2.1.1.5.0
ntpq -p                      # sources NTP, strate, décalage
timedatectl                  # état de la synchronisation (Linux)
~~~
| SIP | Sens | Signification |
|---|---|---|
| INVITE | appelant → appelé | « je veux t’appeler » (+ codecs proposés, SDP) |
| 100 Trying / 180 Ringing | retour | en cours / **ça sonne** |
| 200 OK | retour | **décroché** |
| ACK | appelant → appelé | confirmation → **le flux RTP démarre** |
| BYE / 200 OK | l’un ou l’autre | **raccrocher** |`,
pieges:R`!! SMTP ne sert **qu’à envoyer** : pour lire, c’est POP3 ou IMAP.
!! Les **traps** SNMP vont **de l’agent vers le superviseur** sur le port **162** ; les requêtes GET/SET vont **vers l’agent** sur le **161**.
!! SNMP v1/v2c : la communauté [[public]] passe **en clair** et donne souvent accès en lecture à tout → v3.
!! NTP est en **UDP** 123, pas TCP.
!! Ouvrir seulement 5060 pour la VoIP : l’appel sonne mais **pas de son** (RTP bloqué).`}
],'Ajout : SMTP / POP / IMAP, SNMP, NTP, SIP / RTP.');

docs('proto',{
snmpen:['DT — SNMP : extrait adapté des RFC et sortie de commande (en anglais)',R`**SNMP architecture.** An SNMP entity acting as a **manager** sends requests (Get, GetNext, GetBulk, Set) to an **agent** on **UDP port 161**. Agents send **notifications** (Trap, Inform) to the manager on **UDP port 162**. Managed objects are described in a **MIB** and identified by an **OID**.
**Security.** SNMPv1 and SNMPv2c rely on a **community string** which is sent **in clear text**. SNMPv3 introduces the **User-based Security Model (USM)**, which provides **authentication** (the message comes from the right user and was not modified) and **privacy** (encryption of the message). The **authPriv** security level uses both.
**Command output:**
~~~sh
$ snmpget -v2c -c public 192.168.20.2 1.3.6.1.2.1.1.5.0 1.3.6.1.2.1.1.3.0
SNMPv2-MIB::sysName.0 = STRING: SW-ATELIER
DISMAN-EVENT-MIB::sysUpTimeInstance = Timeticks: (412345600) 47 days, 17:24:16.00
$ snmpwalk -v2c -c public 192.168.20.2 1.3.6.1.2.1.2.2.1.8
IF-MIB::ifOperStatus.1 = INTEGER: up(1)
IF-MIB::ifOperStatus.2 = INTEGER: down(2)
IF-MIB::ifOperStatus.3 = INTEGER: up(1)
~~~`],
ntpen:['DT — Sortie de « ntpq -p » et légende (en anglais)',R`~~~sh
$ ntpq -p
     remote           refid      st t when poll reach   delay   offset  jitter
==============================================================================
*ntp1.lab.local   .GPS.            1 u   33   64  377    0.412   -0.215   0.031
+ntp2.lab.local   192.168.1.250    2 u   12   64  377    0.538    0.402   0.057
-ntp3.lab.local   203.0.113.9      3 u   40   64  377   18.204    2.871   1.204
~~~
**Legend**
- First character: [[*]] = system peer (the source **currently used** for synchronization); [[+]] = candidate (good source, may be used); [[-]] = outlier (**discarded**).
- **refid**: the source the server itself is synchronized to.
- **st**: **stratum** of the remote server. A client is always **one stratum higher** than its system peer.
- **when**: seconds since the last response; **poll**: polling interval in seconds.
- **reach**: octal register of the last 8 polls (**377** = the last 8 polls were all successful).
- **delay / offset / jitter**: in **milliseconds**. **offset** = time difference between the **local clock** and the server.`]
});

REV.more('proto',[
[1,'Port, transport et rôle','',R`Compléter le tableau (port standard, TCP ou UDP, rôle en quelques mots) pour : **SMTP**, **IMAPS**, **POP3S**, **SNMP (requêtes)**, **SNMP (traps)**, **NTP**, **SIP**, **RTP**.`,R`Les versions sécurisées « S » ont leur propre port (993, 995).`,R`SNMP : 161 vers l’agent, 162 vers le superviseur.`,R`| Protocole | Port | Transport | Rôle |
|---|---|---|---|
| SMTP | 25 (587 pour un client) | TCP | envoyer les e-mails |
| IMAPS | 993 | TCP | consulter les e-mails sur le serveur (chiffré) |
| POP3S | 995 | TCP | télécharger les e-mails (chiffré) |
| SNMP requêtes | 161 | UDP | le superviseur interroge l’agent |
| SNMP traps | 162 | UDP | l’agent alerte le superviseur |
| NTP | 123 | UDP | synchroniser l’heure |
| SIP | 5060 (5061 en TLS) | UDP / TCP | établir et terminer les appels |
| RTP | dynamique (ex : 10000-20000) | UDP | transporter la voix / la vidéo |`,2],
[1,'POP3 ou IMAP ?','',R`a) Un technicien lit ses e-mails sur son **PC**, son **smartphone** et le **PC de l’atelier**, et veut voir partout les mêmes dossiers et les messages déjà lus. Quel protocole configurer ? Quel port sécurisé ?
b) Un automate envoie un e-mail d’alarme à chaque défaut. Quel protocole utilise-t-il ?
c) Pourquoi POP3 serait-il un mauvais choix dans le cas a) ?`,R`POP3 télécharge (et souvent supprime) ; IMAP laisse sur le serveur.`,R`Envoyer ≠ lire.`,R`a) **IMAP**, en **IMAPS sur le port 993** : messages et dossiers **restent sur le serveur** et sont **synchronisés** sur les 3 appareils.
b) **SMTP** (envoi), idéalement sur **587 avec STARTTLS et authentification**.
c) Avec POP3, le premier appareil **télécharge** les messages et les **supprime** du serveur : les autres appareils **ne les voient plus**, et l’état « lu » n’est pas partagé.`,2],
[2,'Lire un échange SMTP','',R`Capture (C = client, S = serveur) entre la passerelle d’alarmes et le serveur de messagerie, sur le **port 25** :
~~~text
S: 220 mail.agrisens.local ESMTP Postfix
C: EHLO gw-alarmes.agrisens.local
S: 250-mail.agrisens.local
S: 250-STARTTLS
S: 250 AUTH PLAIN LOGIN
C: MAIL FROM:<alertes@agrisens.local>
S: 250 2.1.0 Ok
C: RCPT TO:<technicien@agrisens.local>
S: 250 2.1.5 Ok
C: DATA
S: 354 End data with <CR><LF>.<CR><LF>
C: Subject: ALERTE serre 2
C:
C: Temperature 36.2 C depassee
C: .
S: 250 2.0.0 Ok: queued as 4F2A1
C: QUIT
S: 221 2.0.0 Bye
~~~
a) Qui est l’expéditeur ? le destinataire ? b) Que signifient les codes **220**, **250**, **354** et **221** ? c) Comment le client signale-t-il la **fin du message** ? d) Quel problème de sécurité voit-on ? Proposer une correction.`,R`Les codes 2xx = succès, 3xx = « continue, j’attends la suite ».`,R`Le serveur propose STARTTLS… le client l’utilise-t-il ?`,R`a) Expéditeur **alertes@agrisens.local** (MAIL FROM) ; destinataire **technicien@agrisens.local** (RCPT TO).
b) **220** = serveur prêt ; **250** = commande acceptée ; **354** = « envoie le contenu, termine par un point seul » ; **221** = fermeture de la connexion.
c) Par une ligne contenant **un point seul** ([[.]]).
d) Le serveur propose **STARTTLS** mais le client ne l’utilise pas : le message (et un éventuel mot de passe AUTH) circule **en clair** et peut être lu par capture. Correction : envoi sur le port **587**, **STARTTLS obligatoire**, puis **authentification** (AUTH) ; refuser AUTH sans TLS côté serveur.`,3],
[2,'Un appel SIP dans Wireshark','',R`Un téléphone IP (192.168.50.11) appelle un autre poste (192.168.50.12) via l’IPBX (192.168.50.2). Wireshark affiche :
~~~text
1  192.168.50.11 → 192.168.50.2   SIP  INVITE sip:204@192.168.50.2
2  192.168.50.2  → 192.168.50.11  SIP  100 Trying
3  192.168.50.2  → 192.168.50.11  SIP  180 Ringing
4  192.168.50.2  → 192.168.50.11  SIP  200 OK
5  192.168.50.11 → 192.168.50.2   SIP  ACK
6  192.168.50.11 → 192.168.50.12  RTP  PT=ITU-T G.711 PCMA, SSRC=0x1A2B, Seq=1, port 16384 → 17000
7  192.168.50.12 → 192.168.50.11  RTP  PT=ITU-T G.711 PCMA, ...
...
95 192.168.50.12 → 192.168.50.2   SIP  BYE
96 192.168.50.2  → 192.168.50.12  SIP  200 OK
~~~
a) À quel moment le poste appelé **sonne-t-il** ? **décroche-t-il** ?
b) Quels paquets transportent la **voix** ? Passent-ils par l’IPBX ?
c) Qui raccroche ?
d) Le pare-feu entre le VLAN téléphonie et l’IPBX n’autorise que **UDP 5060**. Quel symptôme les utilisateurs vont-ils constater si l’IPBX doit relayer le son ? Corriger la règle.`,R`SIP = signalisation, RTP = voix.`,R`180 = sonnerie, 200 OK = décroché.`,R`a) Il sonne au paquet **3 (180 Ringing)** et décroche au paquet **4 (200 OK)** ; l’ACK (5) confirme.
b) Les paquets **RTP** (6, 7…) codés en **G.711** ; ici ils vont **directement d’un téléphone à l’autre**, sans passer par l’IPBX.
c) Le poste **192.168.50.12** (il envoie le **BYE**).
d) L’appel **sonne et décroche** (SIP passe) mais il n’y a **pas de son** (RTP bloqué). Ajouter une règle autorisant **UDP sur la plage RTP** (ex : **10000-20000**) entre le VLAN téléphonie et l’IPBX.`,3],
[2,'Supervision SNMP (doc en anglais)','@snmpen',R`À l’aide du document (en anglais) :
a) Quelle version de SNMP et quelle communauté sont utilisées ? Quels sont le **nom** et la **durée de fonctionnement** du switch ?
b) Quelle interface est **hors service** ?
c) Le superviseur Zabbix est en 192.168.10.5. Écrire les règles de pare-feu (sens, protocole, port) nécessaires aux **requêtes** et aux **traps**.
d) Traduire *authentication* et *privacy* dans ce contexte et expliquer pourquoi passer en **SNMPv3 authPriv**.`,R`v2c = option [[-v2c]] ; communauté = option [[-c]].`,R`ifOperStatus : up(1) / down(2).`,R`a) **SNMPv2c**, communauté **public** ; nom **SW-ATELIER** ; en fonctionnement depuis **47 jours 17 h 24 min**.
b) L’interface **n° 2** (ifOperStatus.2 = **down(2)**).
c) - Requêtes : **192.168.10.5 → 192.168.20.2, UDP 161** (autoriser aussi la réponse retour).
- Traps : **192.168.20.2 → 192.168.10.5, UDP 162**.
d) *Authentication* = **authentification** (le message vient du bon utilisateur et n’a pas été modifié) ; *privacy* = **confidentialité** (message **chiffré**). En v2c, la communauté passe **en clair** : n’importe qui sur le réseau peut la capturer et interroger (voire modifier avec SET) les équipements. **authPriv** apporte les deux protections.`,4],
[3,'Synchronisation NTP (doc en anglais)','@ntpen',R`Le document est la sortie de [[ntpq -p]] sur le serveur Linux « srv-supervision ».
a) Quel serveur est **actuellement utilisé** ? Quelle est sa source de temps ?
b) Quelle est la **strate** de « srv-supervision » ?
c) Que signifie [[reach = 377]] ? De combien l’horloge locale est-elle décalée par rapport à la source utilisée ?
d) Pourquoi ntp3 est-il écarté ?
e) Le contrôleur de domaine Active Directory a **7 minutes** d’avance sur les postes. Quel symptôme ? Pourquoi ?
f) Écrire la règle de pare-feu permettant aux postes (192.168.10.0/24) d’utiliser ntp1 (192.168.1.10).`,R`*system peer* = la source utilisée, marquée par une étoile.`,R`Le client est toujours une strate au-dessus de sa source.`,R`a) **ntp1.lab.local** (étoile [[*]], « system peer »), synchronisé sur un **GPS** (refid .GPS.).
b) ntp1 est en strate **1** → srv-supervision est en strate **2**.
c) Les **8 dernières** interrogations ont **toutes réussi** (377 en octal = 11111111). Décalage (*offset*) : **−0,215 ms**.
d) Il est marqué [[-]] (« outlier ») : son décalage (2,9 ms) et sa gigue (1,2 ms) sont trop différents des autres, et il est plus loin (strate 3, délai 18 ms).
e) Les **ouvertures de session échouent** : **Kerberos** refuse les tickets si l’écart d’horloge dépasse **5 minutes** (protection contre le rejeu).
f) **Pass UDP** de **192.168.10.0/24** vers **192.168.1.10**, port **123**.`,4]
]);

/* ============================ CYBERSÉCURITÉ ============================ */
fiche('secu',[
{h:'Cadre légal et acteurs : NIS2, ISO 27001 / 27005, ANSSI, cybermalveillance.gouv.fr, privacy by design',cov:'part',
simple:R`- **NIS2** = **le code de la route de la cybersécurité** pour les organisations importantes de l’UE (directive européenne 2022/2555). Elle **oblige** des milliers d’entités (énergie, eau, santé, transport, numérique, industrie, collectivités…) à **gérer leurs risques cyber** et à **déclarer leurs incidents** rapidement. Les **dirigeants** sont personnellement responsables. En France, c’est l’**ANSSI** qui la met en œuvre.
- **ISO 27001** = **le permis de conduire** de la sécurité : une **norme internationale volontaire** et **certifiable** qui décrit comment organiser un **SMSI** (système de management de la sécurité de l’information) qui s’améliore en continu (roue **PDCA** : *Plan, Do, Check, Act*). Son annexe A liste **93 mesures**.
- **ISO 27005** = **le guide pour évaluer les dangers** : comment **analyser et traiter les risques** (méthode compatible avec **EBIOS RM**). Non certifiable.
- **ANSSI** = **le gendarme et le médecin** de la cybersécurité de l’État : guides (hygiène informatique), qualifications de produits et prestataires, **CERT-FR** (alertes), méthode **EBIOS RM**.
- **cybermalveillance.gouv.fr** = **les urgences de quartier** : la plateforme publique qui **aide les victimes** (particuliers, entreprises, collectivités) : diagnostic, conseils, mise en relation avec des **prestataires labellisés**, fiches de sensibilisation.
- **Privacy by design** (RGPD, article 25) = **penser à la vie privée dès les plans**, pas une fois la maison construite : collecter le **minimum**, protéger **par défaut**, chiffrer, supprimer à temps.`,
exam:R`- « **Votre client est-il concerné par NIS2 ?** Quelles obligations ? Quels délais de déclaration ? »
- « **Différence** entre une réglementation (obligatoire : RGPD, NIS2) et une norme (volontaire : ISO 27001) ».
- « **Quel organisme contacter** » après une cyberattaque (victime, déclaration, plainte).
- « **Appliquer le privacy by design** » à un système (capteurs, caméras, badges).
- « **Relier un incident à une mesure** » de l’ISO 27001 (sauvegardes, contrôle d’accès, journalisation…).`,
memo:R`| Texte / acteur | Nature | À retenir |
|---|---|---|
| **NIS2** | directive UE (loi) | entités **essentielles** et **importantes** ; 10 familles de mesures ; incident : **alerte 24 h**, **notification 72 h**, **rapport final 1 mois** ; amendes jusqu’à **10 M€ ou 2 % du CA mondial** (essentielles), **7 M€ ou 1,4 %** (importantes) |
| **RGPD** | règlement UE (loi) | données **personnelles** ; violation → **CNIL sous 72 h** ; art. 25 privacy by design / by default |
| **ISO 27001** | norme **certifiable** | SMSI, PDCA, analyse de risques, **déclaration d’applicabilité** (DdA / SoA), annexe A : **93 mesures** (organisationnelles 37, humaines 8, physiques 14, technologiques 34) |
| **ISO 27002** | guide | détaille **comment** appliquer chaque mesure |
| **ISO 27005** | guide | **gestion des risques** : identifier → analyser → évaluer → **traiter** (réduire, accepter, transférer, éviter) |
| **ANSSI** | agence nationale | guide d’hygiène (42 mesures), CERT-FR, EBIOS RM, qualifications (SecNumCloud, PASSI), autorité NIS2 (**MonEspaceNIS2**) |
| **CNIL** | autorité de contrôle | protection des données personnelles |
| **cybermalveillance.gouv.fr** | dispositif public d’assistance | diagnostic en ligne, prestataires **ExpertCyber**, sensibilisation |
| Familles de mesures NIS2 (art. 21) |
|---|
| analyse des risques et politiques de sécurité · gestion des incidents · **continuité** (sauvegardes, PRA) · sécurité de la **chaîne d’approvisionnement** · sécurité de l’acquisition et du développement · évaluation de l’efficacité · **hygiène et formation** · **cryptographie** · sécurité RH et **contrôle d’accès** · **MFA** et communications sécurisées |
| Privacy by design : exemples |
|---|
| **minimisation** (compter des personnes sans filmer de visages) · traitement **en local** (edge) · **pseudonymisation** · **chiffrement** · **durée de conservation** limitée et purge automatique · **droits d’accès** minimaux · réglages par défaut les plus protecteurs (*by default*) |`,
pieges:R`!! ISO 27001 est **volontaire** ; NIS2 et RGPD sont **obligatoires** (loi).
!! NIS2 (sécurité des **systèmes**) ≠ RGPD (données **personnelles**) : un même incident peut imposer **les deux** déclarations (ANSSI **et** CNIL).
!! ISO 27005 et 27002 ne sont **pas certifiables** : seule la 27001 l’est.
!! cybermalveillance.gouv.fr **aide** les victimes mais ne remplace pas le **dépôt de plainte** (police, gendarmerie).`}
],'Ajout : NIS2, ISO 27001 / 27005, ANSSI, cybermalveillance.gouv.fr, privacy by design.');

docs('secu',{
isoen:['DT — Politique de sécurité inspirée de l’annexe A d’ISO 27001 (extrait rédigé en anglais)',R`| Ref. | Control (company wording) |
|---|---|
| C-05 | **Access control:** access to information and systems **shall** be granted on a **need-to-know** basis and reviewed **every 6 months**. |
| C-08 | **Logging:** security events **shall** be logged, protected against tampering and kept for **at least 6 months**. |
| C-12 | **Backups:** backup copies **shall** be made daily, stored **offline** or immutable, and **restore tests** shall be performed every quarter. |
| C-15 | **Clock synchronization:** all systems **shall** use the **same reference time source**. |
| C-19 | **Awareness:** all staff **should** attend a security awareness session once a year. |
| C-22 | **Supplier security:** contracts with IT suppliers **shall** include security requirements. |
**Statement of Applicability (SoA):** for each control, the company states whether it is **applicable**, **implemented**, and **why** (justification).`]
});

REV.more('secu',[
[1,'Qui fait quoi ?','',R`Associer chaque situation à l’organisme ou au texte adapté : **ANSSI**, **CNIL**, **cybermalveillance.gouv.fr**, **ISO 27001**, **NIS2**, **CERT-FR**.
1. Un artisan victime d’un rançongiciel cherche un prestataire de confiance pour l’aider.
2. Une entreprise veut prouver à ses clients, par une **certification**, qu’elle gère bien sa sécurité.
3. Un hôpital doit déclarer un incident de sécurité majeur dans les **24 h**.
4. Une fuite de fichiers clients (noms, adresses) doit être déclarée sous 72 h.
5. Un administrateur veut connaître les **dernières alertes de vulnérabilités** critiques.
6. Une collectivité cherche la méthode **EBIOS RM** et le guide d’hygiène informatique.`,R`Victime → assistance ; données personnelles → CNIL ; norme certifiable → ISO.`,R`L’alerte en 24 h est une obligation de NIS2, adressée à l’ANSSI en France.`,R`1. **cybermalveillance.gouv.fr** (prestataires labellisés ExpertCyber).
2. **ISO 27001** (certification du SMSI).
3. **NIS2** (alerte précoce 24 h, auprès de l’**ANSSI**).
4. **CNIL** (violation de données personnelles, RGPD).
5. **CERT-FR** (alertes et avis de sécurité, rattaché à l’ANSSI).
6. **ANSSI**.`,2],
[2,'Une PME face à NIS2','',R`Une entreprise de traitement de l’eau (**140 salariés**, entité **essentielle** au sens de NIS2) subit un **rançongiciel** le **vendredi à 22 h** : la supervision des stations est chiffrée, et un fichier contenant les coordonnées de **3 000 abonnés** a été copié.
a) Établir la chronologie des **déclarations** obligatoires (qui, à qui, quand).
b) Citer **quatre mesures** NIS2 qui auraient pu limiter l’impact.
c) Quelle sanction maximale l’entreprise risque-t-elle si elle n’a pris aucune mesure ?`,R`Deux textes s’appliquent : NIS2 (incident important) et RGPD (données personnelles).`,R`24 h / 72 h / 1 mois pour NIS2 ; 72 h pour la CNIL.`,R`a)
| Quand | Quoi | À qui |
|---|---|---|
| avant **samedi 22 h** (24 h) | **alerte précoce** (NIS2) | **ANSSI** |
| avant **lundi 22 h** (72 h) | **notification** de l’incident avec première évaluation (NIS2) | ANSSI |
| avant **lundi 22 h** (72 h) | **violation de données** personnelles (RGPD) | **CNIL** (+ information des abonnés si risque élevé) |
| sous **1 mois** | **rapport final** (NIS2) | ANSSI |
+ **dépôt de plainte**.
b) **Sauvegardes** hors ligne testées (continuité) ; **MFA** et contrôle d’accès ; **segmentation** / sécurité réseau de la supervision ; **gestion des incidents** (procédure, détection) ; **formation** du personnel ; chiffrement des données des abonnés.
c) Entité essentielle : jusqu’à **10 M€ ou 2 % du chiffre d’affaires mondial** (le montant le plus élevé), et la **responsabilité des dirigeants** peut être engagée.`,4],
[2,'Privacy by design : compter les visiteurs','',R`Une médiathèque veut connaître la **fréquentation** de chaque salle, heure par heure. Le premier projet propose des **caméras** qui enregistrent les vidéos sur un serveur **cloud** pendant **1 an**, avec un accès pour tous les agents.
a) Quels principes du RGPD ce projet ne respecte-t-il pas ?
b) Proposer une solution **privacy by design** en au moins **cinq** mesures.`,R`Le besoin est un **nombre** de personnes, pas leur image.`,R`Minimisation, traitement local, durée de conservation, accès, sécurité.`,R`a) **Minimisation** (on collecte des images alors qu’un nombre suffit), **limitation de la conservation** (1 an d’images), **limitation des accès** (tous les agents), **sécurité / localisation** des données (vidéos dans le cloud).
b) - Capteurs **sans image** (barrières infrarouges, capteur de comptage 3D anonyme) ou caméra qui **compte en local** (**edge**) sans rien enregistrer ;
- n’envoyer au serveur **que des compteurs** par salle et par heure ;
- **aucune donnée personnelle** stockée → pas d’identification possible ;
- conservation des statistiques limitée (ex : 2 ans) et **purge automatique** ;
- accès aux tableaux de bord **réservé** à la direction (moindre privilège) ;
- liaisons **chiffrées** (HTTPS / MQTT sur TLS) et **information** du public (affichage).`,3],
[3,'Mesures de sécurité et déclaration d’applicabilité (doc en anglais)','@isoen',R`À l’aide de la politique (en anglais) :
a) Traduire les contrôles **C-08** et **C-12**. Quelle différence entre *shall* (C-12) et *should* (C-19) ?
b) Pour chaque incident, indiquer le contrôle qui n’a pas été respecté :
1. après le départ d’un stagiaire, son compte VPN est resté actif 8 mois ;
2. après une attaque, les journaux du pare-feu avaient été effacés par l’attaquant ;
3. les sauvegardes existaient mais n’ont **jamais pu être restaurées** ;
4. impossible de reconstituer l’ordre des événements car les serveurs n’avaient pas la même heure.
c) Écrire deux lignes de la **déclaration d’applicabilité** (contrôle, applicable ?, mis en œuvre ?, justification) pour C-15 et C-22, dans une PME qui n’a **aucun prestataire informatique**.
d) Situer cette démarche dans la roue **PDCA** d’ISO 27001.`,R`*need-to-know* = besoin d’en connaître ; *tampering* = falsification ; *restore tests* = tests de restauration.`,R`Une mesure peut être déclarée « non applicable » si elle est justifiée.`,R`a) **C-08** : les événements de sécurité **doivent** être journalisés, protégés contre la falsification et conservés **au moins 6 mois**. **C-12** : des sauvegardes **doivent** être faites chaque jour, stockées **hors ligne** ou immuables, avec des **tests de restauration** chaque trimestre. *Shall* = **obligatoire** ; *should* = **recommandé**.
b) 1. **C-05** (revue des accès tous les 6 mois). 2. **C-08** (journaux protégés contre la falsification). 3. **C-12** (tests de restauration). 4. **C-15** (même source de temps → **NTP**).
c)
| Contrôle | Applicable | Mis en œuvre | Justification |
|---|---|---|---|---|
| C-15 Synchronisation | oui | oui | serveur NTP interne synchronisé sur une source de strate 1 ; tous les équipements le consultent |
| C-22 Fournisseurs | **non** | — | aucun prestataire informatique ; à réévaluer si un contrat est signé |
d) **Plan** : analyse de risques (ISO 27005) et choix des mesures (DdA) ; **Do** : mise en œuvre ; **Check** : audits, tests de restauration, revues d’accès ; **Act** : corrections et amélioration continue.`,5]
]);

/* ============================ SYSTÈMES / PROJET ============================ */
fiche('sys',[
{h:'Gestion de projet : MOA, MOE, recette et tests d’intégration',cov:'part',
simple:R`Un projet informatique, c’est **la construction d’une maison** :
- la **MOA** (maîtrise d’ouvrage) = **le client qui fait construire** : il exprime le **besoin** (cahier des charges), fixe le **budget** et les **délais**, et **valide** à la fin. Il peut se faire aider par une **AMOA** (assistance à maîtrise d’ouvrage).
- la **MOE** (maîtrise d’œuvre) = **l’architecte et le constructeur** : ils **conçoivent** et **réalisent** la solution technique en respectant le besoin, les coûts et les délais.
Avant de remettre les clés, on **teste à plusieurs niveaux** (cycle en **V**) :
- **tests unitaires** : chaque brique seule (une fonction, une classe) ;
- **tests d’intégration** : les briques **ensemble**, surtout leurs **interfaces** (l’ESP32 publie-t-il bien vers le broker ? l’API enregistre-t-elle bien en base ?) ;
- **tests de validation / système** : le système complet face aux **spécifications** ;
- **recette** : le **client (MOA)** vérifie que le système répond au **cahier des charges**, à l’aide de **fiches de recette**, puis signe un **procès-verbal (PV)** : accepté, accepté **avec réserves**, ou refusé.`,
exam:R`- « **Identifier la MOA et la MOE** » dans le contexte du sujet.
- « **Rédiger une fiche de recette** » (ou de test) pour une exigence du cahier des charges.
- « **Proposer des tests d’intégration** » entre deux sous-systèmes.
- « **Dire à quel niveau de test** correspond une vérification » (unitaire, intégration, validation, recette).
- « **Conclure sur la recette** » à partir d’un rapport de test.`,
memo:R`| Acteur | Rôle | Exemple |
|---|---|---|
| MOA | exprime le besoin, finance, **valide** (recette) | la mairie qui commande un parking connecté |
| AMOA | aide la MOA à rédiger le besoin et à suivre le projet | un cabinet de conseil |
| MOE | conçoit, réalise, teste, livre | l’entreprise de services numériques, l’équipe technique |
~~~text
Besoin (cahier des charges) ◄──────────────► Recette (MOA)
   Spécifications ◄──────────────────► Tests de validation / système
      Conception générale ◄────────► Tests d'intégration
         Conception détaillée ◄───► Tests unitaires
                       Codage
~~~
| Rubrique d’une fiche de recette | Exemple |
|---|---|
| Identifiant / exigence couverte | REC-07 / Exig. 3.2 « alerte SMS » |
| Objectif | vérifier l’envoi d’une alerte si T > 35 °C |
| Prérequis (conditions initiales) | serveur démarré, capteur serre 2 connecté, téléphone d’astreinte allumé |
| Étapes (actions du testeur) | 1. chauffer la sonde à 37 °C ; 2. attendre ; 3. lire le téléphone |
| Résultat attendu | SMS reçu **en moins de 60 s** avec le n° de serre et la température |
| Résultat obtenu | SMS reçu en 42 s |
| Statut | **OK** / KO |
| Date, testeur, visa client, observations | 03/12, J. Martin, … |
- **Test de non-régression** : rejouer les anciens tests après une modification pour vérifier que **rien n’est cassé**.
- **PV de recette** : accepté / accepté **avec réserves** (défauts mineurs à corriger, liste et délai) / **refusé**.`,
pieges:R`!! La **MOA** ne développe pas, la **MOE** ne décide pas du besoin.
!! Un test sans **résultat attendu chiffré** n’est pas un test : « ça marche » n’est pas un critère.
!! Test **d’intégration** ≠ test **unitaire** : l’intégration vérifie les **échanges entre modules** (format, protocole, port, unités, fuseau horaire…).
!! La recette est faite **par ou avec le client**, à partir **de son** cahier des charges, pas des choix techniques.`}
],'Ajout : gestion de projet (MOA / MOE, fiche de recette, tests d’intégration).');

docs('sys',{
testen:['DT — Projet « GreenAlert » : user story et rapport de tests (en anglais)',R`**User story:** *As a greenhouse manager, I want to receive an SMS alert when the temperature exceeds 35 °C, so that I can react before the plants are damaged.*
**Acceptance criteria**
- **AC1:** Given the temperature is above 35 °C, when the server receives the measurement, then an SMS **shall** be sent to the on-call phone **within 60 s**.
- **AC2:** Given an alert has been sent, while the temperature stays above 35 °C, then **no new SMS** shall be sent for **30 minutes**.
- **AC3:** Given a sensor has sent **no data for 5 minutes**, then a « sensor offline » SMS shall be sent.
**Integration test report — build 0.9**
| Test ID | Description | Expected result | Actual result | Status |
|---|---|---|---|---|
| IT-01 | ESP32 publishes the temperature to the MQTT broker | message received on [[serres/2/temp]] | received | Pass |
| IT-02 | The API stores each MQTT message in the database | new row in table Mesure, local time | row created, **timestamp in UTC** (1 h behind) | **Fail** |
| IT-03 | The alert service sends an SMS when T > 35 °C | SMS within 60 s | SMS after 40 s | Pass |
| IT-04 | No repeated SMS during 30 min | 1 SMS only | **3 SMS** received in 10 min | **Fail** |`]
});

REV.more('sys',[
[1,'MOA ou MOE ?','',R`Une **communauté de communes** commande un système de **supervision de ses stations d’épuration**. Elle confie à un **bureau d’études** la rédaction du cahier des charges et le suivi. Le marché est remporté par l’entreprise **IndusConnect**, qui sous-traite la **pose des capteurs** à un électricien. Toi, technicien chez IndusConnect, tu programmes les passerelles.
Classer chaque acteur : **MOA**, **AMOA** ou **MOE**. Qui signera le PV de recette ?`,R`Qui exprime le besoin et paie ? Qui réalise ?`,R`Le sous-traitant fait partie de la réalisation.`,R`- Communauté de communes : **MOA** (besoin, budget, validation).
- Bureau d’études : **AMOA** (aide la MOA à rédiger et suivre).
- IndusConnect : **MOE** (conçoit et réalise).
- Électricien sous-traitant : **MOE** (au sein de la réalisation, sous la responsabilité d’IndusConnect).
- Toi : **MOE**.
Le **PV de recette** est signé par la **MOA** (la communauté de communes), éventuellement conseillée par l’AMOA.`,2],
[1,'Quel niveau de test ?','',R`Indiquer le niveau de test (**unitaire**, **intégration**, **validation / système**, **recette**, **non-régression**) :
a) Vérifier que la fonction [[convertirTemperature(raw)]] renvoie 21,5 pour la valeur 215.
b) Vérifier que les messages publiés par l’ESP32 arrivent bien dans la base de données via le broker et l’API.
c) Le client teste, avec ses fiches, toutes les exigences du cahier des charges avant de payer.
d) Après la correction d’un bug dans l’API, on relance tous les tests existants.
e) L’équipe vérifie que le système complet tient **72 h** sans redémarrage, comme le demandent les spécifications.`,R`Unitaire = une brique seule ; intégration = plusieurs briques ensemble.`,R`Qui fait le test, et par rapport à quel document ?`,R`a) **Unitaire** · b) **Intégration** (ESP32 → broker → API → BDD) · c) **Recette** · d) **Non-régression** · e) **Validation / système**.`,2],
[2,'Rédiger une fiche de recette','',R`Exigence 4.1 du cahier des charges d’un parking connecté : « Lorsqu’une place est occupée, le **panneau d’entrée** doit afficher le nombre de places libres mis à jour **en moins de 5 s**. Le capteur de place (ultrasons) détecte un véhicule entre **0,2 et 1,5 m**. »
Rédiger la **fiche de recette** complète de cette exigence (au moins deux cas : nominal et limite).`,R`Reprends les rubriques : identifiant, exigence, prérequis, étapes, résultat attendu (chiffré), résultat obtenu, statut.`,R`Un cas limite peut tester la distance maximale de détection.`,R`| Rubrique | Contenu |
|---|---|
| Identifiant | **REC-4.1** |
| Exigence | 4.1 Mise à jour de l’afficheur d’entrée en < 5 s |
| Prérequis | système démarré ; parking vide de la zone A (afficheur = 20) ; chronomètre ; véhicule d’essai |
| Cas 1 (nominal) — étapes | 1. garer le véhicule sur la place A07 ; 2. lancer le chrono au moment où il s’arrête ; 3. relever l’afficheur |
| Résultat attendu | afficheur passe à **19** en **moins de 5 s** |
| Cas 2 (limite) — étapes | placer un obstacle à **1,5 m** du capteur de A08, puis à **1,6 m** |
| Résultat attendu | à 1,5 m : place **occupée** (afficheur −1 en < 5 s) ; à 1,6 m : place **libre** (afficheur inchangé) |
| Cas 3 (retour) | retirer le véhicule de A07 → afficheur **+1** en < 5 s |
| Résultat obtenu | (à remplir : valeur et temps mesurés) |
| Statut | OK / KO |
| Date, testeur, visa MOA, observations | … |`,4],
[3,'Tests d’intégration et recette (doc en anglais)','@testen',R`À l’aide du document (en anglais) :
a) Traduire la *user story* et le critère **AC2**.
b) Pourquoi parle-t-on ici de **tests d’intégration** ? Pour chaque test, préciser **entre quels modules**.
c) Pour chaque test en échec, indiquer le **module à corriger** et une cause probable.
d) Aucun test ne couvre **AC3**. Rédiger le test **IT-05** (description, prérequis, étapes, résultat attendu) — en français.
e) Le client fait la recette avec la build 0.9. Quelle décision proposer : accepté, avec réserves, ou refusé ? Justifier.`,R`*Given / when / then* = étant donné / quand / alors. *Within* = en moins de.`,R`Le fuseau horaire est un problème typique d’interface entre modules.`,R`a) *User story* : « En tant que **responsable de serre**, je veux **recevoir une alerte SMS** quand la température **dépasse 35 °C**, afin de **réagir avant** que les plantes soient abîmées. » **AC2** : « Une fois une alerte envoyée, tant que la température reste au-dessus de 35 °C, **aucun nouveau SMS** ne doit être envoyé pendant **30 minutes**. »
b) Chaque test vérifie un **échange entre deux modules** déjà testés séparément : IT-01 **ESP32 ↔ broker MQTT** ; IT-02 **broker ↔ API ↔ base de données** ; IT-03 **API / BDD ↔ service d’alerte ↔ passerelle SMS** ; IT-04 **service d’alerte** (logique anti-répétition) ↔ passerelle SMS.
c) - IT-02 → **API** : l’horodatage est enregistré en **UTC** au lieu de l’heure locale (conversion de fuseau manquante, ou horloge / fuseau du serveur mal configuré → vérifier NTP et la configuration).
- IT-04 → **service d’alerte** : il ne **mémorise pas** l’heure du dernier SMS envoyé (temporisation de 30 min absente ou réinitialisée à chaque mesure).
d)
| IT-05 | Contenu |
|---|---|
| Description | alerte « capteur hors ligne » si aucune donnée pendant 5 min (AC3) |
| Prérequis | capteur serre 2 connecté, mesures reçues normalement, téléphone d’astreinte allumé |
| Étapes | 1. débrancher l’alimentation de l’ESP32 serre 2 ; 2. lancer le chrono ; 3. surveiller le téléphone pendant 7 min |
| Résultat attendu | un SMS « capteur serre 2 hors ligne » reçu **entre 5 et 6 min** après la coupure, et **un seul** |
e) **Accepté avec réserves** (ou refusé si le client juge IT-04 bloquant) : la fonction principale (AC1) marche, mais **IT-04** (SMS répétés, gênant pour l’astreinte) et **IT-02** (heures fausses dans l’historique) doivent être corrigés, et **AC3** n’a pas encore été testé. On liste les réserves avec un **délai** de correction et on rejoue les tests (non-régression).`,5]
]);
})();
