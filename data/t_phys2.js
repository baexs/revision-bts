/* ===================== PHYSIQUE E4 (option A) : compléments 1.7 =====================
   Sections et exercices ajoutés au thème « Physique appliquée » pour couvrir les capacités
   du référentiel non traitées jusqu'ici. Textes rédigés pour l'appli, valeurs inventées. */
(function () {
  var P = REV.themes.phys;
  if (!P) return;
  P.banner = R`**Partie physique de l’E4** : durée conseillée **1 h 30** sur les 6 h de l’épreuve, notée sur **30 points** (le domaine professionnel : **4 h 30**, **70 points**). Les questions s’appuient sur le système étudié (réseau, capteurs, transmissions) et peuvent demander d’exploiter une documentation, y compris en anglais.`;
  P.tools = [['#phys/gen', 'dice', 'Exercices de physique à volonté', 'Loi d’Ohm, décibels, bilan Wi-Fi, CAN, Shannon, filtres…'], ['#phys/chrono', 'clock', 'Chrono « partie physique » 1 h 30', 'Repères de temps, ou l’E4 complète en 6 h']];
  P.fiche.push(
{h:'Ondes : longueur d’onde, spectre, polarisation',
simple:R`Une **onde** transporte de l’énergie d’un point à un autre **sans transporter de matière**.
- **Onde mécanique** (son, vibration) : elle a besoin d’un milieu matériel ; elle ne traverse pas le vide.
- **Onde électromagnétique** (OEM : radio, Wi-Fi, lumière) : un champ électrique et un champ magnétique qui se propagent, **même dans le vide**, à la vitesse \(c = 3 \times 10^{8}\,\text{m/s}\).
La **longueur d’onde** correspond au chemin fait par l’onde en une période : plus la fréquence est haute, plus la longueur d’onde est courte.`,
memo:R`\[\lambda = \dfrac{c}{f} \qquad v = \dfrac{c}{n}\]
| Domaine | Fréquence ou longueur d’onde | Exemple réseau |
|---|---|---|
| Ondes radio | \(f < 1\,\text{GHz}\) | LoRa 868 MHz (\(\lambda \approx 35\,\text{cm}\)) |
| Micro-ondes | 1 à 300 GHz | Wi-Fi 2,4 GHz (\(\lambda \approx 12{,}5\,\text{cm}\)), 5 GHz (\(\approx 6\,\text{cm}\)) |
| Infrarouge | 780 nm à 1 mm | fibres optiques : 850, 1310, 1550 nm |
| Visible | 400 à 780 nm | voyants, fibre plastique |
**Polarisation** : direction du **champ électrique** de l’onde. Deux antennes de polarisations croisées (verticale / horizontale) communiquent très mal.`,
pieges:R`!! Oublier de convertir : \(f\) en **Hz**, \(\lambda\) en **m** (2,4 GHz = \(2{,}4 \times 10^{9}\) Hz).
!! Dans une fibre ou un câble, l’onde va **moins vite** que \(c\) : \(v = c/n\) avec \(n \approx 1{,}5\) pour la silice.`},
{h:'Lignes de transmission et réflectométrie',
simple:R`Un câble long (coaxial, paire torsadée) se comporte comme une **ligne** : il a une **impédance caractéristique** \(Z_c\) (50 Ω ou 75 Ω pour un coaxial, 100 Ω pour une paire torsadée Ethernet). Si on termine la ligne par une charge égale à \(Z_c\), elle est **adaptée** : le signal est entièrement absorbé, **aucun écho** ne revient. Sinon, une partie du signal **revient** vers l’émetteur.`,
memo:R`| Bout de ligne | Ce qu’on voit à l’entrée (échelon envoyé) |
|---|---|
| **Adaptée** (\(R = Z_c\)) | un palier stable, pas d’écho |
| **Circuit ouvert** (câble coupé) | le palier **double** après l’aller-retour |
| **Court-circuit** | le palier **retombe à 0** après l’aller-retour |
**Réflectométrie** : l’écho met \(\Delta t\) pour faire l’aller-retour jusqu’au défaut :
\[L = \dfrac{v\,\Delta t}{2} \qquad v = k\,c\]
\(k\) : facteur de vélocité (≈ 0,66 pour un coaxial, ≈ 0,7 pour une paire torsadée).
| Liaison série | Particularités |
|---|---|
| **RS-232** | asymétrique (référencée à la masse), point à point, quelques mètres |
| **RS-485** | **différentielle** (paire A/B), **multipoint**, jusqu’à ~1 200 m, résistance de terminaison de 120 Ω **aux deux bouts** |`,
pieges:R`!! Oublier le **/2** : l’écho fait l’**aller et le retour**.
!! Mettre une terminaison RS-485 sur chaque esclave : seulement aux **deux extrémités** du bus.`},
{h:'Antennes, gain en dBi et PIRE',
simple:R`Une antenne transforme un signal électrique en onde (et l’inverse). Sa **taille** est liée à la longueur d’onde : un **dipôle demi-onde** mesure environ \(\lambda/2\), une antenne **quart d’onde** \(\lambda/4\) au-dessus d’un plan de masse.
Une antenne ne crée pas de puissance : elle la **concentre** dans certaines directions. Son **gain** se donne en **dBi** (par rapport à une antenne isotrope, qui rayonnerait pareil partout). Plus le gain est fort, plus le **faisceau** (angle d’ouverture à −3 dB) est étroit.`,
memo:R`**PIRE** (puissance isotrope rayonnée équivalente) : ce que l’émetteur « semble » rayonner dans la direction principale.
\[\text{PIRE}_{\text{dBm}} = P_{\text{tx}} + G_{\text{tx}} - L_{\text{câble}}\]
| Grandeur | Unité | Exemple |
|---|---|---|
| \(P_{\text{tx}}\) | dBm | 14 dBm (≈ 25 mW) |
| \(G_{\text{tx}}\) | dBi | antenne patch 8 dBi |
| \(L_{\text{câble}}\) | dB | 1,5 dB de câble et connecteurs |
En Wi-Fi 2,4 GHz, la réglementation européenne limite la PIRE à **20 dBm (100 mW)**.
Bilan complet (Friis en dB) : \(P_{\text{rx}} = \text{PIRE} + G_{\text{rx}} - L_{\text{rx}} - \text{FSPL}\).`,
pieges:R`!! Additionner des **mW** et des **dB** : on additionne des dB entre eux, les mW se convertissent d’abord.
!! Croire qu’une antenne à fort gain « amplifie » : elle **redistribue** la puissance (plus loin dans l’axe, moins sur les côtés).`},
{h:'Codage en bande de base et modulations numériques',
simple:R`Pour transmettre des bits, on envoie des **symboles**. Si chaque symbole porte un seul bit, débit et nombre de symboles par seconde sont égaux. Avec **M** symboles différents (codage **M-aire**), chaque symbole porte \(\log_2 M\) bits : on augmente le débit **sans** augmenter la rapidité.
- **Bande de base** (câble) : le signal est envoyé tel quel. **NRZ** : un niveau par bit. **Manchester** : une transition au milieu de chaque bit (l’horloge se récupère facilement, mais le spectre est deux fois plus large).
- **Sur porteuse** (radio) : on modifie l’**amplitude** (ASK), la **fréquence** (FSK, utilisée par Bluetooth), la **phase** (PSK) ou amplitude **et** phase (**QAM**, utilisée par le Wi-Fi).`,
memo:R`\[D = R \log_2 M \qquad \eta = \dfrac{D}{B}\]
| Grandeur | Unité | Sens |
|---|---|---|
| \(D\) : débit binaire | bit/s | bits transmis par seconde |
| \(R\) : rapidité de modulation | bauds | symboles par seconde |
| \(M\) : valence | — | nombre de symboles possibles |
| \(\eta\) : efficacité spectrale | bit/s/Hz | débit par hertz de bande occupée |
| Modulation | Bits par symbole | Constellation |
|---|---|---|
| BPSK | 1 | 2 points |
| QPSK | 2 | 4 points |
| 16-QAM | 4 | 16 points |
| 64-QAM | 6 | 64 points |
| 256-QAM | 8 | 256 points (Wi-Fi 5) |
**OFDM** (Wi-Fi, 4G, 5G) : le débit est réparti sur de **nombreuses sous-porteuses** proches et orthogonales ; chacune est modulée (QAM) lentement, ce qui résiste aux échos (trajets multiples).`,
pieges:R`!! Confondre **bauds** et **bit/s** : ils ne sont égaux que si un symbole = un bit.
!! Plus de points dans la constellation = plus de débit, mais il faut un **meilleur rapport signal sur bruit** (les points sont plus serrés).`},
{h:'Régime sinusoïdal, déphasage et impédances',
simple:R`Une tension sinusoïdale s’écrit \(u(t) = \hat{U}\sin(\omega t + \varphi)\) : \(\hat{U}\) est l’**amplitude**, \(\omega = 2\pi f\) la **pulsation** (rad/s), \(\varphi\) la **phase à l’origine**. Deux signaux de même fréquence décalés dans le temps de \(\Delta t\) sont **déphasés**.
En notation complexe, chaque dipôle a une **impédance** \(\underline{Z}\) ; la loi d’Ohm devient \(\underline{U} = \underline{Z}\,\underline{I}\).`,
memo:R`\[\varphi = 2\pi\,\dfrac{\Delta t}{T}\ \ (\text{rad}) \qquad \varphi = 360 \times \dfrac{\Delta t}{T}\ \ (\text{degrés})\]
| Dipôle | Impédance | Basse fréquence | Haute fréquence |
|---|---|---|---|
| Résistance | \(\underline{Z}_R = R\) | \(R\) | \(R\) |
| Bobine | \(\underline{Z}_L = jL\omega\) | court-circuit (fil) | circuit ouvert |
| Condensateur | \(\underline{Z}_C = \dfrac{1}{jC\omega}\) | circuit ouvert | court-circuit (fil) |
**Puissance active** (en watts) : \(P = U_{\text{eff}}\,I_{\text{eff}}\cos\varphi\) ; puissance apparente \(S = U_{\text{eff}}\,I_{\text{eff}}\) (en VA).`,
pieges:R`!! Utiliser \(f\) au lieu de \(\omega = 2\pi f\) dans \(jL\omega\) ou \(1/(jC\omega)\).
!! Calculer \(P = U I\) en alternatif sans le facteur \(\cos\varphi\).`},
{h:'Modèle de Thévenin et adaptation d’impédance',
simple:R`Toute source réelle (pile, alimentation, sortie d’un capteur, émetteur radio) peut se modéliser par une **source idéale** \(E\) en série avec une **résistance interne** \(R_g\). Plus on lui demande de courant, plus la tension à ses bornes baisse.
- **Adaptation en tension** : on veut récupérer la tension sans la déformer → l’entrée qui reçoit doit avoir une résistance **très grande** devant \(R_g\) (entrée de CAN, oscilloscope à 1 MΩ).
- **Adaptation en puissance** : on veut transférer le **maximum de puissance** → charge **égale** à \(R_g\) (antennes et câbles 50 Ω).`,
memo:R`\[U = E - R_g\,I \qquad P_{\max} = \dfrac{E^{2}}{4R_g}\ \ \text{quand}\ R_{\text{ch}} = R_g\]
Tension reçue par une entrée de résistance \(R_e\) : \(U_e = E\,\dfrac{R_e}{R_e + R_g}\).`,
pieges:R`!! Oublier la chute de tension dans \(R_g\) quand le courant augmente.`},
{h:'Filtres : nature, ordre, gabarit et diagramme de Bode',
simple:R`Un filtre laisse passer certaines fréquences et en atténue d’autres : **passe-bas**, **passe-haut**, **passe-bande**, **coupe-bande**. Le **diagramme de Bode** trace le gain \(G = 20\log|\underline{T}|\) (en dB) en fonction de la fréquence (échelle logarithmique).
La **fréquence de coupure** est celle où le gain a baissé de **3 dB** par rapport au gain maximal. L’**ordre** se lit sur la pente : un filtre d’ordre 1 descend de 20 dB par décade, un filtre d’ordre 2 de 40 dB par décade.`,
memo:R`Passe-bas d’ordre 1 (RC) :
\[\underline{T} = \dfrac{T_0}{1 + j\,\dfrac{f}{f_c}} \qquad f_c = \dfrac{1}{2\pi RC} \qquad G = 20\log T_0 - 10\log\left(1 + \left(\dfrac{f}{f_c}\right)^{2}\right)\]
| Ordre | Pente (au-delà de \(f_c\)) | Gain à \(10 f_c\) (passe-bas, \(T_0 = 1\)) |
|---|---|---|
| 1 | −20 dB/décade (−6 dB/octave) | ≈ −20 dB |
| 2 | −40 dB/décade (−12 dB/octave) | ≈ −40 dB |
Amplitude en sortie : \(\hat{U}_s = |\underline{T}|\,\hat{U}_e\). Un **gabarit** fixe les zones interdites : il suffit que la courbe de gain reste dans les zones permises.`,
pieges:R`!! Lire \(f_c\) à −3 dB **sous le gain maximal**, pas à −3 dB absolu si \(T_0 \neq 1\).
!! Confondre décade (×10) et octave (×2).`},
{h:'Réponse à un échelon : constante de temps et temps de réponse',
simple:R`On applique brusquement une tension constante (un **échelon**) à l’entrée et on regarde la sortie. Il y a un **régime transitoire** (la sortie évolue) puis un **régime établi** (elle ne bouge plus).
- **Premier ordre** (circuit RC, capteur de température) : la sortie monte tout de suite, sans dépasser. La tangente à l’origine n’est pas horizontale.
- **Second ordre** : la tangente à l’origine est **horizontale** et la sortie peut **dépasser** sa valeur finale avant de s’y stabiliser.`,
memo:R`Premier ordre :
\[s(t) = S_\infty\left(1 - e^{-t/\tau}\right) \qquad \tau = RC \qquad t_{5\%} \approx 3\tau\]
- à \(t = \tau\), la sortie atteint **63 %** de sa valeur finale ;
- amplification statique : \(T_0 = \dfrac{S_\infty}{E}\) (sortie finale divisée par l’échelon d’entrée).`,
pieges:R`!! Lire \(\tau\) à 50 % : c’est à **63 %**.
!! Confondre temps de réponse à 5 % (≈ 3τ) et constante de temps.`},
{h:'Filtrage numérique : équations de récurrence, RIF et RII',
simple:R`Un filtre numérique calcule chaque échantillon de sortie \(y_n\) à partir des échantillons d’entrée \(x_n, x_{n-1}, \ldots\) et, parfois, des sorties précédentes.
- **Non récursif** : \(y_n\) ne dépend que des entrées → filtre **RIF** (réponse impulsionnelle finie), **toujours stable**.
- **Récursif** : \(y_n\) dépend aussi de \(y_{n-1}\) → filtre **RII** (réponse impulsionnelle infinie), qui **peut être instable**.
Sa courbe d’amplification ne se trace que jusqu’à \(f_e/2\) : au-delà, le théorème de Shannon n’est plus respecté.`,
memo:R`| Type | Exemple | Stabilité |
|---|---|---|
| RIF (moyenne sur 2 points) | \(y_n = \dfrac{x_n + x_{n-1}}{2}\) | toujours stable |
| RII (lissage exponentiel) | \(y_n = a\,y_{n-1} + (1 - a)\,x_n\) | stable si \(|a| < 1\) |
Schéma : un bloc **retard** (une période d’échantillonnage), des **multiplieurs** par les coefficients, un **additionneur**.`,
pieges:R`!! Oublier que le RII réutilise sa propre sortie : c’est ce bouclage qui peut le rendre instable.`},
{h:'Systèmes asservis : performances, correcteurs P et PI',
simple:R`Un système **asservi** mesure en permanence sa sortie et la compare à la **consigne** : l’**écart** \(\varepsilon\) commande un **correcteur**, qui agit sur l’actionneur. On sépare la **partie commande** (signaux faibles : microcontrôleur, automate) et la **partie puissance** (relais, transistor, variateur qui alimente le moteur ou le chauffage).`,
memo:R`| Performance | Ce qu’on regarde |
|---|---|
| **Stabilité** | la sortie se stabilise (pas d’oscillations qui grandissent) |
| **Précision** | erreur statique \(\varepsilon_\infty = \text{consigne} - \text{sortie finale}\) |
| **Rapidité** | temps de réponse à 5 % |
| **Dépassement** | de combien la sortie dépasse la consigne avant de se stabiliser |
| Correcteur | Effet |
|---|---|
| **P** (proportionnel, gain \(K_p\)) | \(K_p\) grand : plus rapide, plus précis, mais risque d’oscillations ; une **erreur statique subsiste** |
| **PI** (proportionnel + intégral) | l’intégrale **annule l’erreur statique** ; peut augmenter le dépassement |`,
pieges:R`!! Croire qu’un correcteur P seul peut ramener l’erreur statique à zéro.`},
{h:'Énergie, autonomie, pont de Wheatstone et profondeur mémoire',
simple:R`- **Résistances** : en série elles s’additionnent ; en parallèle, la résistance équivalente est **plus petite** que la plus petite des deux.
- **Énergie** : une puissance pendant une durée. L’**autonomie** d’une batterie se calcule à partir de sa **capacité** (en mAh) et du **courant moyen** consommé.
- **Profondeur mémoire** d’un oscilloscope ou d’un système d’acquisition : le nombre d’échantillons qu’il peut stocker. Avec la fréquence d’échantillonnage, elle fixe la **durée observable**.`,
memo:R`\[R_{\text{série}} = R_1 + R_2 \qquad R_{\text{parallèle}} = \dfrac{R_1 R_2}{R_1 + R_2}\]
\[E = P\,t \qquad t_{\text{autonomie}} = \dfrac{C}{I_{\text{moy}}} \qquad t_{\text{obs}} = \dfrac{N}{f_e}\]
**Pont de Wheatstone** (capteur résistif : jauge, sonde Pt100) : quatre résistances en losange, alimentées par \(E\). Le pont est **équilibré** (tension de sortie nulle) quand \(\dfrac{R_1}{R_2} = \dfrac{R_3}{R_4}\) ; quand la résistance du capteur varie, la petite tension de déséquilibre traduit cette variation et peut être amplifiée avant le CAN.`,
pieges:R`!! Mélanger mAh et Ah, ou Wh et J (\(1\,\text{Wh} = 3600\,\text{J}\)).`}
  );
  REV.more('phys', [
[1,'Longueur d’onde du Wi-Fi','Un point d’accès émet sur 2,4 GHz et sur 5,5 GHz.',R`Calculer la longueur d’onde dans l’air pour chaque bande.`,R`Plus la fréquence est grande, plus la longueur d’onde est petite.`,R`\(\lambda = c/f\) avec \(c = 3 \times 10^{8}\,\text{m/s}\).`,R`\[\begin{aligned}\lambda_{2,4} &= \dfrac{3 \times 10^{8}}{2{,}4 \times 10^{9}} = 0{,}125\,\text{m} = 12{,}5\,\text{cm}\\ \lambda_{5,5} &= \dfrac{3 \times 10^{8}}{5{,}5 \times 10^{9}} \approx 0{,}0545\,\text{m} \approx 5{,}5\,\text{cm}\end{aligned}\]`,2],
[2,'Domaines du spectre','Un capteur LoRa émet à 868 MHz ; une liaison fibre utilise 1310 nm.',R`Calculer la longueur d’onde de LoRa et la fréquence de la lumière de la fibre ; dans quel domaine se trouve chacune ?`,R`Utilise \(\lambda = c/f\) dans les deux sens.`,R`1310 nm = \(1{,}31 \times 10^{-6}\) m.`,R`\[\begin{aligned}\lambda_{\text{LoRa}} &= \dfrac{3 \times 10^{8}}{868 \times 10^{6}} \approx 0{,}346\,\text{m} &&\text{(ondes radio)}\\ f_{\text{fibre}} &= \dfrac{3 \times 10^{8}}{1{,}31 \times 10^{-6}} \approx 2{,}29 \times 10^{14}\,\text{Hz} &&\text{(infrarouge)}\end{aligned}\]`,2],
[2,'Antennes mal orientées','Dans un atelier, la passerelle a une antenne verticale ; un capteur a été fixé avec son antenne à l’horizontale. Le signal reçu est très faible alors que la distance est courte.',R`Proposer une explication et une solution.`,R`Pense à la direction du champ électrique.`,R`Polarisation.`,R`Les deux antennes ont des **polarisations croisées** (verticale / horizontale) : l’onde émise est mal captée. Solution : **orienter les deux antennes de la même façon** (ici verticalement).`,1],
[2,'Localiser une coupure','Un réflectomètre envoie une impulsion dans un câble à paires torsadées (facteur de vélocité 0,7). L’écho revient 400 ns plus tard, avec le **même signe** que l’impulsion.',R`À quelle distance se trouve le défaut ? De quel type de défaut s’agit-il ?`,R`L’écho fait l’aller-retour.`,R`\(L = v\,\Delta t / 2\) avec \(v = 0{,}7c\).`,R`\[\begin{aligned}v &= 0{,}7 \times 3 \times 10^{8} = 2{,}1 \times 10^{8}\,\text{m/s}\\ L &= \dfrac{v\,\Delta t}{2} = \dfrac{2{,}1 \times 10^{8} \times 400 \times 10^{-9}}{2} = 42\,\text{m}\end{aligned}\]
Écho de même signe → **circuit ouvert** (câble coupé) à environ **42 m**.`,3],
[1,'Lire un chronogramme de ligne','Un échelon de 2 V est envoyé dans un câble coaxial de 50 Ω. Trois essais : (a) le palier reste à 2 V ; (b) il passe à 4 V après l’aller-retour ; (c) il retombe à 0 V.',R`Associer chaque essai à l’état du bout de ligne.`,R`Adaptée, circuit ouvert ou court-circuit ?`,R`Pas d’écho = ligne adaptée.`,R`(a) **adaptée** (charge 50 Ω, pas de réflexion) ; (b) **circuit ouvert** (le signal réfléchi s’ajoute) ; (c) **court-circuit** (le signal réfléchi s’oppose).`,1],
[3,'Bus RS-485 dans un entrepôt','Douze capteurs Modbus doivent être reliés à un automate sur 600 m de longueur.',R`RS-232 ou RS-485 ? Où placer les résistances de terminaison et de quelle valeur ? Pourquoi la transmission différentielle est-elle utile ici ?`,R`Distance, nombre d’appareils, parasites.`,R`Deux terminaisons seulement.`,R`- **RS-485** : liaison **multipoint** (12 esclaves) sur une longue distance (600 m), impossible en RS-232 (point à point, quelques mètres).
- Terminaisons de **120 Ω** aux **deux extrémités** du bus uniquement, pour adapter la ligne et éviter les échos.
- En différentiel, un parasite touche les deux fils **de la même façon** : la différence A − B n’est presque pas modifiée → bonne immunité dans un environnement bruité.`,3],
[1,'Taille d’un dipôle','On fabrique un dipôle demi-onde pour un module radio à 868 MHz.',R`Quelle longueur doit-il avoir ?`,R`Un dipôle demi-onde mesure \(\lambda/2\).`,R`Calcule d’abord \(\lambda\).`,R`\[\begin{aligned}\lambda &= \dfrac{3 \times 10^{8}}{868 \times 10^{6}} \approx 0{,}346\,\text{m}\\ \dfrac{\lambda}{2} &\approx 0{,}173\,\text{m} \approx 17\,\text{cm}\end{aligned}\]`,1],
[2,'PIRE réglementaire','Un point d’accès 2,4 GHz émet 17 dBm ; on lui ajoute une antenne de 6 dBi avec 1 dB de pertes de câble. La PIRE maximale autorisée est de 20 dBm.',R`L’installation est-elle conforme ? Sinon, quelle puissance d’émission régler ?`,R`Additionne les dB.`,R`\(\text{PIRE} = P_{\text{tx}} + G - L\).`,R`\[\text{PIRE} = 17 + 6 - 1 = 22\,\text{dBm} > 20\,\text{dBm}\]
**Non conforme.** Il faut \(P_{\text{tx}} \leq 20 - 6 + 1 = 15\,\text{dBm}\) : régler l’émetteur à **15 dBm** (≈ 32 mW).`,2],
[3,'Bilan d’une liaison point à point',R`Deux bâtiments à 400 m sont reliés en Wi-Fi 5,5 GHz. Émetteur 18 dBm, antennes de 14 dBi de chaque côté, 2 dB de pertes de câble de chaque côté. Sensibilité requise pour le débit voulu : −70 dBm. On donne \(\text{FSPL} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44\).`,R`Calculer la PIRE, l’affaiblissement en espace libre, la puissance reçue et la marge. Conclure.`,R`PIRE, puis pertes en espace libre, puis puissance reçue.`,R`\(20\log(0{,}4) \approx -7{,}96\) ; \(20\log(5500) \approx 74{,}81\).`,R`\[\begin{aligned}\text{PIRE} &= 18 + 14 - 2 = 30\,\text{dBm}\\ \text{FSPL} &= -7{,}96 + 74{,}81 + 32{,}44 \approx 99{,}3\,\text{dB}\\ P_{\text{rx}} &= 30 + 14 - 2 - 99{,}3 = -57{,}3\,\text{dBm}\\ \text{marge} &= -57{,}3 - (-70) = 12{,}7\,\text{dB}\end{aligned}\]
La puissance reçue dépasse la sensibilité de **12,7 dB** : la liaison est **réalisable** avec une bonne marge (pluie, alignement).`,4],
[1,'Débit d’une 16-QAM','Une liaison radio transmet 2 millions de symboles par seconde en 16-QAM.',R`Quel est le débit binaire ?`,R`Combien de bits par symbole en 16-QAM ?`,R`\(\log_2 16 = 4\).`,R`\[D = R\log_2 M = 2 \times 10^{6} \times \log_2 16 = 2 \times 10^{6} \times 4 = 8 \times 10^{6}\,\text{bit/s} = 8\,\text{Mbit/s}\]`,1],
[2,'NRZ ou Manchester ?','Un lien série transmet 10 Mbit/s. On compare un codage NRZ et un codage Manchester.',R`Donner, pour chacun, la rapidité de modulation et l’encombrement approximatif du spectre (premier lobe). Quel avantage apporte le Manchester ?`,R`En Manchester, il y a une transition au milieu de chaque bit.`,R`Encombrement NRZ ≈ D ; Manchester ≈ 2D.`,R`- **NRZ** : 1 symbole par bit → \(R = 10\) Mbauds, encombrement ≈ **10 MHz**.
- **Manchester** : deux demi-bits par bit → spectre environ **deux fois plus large** (≈ **20 MHz**).
- Avantage du Manchester : une transition à **chaque bit**, donc l’horloge se **récupère** facilement et il n’y a pas de composante continue.`,2],
[3,'Choisir une modulation','Un point d’accès adapte sa modulation au rapport signal sur bruit (S/N) mesuré. Doc : 64-QAM exige au moins 25 dB, 16-QAM 18 dB, QPSK 10 dB. La rapidité vaut 20 Mbauds. Un client mesure 21 dB.',R`Quelle modulation est utilisée et quel débit en résulte ? Que se passe-t-il si le client s’éloigne et descend à 12 dB ?`,R`Prends la modulation la plus efficace autorisée par le S/N.`,R`\(D = R\log_2 M\).`,R`À 21 dB : 64-QAM est exclue (25 dB), **16-QAM** convient :
\[D = 20 \times 10^{6} \times \log_2 16 = 80\,\text{Mbit/s}\]
À 12 dB : seule la **QPSK** reste possible :
\[D = 20 \times 10^{6} \times \log_2 4 = 40\,\text{Mbit/s}\]
Le débit est **divisé par 2** : plus de points dans la constellation exige un meilleur S/N.`,3],
[1,'Mesurer un déphasage','À l’oscilloscope, deux sinusoïdes de période 2 ms sont décalées de 0,5 ms.',R`Calculer le déphasage en degrés et en radians.`,R`Le déphasage est la fraction de période multipliée par 360° (ou \(2\pi\)).`,R`\(\Delta t / T = 0{,}25\).`,R`\[\begin{aligned}\varphi &= 360 \times \dfrac{0{,}5}{2} = 90^{\circ}\\ \varphi &= 2\pi \times \dfrac{0{,}5}{2} = \dfrac{\pi}{2}\,\text{rad} \approx 1{,}57\,\text{rad}\end{aligned}\]`,1],
[2,'Un condensateur en BF et en HF','Un condensateur de découplage de 100 nF est placé sur l’alimentation d’une carte réseau.',R`Calculer le module de son impédance à 1 kHz et à 10 MHz. Conclure sur son rôle.`,R`\(|\underline{Z}_C| = \dfrac{1}{C\omega}\) avec \(\omega = 2\pi f\).`,R`Calcule d’abord \(\omega\) dans chaque cas.`,R`\[\begin{aligned}|\underline{Z}_C|_{1\,\text{kHz}} &= \dfrac{1}{100 \times 10^{-9} \times 2\pi \times 10^{3}} \approx 1592\,\Omega\\ |\underline{Z}_C|_{10\,\text{MHz}} &= \dfrac{1}{100 \times 10^{-9} \times 2\pi \times 10^{7}} \approx 0{,}16\,\Omega\end{aligned}\]
En HF le condensateur est presque un **court-circuit** : il **dérive vers la masse** les parasites rapides, sans gêner la tension continue (en BF, c’est un circuit ouvert).`,2],
[2,'Puissance d’une alimentation de baie',R`Une alimentation de baie sous 230 V absorbe un courant efficace de 2,5 A, avec un facteur de puissance \(\cos\varphi = 0{,}9\).`,R`Calculer la puissance active et la puissance apparente.`,R`La puissance active tient compte du \(\cos\varphi\).`,R`\(P = U I \cos\varphi\) et \(S = U I\).`,R`\[\begin{aligned}S &= 230 \times 2{,}5 = 575\,\text{VA}\\ P &= 575 \times 0{,}9 = 517{,}5\,\text{W}\end{aligned}\]`,2],
[1,'Une alimentation qui chute',R`Une alimentation est modélisée par \(E = 12\,\text{V}\) et \(R_g = 0{,}5\,\Omega\). Un switch PoE lui demande 2 A.`,R`Quelle tension reçoit le switch ?`,R`La tension baisse de \(R_g I\).`,R`\(U = E - R_g I\).`,R`\[U = E - R_g I = 12 - 0{,}5 \times 2 = 11\,\text{V}\]`,1],
[2,'Adaptation d’un émetteur','Un générateur de test a une f.é.m. de 2 V et une résistance interne de 50 Ω.',R`Quelle charge choisir pour recevoir le maximum de puissance ? Calculer cette puissance.`,R`Adaptation en puissance : charge égale à \(R_g\).`,R`\(P_{\max} = E^{2}/(4R_g)\).`,R`Charge de **50 Ω**, puis :
\[P_{\max} = \dfrac{E^{2}}{4R_g} = \dfrac{2^{2}}{4 \times 50} = 0{,}02\,\text{W} = 20\,\text{mW}\]`,2],
[3,'Erreur due à la résistance d’entrée','Un capteur se comporte comme une source de 2,000 V avec 1 kΩ de résistance interne. On le relie (a) à une entrée de 10 kΩ, (b) à une entrée de 1 MΩ.',R`Calculer la tension lue dans les deux cas et l’erreur relative. Conclure.`,R`Diviseur de tension entre \(R_g\) et \(R_e\).`,R`\(U_e = E\,R_e/(R_e + R_g)\).`,R`\[\begin{aligned}U_{(a)} &= 2 \times \dfrac{10}{10 + 1} \approx 1{,}818\,\text{V} &&\text{erreur} \approx 9{,}1\,\%\\ U_{(b)} &= 2 \times \dfrac{1000}{1000 + 1} \approx 1{,}998\,\text{V} &&\text{erreur} \approx 0{,}1\,\%\end{aligned}\]
Pour **mesurer une tension**, l’entrée doit être de résistance **très grande** devant \(R_g\) (adaptation en tension).`,3],
[1,'Reconnaître un filtre',R`On donne trois transmittances : \(\underline{T}_1 = \dfrac{1}{1 + j\,f/f_c}\), \(\underline{T}_2 = \dfrac{j\,f/f_c}{1 + j\,f/f_c}\), \(\underline{T}_3 = \dfrac{1}{1 + 2jm\,f/f_0 - (f/f_0)^{2}}\).`,R`Donner la nature et l’ordre de chaque filtre.`,R`Regarde ce que devient \(\underline{T}\) quand \(f \to 0\) et \(f \to \infty\).`,R`La plus haute puissance de \(f\) au dénominateur donne l’ordre.`,R`- \(\underline{T}_1\) : \(T \to 1\) en BF, \(\to 0\) en HF → **passe-bas d’ordre 1**.
- \(\underline{T}_2\) : \(T \to 0\) en BF, \(\to 1\) en HF → **passe-haut d’ordre 1**.
- \(\underline{T}_3\) : \(T \to 1\) en BF, \(\to 0\) en HF, terme en \(f^{2}\) → **passe-bas d’ordre 2**.`,1],
[2,'Atténuer un parasite',R`Un passe-bas RC d’ordre 1 (\(T_0 = 1\), \(f_c = 1\,\text{kHz}\)) reçoit un parasite sinusoïdal de 10 kHz et d’amplitude 0,5 V.`,R`Calculer le gain à 10 kHz et l’amplitude du parasite en sortie.`,R`\(|\underline{T}| = 1/\sqrt{1 + (f/f_c)^{2}}\).`,R`\(f/f_c = 10\).`,R`\[\begin{aligned}|\underline{T}| &= \dfrac{1}{\sqrt{1 + 10^{2}}} = \dfrac{1}{\sqrt{101}} \approx 0{,}0995\\ G &= 20\log(0{,}0995) \approx -20\,\text{dB}\\ \hat{U}_s &= 0{,}0995 \times 0{,}5 \approx 0{,}05\,\text{V}\end{aligned}\]
Le parasite est divisé par environ **10** (pente de −20 dB par décade).`,2],
[3,'Vérifier un gabarit',R`Cahier des charges d’un filtre anti-repliement : gain ≥ −3 dB jusqu’à 1 kHz, et atténuation d’au moins 30 dB à partir de 50 kHz. On propose un passe-bas RC d’ordre 1 avec \(f_c = 1\,\text{kHz}\).`,R`Le filtre respecte-t-il le gabarit ?`,R`Calcule le gain à 1 kHz et à 50 kHz.`,R`\(G = -10\log(1 + (f/f_c)^{2})\).`,R`\[\begin{aligned}G(1\,\text{kHz}) &= -10\log(1 + 1) \approx -3{,}0\,\text{dB}\\ G(50\,\text{kHz}) &= -10\log(1 + 50^{2}) = -10\log(2501) \approx -34{,}0\,\text{dB}\end{aligned}\]
Les deux exigences sont tenues (−3 dB à 1 kHz, atténuation de 34 dB ≥ 30 dB à 50 kHz) : le filtre **respecte le gabarit**, de justesse à 1 kHz.`,3],
[1,'Charge d’un condensateur',R`Un circuit RC de temporisation utilise \(R = 10\,\text{k}\Omega\) et \(C = 1\,\mu\text{F}\).`,R`Calculer la constante de temps et le temps de réponse à 5 %.`,R`\(\tau = RC\) et \(t_{5\%} \approx 3\tau\).`,R`Attention aux puissances de 10.`,R`\[\begin{aligned}\tau &= RC = 10 \times 10^{3} \times 1 \times 10^{-6} = 0{,}01\,\text{s} = 10\,\text{ms}\\ t_{5\%} &\approx 3\tau = 30\,\text{ms}\end{aligned}\]`,1],
[2,'Lire τ sur une courbe','La sonde de température d’une baie répond à un échelon : sa sortie passe de 0 à 3,3 V. On relève 2,08 V à t = 4 s.',R`Déterminer la constante de temps, le temps de réponse à 5 % et l’amplification statique si l’échelon d’entrée équivaut à 5 V.`,R`Quel pourcentage de la valeur finale représente 2,08 V ?`,R`63 % de 3,3 V.`,R`\[\begin{aligned}0{,}63 \times 3{,}3 &\approx 2{,}08\,\text{V} \Rightarrow \tau = 4\,\text{s}\\ t_{5\%} &\approx 3\tau = 12\,\text{s}\\ T_0 &= \dfrac{3{,}3}{5} = 0{,}66\end{aligned}\]`,2],
[3,'Premier ou second ordre ?','Un ventilateur régulé reçoit une consigne de vitesse. Sa vitesse démarre avec une tangente horizontale, monte jusqu’à 2 240 tr/min, puis se stabilise à 2 000 tr/min au bout de 1,5 s.',R`Le système est-il du premier ou du second ordre ? Calculer le dépassement en pourcentage.`,R`Tangente horizontale et dépassement : quel ordre ?`,R`Dépassement = (maximum − valeur finale) / valeur finale.`,R`Tangente à l’origine **horizontale** et **dépassement** → **second ordre**.
\[D = \dfrac{2240 - 2000}{2000} = 0{,}12 = 12\,\%\]`,3],
[1,'RIF ou RII ?',R`Deux filtres numériques : (A) \(y_n = 0{,}25\,x_n + 0{,}5\,x_{n-1} + 0{,}25\,x_{n-2}\) ; (B) \(y_n = 0{,}8\,y_{n-1} + 0{,}2\,x_n\).`,R`Préciser pour chacun s’il est récursif, son type (RIF ou RII) et s’il est forcément stable.`,R`La sortie dépend-elle des sorties précédentes ?`,R`Le coefficient devant \(y_{n-1}\) décide de la stabilité.`,R`- (A) : seulement des entrées → **non récursif**, **RIF**, **toujours stable**.
- (B) : dépend de \(y_{n-1}\) → **récursif**, **RII** ; stable ici car \(|0{,}8| < 1\).`,1],
[2,'Réponse d’un lissage',R`Le filtre \(y_n = 0{,}5\,y_{n-1} + 0{,}5\,x_n\) reçoit un échelon : \(x_n = 1\) pour \(n \geq 0\), avec \(y_{-1} = 0\).`,R`Calculer \(y_0\), \(y_1\), \(y_2\), \(y_3\). Vers quelle valeur tend la sortie ?`,R`Calcule pas à pas en réutilisant la sortie précédente.`,R`Commence par \(y_0 = 0{,}5 \times 0 + 0{,}5 \times 1\).`,R`\[\begin{aligned}y_0 &= 0{,}5 \times 0 + 0{,}5 \times 1 = 0{,}5\\ y_1 &= 0{,}5 \times 0{,}5 + 0{,}5 = 0{,}75\\ y_2 &= 0{,}5 \times 0{,}75 + 0{,}5 = 0{,}875\\ y_3 &= 0{,}5 \times 0{,}875 + 0{,}5 = 0{,}9375\end{aligned}\]
La sortie **tend vers 1** (gain statique de 1), comme un premier ordre.`,2],
[3,'Un filtre qui diverge',R`On programme par erreur \(y_n = 1{,}2\,y_{n-1} + x_n\) avec \(x_0 = 1\), puis \(x_n = 0\), et \(y_{-1} = 0\).`,R`Calculer les cinq premières sorties et conclure.`,R`Il n’y a plus d’entrée après \(n = 0\) : seule la récurrence agit.`,R`Chaque sortie est multipliée par 1,2.`,R`\[y_0 = 1,\ y_1 = 1{,}2,\ y_2 = 1{,}44,\ y_3 \approx 1{,}73,\ y_4 \approx 2{,}07\]
La sortie **grandit sans fin** alors que l’entrée est nulle : le filtre RII est **instable**, car \(|1{,}2| > 1\).`,3],
[1,'Les éléments d’une régulation','La température d’une salle serveurs est régulée : une sonde mesure la température, un automate la compare à 22 °C et commande la climatisation via un variateur.',R`Identifier la consigne, le capteur, le correcteur, l’actionneur, puis ce qui relève de la commande et ce qui relève de la puissance.`,R`Qui mesure ? Qui décide ? Qui agit ?`,R`La partie puissance alimente la climatisation.`,R`- **Consigne** : 22 °C ; **capteur** : la sonde ; **correcteur** : le programme de l’automate ; **actionneur** : la climatisation.
- **Partie commande** : automate et sonde (signaux faibles) ; **partie puissance** : variateur qui alimente le compresseur.`,1],
[2,'Erreur statique','Avec un correcteur proportionnel, la température se stabilise à 21,2 °C pour une consigne de 22 °C.',R`Calculer l’erreur statique (absolue et relative). Que changerait un correcteur PI ?`,R`Erreur statique = consigne − valeur finale.`,R`Relative : divisée par la consigne.`,R`\[\begin{aligned}\varepsilon_\infty &= 22 - 21{,}2 = 0{,}8\,^{\circ}\text{C}\\ \dfrac{\varepsilon_\infty}{22} &\approx 0{,}036 = 3{,}6\,\%\end{aligned}\]
Un correcteur **PI** ajoute une action intégrale qui **annule l’erreur statique** (la température finirait à 22 °C), au prix d’un dépassement possible.`,2],
[1,'Deux résistances en parallèle','Deux résistances de terminaison de 120 Ω sont placées aux deux bouts d’un bus RS-485.',R`Quelle résistance équivalente « voit » l’émetteur entre A et B ?`,R`En parallèle, la résistance équivalente diminue.`,R`\(R_1 R_2/(R_1 + R_2)\).`,R`\[R_{\text{éq}} = \dfrac{120 \times 120}{120 + 120} = 60\,\Omega\]`,1],
[2,'Autonomie d’un capteur','Un capteur IoT consomme en moyenne 12 mA. Sa batterie a une capacité de 2600 mAh, dont on n’utilise que 80 %.',R`Calculer son autonomie en heures puis en jours.`,R`Autonomie = capacité utilisable / courant moyen.`,R`Capacité utile : \(0{,}8 \times 2600\,\text{mAh}\).`,R`\[\begin{aligned}C_{\text{utile}} &= 0{,}8 \times 2600 = 2080\,\text{mAh}\\ t &= \dfrac{2080}{12} \approx 173\,\text{h} \approx 7{,}2\,\text{jours}\end{aligned}\]`,2],
[2,'Profondeur mémoire',R`Un oscilloscope échantillonne à 1 GS/s (\(10^{9}\) échantillons par seconde) et dispose d’une profondeur mémoire de 10 000 points.`,R`Quelle durée de signal peut-il enregistrer ? Et à 10 MS/s ?`,R`Durée = nombre de points / fréquence d’échantillonnage.`,R`\(t = N / f_e\).`,R`\[\begin{aligned}t_{1\,\text{GS/s}} &= \dfrac{10^{4}}{10^{9}} = 10^{-5}\,\text{s} = 10\,\mu\text{s}\\ t_{10\,\text{MS/s}} &= \dfrac{10^{4}}{10^{7}} = 10^{-3}\,\text{s} = 1\,\text{ms}\end{aligned}\]
Pour observer longtemps, il faut **baisser** la fréquence d’échantillonnage (en respectant Shannon) ou augmenter la profondeur mémoire.`,2]
  ]);
  REV.physE4 = { presets: [
    { name: 'Partie physique de l’E4 (1 h 30)', phases: [{ name: 'Physique (30 pts)', min: 90, at: [[5, 'Sujet lu en entier, questions indépendantes repérées'], [30, 'Un tiers du temps : avance sur ce que tu sais faire'], [60, 'Reste 30 min : termine les calculs en cours'], [80, 'Reste 10 min : relis unités, arrondis et conclusions']] }],
      note: 'Durée conseillée par le règlement de l’épreuve : 1 h 30 pour la physique sur les 6 h de l’E4.' },
    { name: 'E4 complète (6 h) : domaine professionnel puis physique', auto: true, phases: [
      { name: 'Domaine professionnel (70 pts)', min: 270, at: [[15, 'Sujet parcouru, parties choisies'], [135, 'Mi-parcours du domaine professionnel'], [-20, 'Termine la partie en cours et relis']] },
      { name: 'Physique (30 pts)', min: 90, at: [[5, 'Sujet de physique lu en entier'], [-10, 'Relis unités, arrondis et conclusions']] }],
      note: 'Répartition conseillée 4 h 30 + 1 h 30. L’ordre est libre : tu peux commencer par la physique.' },
  ] };
  REV.flash.push(
    ['phys', 'Longueur d’onde', R`\(\lambda = \dfrac{c}{f}\), avec \(c = 3 \times 10^{8}\,\text{m/s}\) (dans le vide ou l’air).`],
    ['phys', 'Écho de réflectométrie', R`\(L = \dfrac{v\,\Delta t}{2}\), avec \(v = k\,c\) (aller-retour).`],
    ['phys', 'PIRE', R`\(\text{PIRE} = P_{\text{tx}} + G_{\text{tx}} - L_{\text{câble}}\) (en dBm) ; Wi-Fi 2,4 GHz : 20 dBm max.`],
    ['phys', 'Débit et rapidité', R`\(D = R\log_2 M\) : débit (bit/s) = rapidité (bauds) × bits par symbole.`],
    ['phys', 'Bits par symbole en 64-QAM', R`\(\log_2 64 = 6\) bits.`],
    ['phys', 'Impédance d’un condensateur', R`\(\underline{Z}_C = \dfrac{1}{jC\omega}\) : circuit ouvert en BF, court-circuit en HF.`],
    ['phys', 'Puissance active en alternatif', R`\(P = U_{\text{eff}}\,I_{\text{eff}}\cos\varphi\)`],
    ['phys', 'Adaptation en puissance', R`Charge égale à \(R_g\) : \(P_{\max} = \dfrac{E^{2}}{4R_g}\).`],
    ['phys', 'Pente d’un filtre d’ordre 1 / ordre 2', '−20 dB/décade ; −40 dB/décade.'],
    ['phys', 'Premier ordre : τ et temps de réponse', R`63 % de la valeur finale à \(t = \tau\) ; \(t_{5\%} \approx 3\tau\).`],
    ['phys', 'RIF ou RII ?', 'RIF : non récursif, toujours stable. RII : récursif (utilise y(n−1)), peut être instable.'],
    ['phys', 'Correcteur PI', 'L’action intégrale annule l’erreur statique.'],
    ['phys', 'Durée observable', R`\(t = \dfrac{N}{f_e}\) (profondeur mémoire / fréquence d’échantillonnage).`],
    ['phys', 'Répartition de l’E4', 'Domaine professionnel : 4 h 30, 70 pts. Physique : 1 h 30, 30 pts.']
  );
  REV.quiz.push(
    ['phys', 'La longueur d’onde du Wi-Fi à 2,4 GHz vaut environ…', ['1,25 m', '12,5 cm', '1,25 cm', '125 m'], 1, R`\(\lambda = 3 \times 10^{8} / 2{,}4 \times 10^{9} = 0{,}125\,\text{m}\).`],
    ['phys', 'En 16-QAM à 5 Mbauds, le débit binaire vaut…', ['5 Mbit/s', '16 Mbit/s', '20 Mbit/s', '80 Mbit/s'], 2, R`\(D = 5 \times 10^{6} \times \log_2 16 = 20\,\text{Mbit/s}\).`],
    ['phys', 'Un filtre d’ordre 2 a une pente de…', ['−6 dB/décade', '−20 dB/décade', '−40 dB/décade', '−3 dB/décade'], 2, '−20 dB par décade et par ordre.'],
    ['phys', 'Un écho de même signe en réflectométrie indique…', ['un court-circuit', 'un circuit ouvert', 'une ligne adaptée', 'une fibre'], 1, 'Le circuit ouvert renvoie le signal sans l’inverser.'],
    ['phys', 'La partie physique de l’E4 est notée sur…', ['20 points', '30 points', '40 points', '70 points'], 1, '30 points, en 1 h 30 conseillée.'],
    ['phys', 'Un filtre RIF est…', ['toujours stable', 'toujours instable', 'récursif', 'analogique'], 0, 'Sans bouclage sur la sortie, il ne peut pas diverger.']
  );
})();
