/* ===================== PHYSIQUE ===================== */
REV.add('phys',{
name:'Physique appliquée (1 h 30)',abbr:'PHY',color:'#a3e635',cov:'part',
desc:'Signaux (période, fréquence, valeurs moyenne et efficace, spectre), débit binaire, dB / dBm, gains en chaîne, bilan de liaison, pertes en espace libre, atténuation des câbles et fibres, CAN (quantum, résolution), filtres, Shannon, PWM, impulsions / débitmètre, incertitudes. Tes cours PhysicSensei + fibre optique + fiches savoir.',
fiche:[
{h:'Caractéristiques d’un signal',cov:'cours',
simple:R`Un signal, c’est **une grandeur qui bouge dans le temps** (une tension qui monte et descend). S’il **se répète** identique, il est **périodique** {{cours:Caractéristiques des signaux}}.
- **Période T** (s) = **durée d’un motif** (le temps d’un tour de manège). **Fréquence f = 1/T** (Hz) = **nombre de tours par seconde**. **Pulsation ω = 2πf** (rad/s).
- **Valeur crête-à-crête** Vpp = max − min ; **amplitude** A = (max − min)/2.
- **Valeur moyenne** = la hauteur d’eau si on « aplatit » les vagues (aire algébrique / T).
- **Valeur efficace** (RMS) = la tension **continue** qui chaufferait autant une résistance. Pour une sinusoïde : **Ueff = Umax / √2**.
Théorème de **Fourier** : tout signal périodique = sa **valeur moyenne** + une somme de **sinusoïdes** de fréquences **f₀, 2f₀, 3f₀…** (le **fondamental** et les **harmoniques**). Le **spectre** montre l’amplitude de chacune.`,
exam:R`- « **Déterminer** T, f, Umax, Upp, Umoy, Ueff à partir de l’oscillogramme » → lire les divisions × calibres.
- « **Identifier le rang** d’une harmonique » → fₙ / f₀.
- « **Calculer l’encombrement spectral** » → fmax − fmin des raies non nulles.`,
memo:R`| Signal | Valeur moyenne | Valeur efficace |
|---|---|---|
| Sinusoïde d’amplitude A (sans décalage) | 0 | A / √2 ≈ 0,707 A |
| Carré alternatif ±A | 0 | A |
| Carré 0 / Vmax, rapport cyclique α | α·Vmax | Vmax·√α |
| Triangle d’amplitude A | 0 | A / √3 |
| Signal avec composante continue ū | ū | √(ū² + Ueff,alt²) |
- Depuis un spectre : **Ueff = √( ū² + Σ (Aₙ/√2)² )** (Aₙ amplitudes des harmoniques).
- s(t) = A·sin(2πft + φ) : A amplitude, f fréquence, φ phase.`,
pieges:R`!! Lire la période sur **un motif complet**, pas sur une demi-période.
!! Un multimètre « non TRMS » donne une valeur efficace fausse pour un signal non sinusoïdal.`},
{h:'Décibels : gain, dBV, dBm',cov:'cours',
simple:R`Le **décibel**, c’est **une échelle qui transforme les multiplications en additions** {{cours:Gain d’un système}}. Au lieu de dire « ×1000 », on dit « +30 dB » (en puissance).
- **Gain en tension** : **G = 20·log(Us/Ue)**. **Gain en puissance** : **G = 10·log(Ps/Pe)**.
- G > 0 : amplifie ; G < 0 : atténue ; G = 0 dB : ne change rien.
- **Gains en chaîne → on ADDITIONNE les dB** (G_total = G₁ + G₂ + …).
- **dBm** = puissance comparée à **1 mW** : **P(dBm) = 10·log(P / 1 mW)**. 1 mW = 0 dBm ; 100 mW = 20 dBm ; 1 W = 30 dBm.
- **dBV** = niveau de tension comparé à 1 V : N = 20·log(Ueff / 1 V). **N_sortie = N_entrée + G**.`,
memo:R`| Rapport de puissance | dB |
|---|---|
| × 2 | **+3 dB** |
| × 10 | +10 dB |
| × 100 | +20 dB |
| ÷ 2 | **−3 dB** |
| ÷ 10 | −10 dB |
| ÷ 1000 | −30 dB |
| mW | dBm |
|---|---|
| 0,001 mW (1 µW) | −30 |
| 0,1 mW | −10 |
| 1 mW | **0** |
| 10 mW | 10 |
| 100 mW | 20 |
| 1000 mW = 1 W | 30 |
- Inverse : P(mW) = 10^(dBm/10) ; U = Uref × 10^(N/20).
- **Atténuation linéique** : A (dB) = α (dB/m ou dB/km) × L. Câble ≈ 0,3 dB/m ; fibre ≈ 0,2 dB/km à 1550 nm {{cours:Les équipements d’interconnexion}}.`,
pieges:R`!! 20·log pour des **tensions**, 10·log pour des **puissances**.
!! On additionne des **dB** (gains) à des **dBm** (niveaux) ; on n’additionne jamais deux dBm entre eux.`},
{h:'Bilan de liaison et pertes en espace libre',cov:'part',
simple:R`Un bilan de liaison, c’est **un compte en banque** : on part de la **puissance émise**, on **ajoute** les gains d’antennes, on **retire** toutes les pertes (distance, murs, câbles, connecteurs). Il faut finir **au-dessus de la sensibilité** du récepteur, avec une **marge**.`,
memo:R`- **Prx (dBm) = Ptx + Gtx + Grx − Pertes**
- **FSPL (dB) = 20·log(d_km) + 20·log(f_MHz) + 32,44**
- Doubler la distance → **+6 dB** de pertes ; ×10 la distance → +20 dB.
- **Marge = Prx − sensibilité** (> 0 obligatoire).
- **Bilan optique** : P_reçue = P_émise − (α × L) − pertes connecteurs/épissures ; longueur max = (budget − pertes fixes − marge) / α.
- Fibre {{cours:Fibre optique}} : **monomode** (cœur ≈ 9 µm, 1310/1550 nm, dizaines de km) / **multimode** (50-62,5 µm, 850 nm, centaines de m, dispersion modale). Angle limite : **sin θc = n₂ / n₁** (réflexion totale interne, n₁ cœur > n₂ gaine).`},
{h:'Débit binaire, Shannon, échantillonnage',cov:'part',
simple:R`- **Débit binaire D = quantité de données / temps** (bit/s) {{cours:Les équipements d’interconnexion}}. 1 octet = 8 bits.
- **Shannon** : le débit **maximal théorique** d’un canal dépend de sa **largeur de bande B** et de sa **qualité** (rapport signal/bruit S/N) : **C = B·log₂(1 + S/N)**, avec S/N **en rapport, pas en dB** {{cours:Fibre optique}}. Comme une autoroute : plus elle est **large** (B) et **calme** (peu de bruit), plus on fait passer de voitures.
- **Échantillonnage** (Shannon-Nyquist) : pour numériser un signal sans le déformer, il faut **fe ≥ 2 × fmax** (au moins deux photos par oscillation).`,
memo:R`- S/N(dB) = 10·log(S/N) → S/N = 10^(dB/10). Ex : 30 dB → 1000.
- log₂(x) = ln(x) / ln(2) = log(x) / 0,301.
- Débit d’un son numérisé = fe × nb de bits × nb de voies (CD : 44 100 × 16 × 2 = 1,411 Mbit/s).`},
{h:'Conversion analogique-numérique (CAN)',cov:'part',
simple:R`Un CAN, c’est **un escalier** qui remplace une **rampe** : il découpe la tension en **marches** égales. Avec **n bits**, il y a **2ⁿ marches**. La hauteur d’une marche s’appelle le **quantum q** (ou résolution en tension) : **q = Vref / 2ⁿ**. Arduino Uno : 10 bits, 5 V → q ≈ **4,88 mV** ; [[analogRead]] renvoie N de **0 à 1023**.
**Résolution ≠ précision** : la résolution est **la plus petite variation affichable** ; la précision est **l’écart avec la vraie valeur** {{cours:Fiche savoir n°7}}.`,
memo:R`- q = Vref / 2ⁿ (certains énoncés utilisent 2ⁿ − 1 : suivre l’énoncé).
- N = partie entière de (U / q) ; U ≈ N × q.
- Résolution en grandeur physique = q / sensibilité du capteur (ex : 4,88 mV / 10 mV/°C ≈ 0,49 °C).
- Réduire Vref (ex : 1,1 V interne) **affine** la résolution mais **réduit** la plage mesurable.`},
{h:'Filtres, PWM, impulsions',cov:'part',
simple:R`- **Filtre passe-bas** : laisse passer les **graves** (basses fréquences), coupe les **aigus** — comme un mur qui étouffe les sons aigus. **Passe-haut** : l’inverse. **Fréquence de coupure fc** : là où le gain a perdu **3 dB**. RC : **fc = 1 / (2πRC)**. 1ᵉʳ ordre : −20 dB/décade au-delà de fc.
- **PWM** : on allume et éteint très vite ; la **tension moyenne** vaut **α × Vmax** (α = rapport cyclique) {{cours:Fiche savoir n°3}}. [[analogWrite(9, 64)]] → α = 64/255 ≈ 25 %.
- **Capteur à impulsions** (débitmètre, compteur) : chaque impulsion = **une quantité fixe** (K impulsions par litre). **Volume = nb d’impulsions / K** ; **débit = fréquence / K** (en L/s).`,
memo:R`- Passe-bas RC (sortie sur C) : |T| = 1 / √(1 + (f/fc)²).
- À f = fc : |T| = 0,707 → −3 dB.
- Pins PWM Uno : 5, 6 (≈ 980 Hz) ; 3, 9, 10, 11 (≈ 490 Hz).
- Loi d’Ohm U = R·I ; P = U·I = R·I² = U²/R.`},
{h:'Mesures et incertitudes',cov:'cours',
simple:R`Une mesure n’est **jamais exacte** : on donne une **valeur** et une **incertitude** (la « marge d’erreur ») {{cours:Mesures et incertitudes}}. Pour une série de n mesures : valeur = **moyenne** ; incertitude-type = **écart-type / √n**. On écrit : **résultat = moyenne ± u (unité)**, avec u arrondie à 1 ou 2 chiffres significatifs.`,
memo:R`- Moyenne m = Σxᵢ / n
- Écart-type expérimental s = √( Σ(xᵢ − m)² / (n − 1) )
- Incertitude-type u = s / √n
- Incertitude relative = u / m (en %).`}
],
docs:{},
ex:[
/* 🟢 5 */
[1,'Période, fréquence, pulsation','',R`Un signal a une période de **20 ms**. Calculer sa fréquence et sa pulsation. Même question pour **T = 104 µs**.`,R`f = 1/T ; ω = 2πf.`,R`20 ms = 0,020 s.`,R`- T = 20 ms → f = 1 / 0,020 = **50 Hz** ; ω = 2π × 50 ≈ **314 rad/s**.
- T = 104 µs → f = 1 / 104·10⁻⁶ ≈ **9615 Hz** (≈ 9600 : c’est un bit à 9600 bauds) ; ω ≈ **60 400 rad/s**.`,1],
[1,'Lire une sinusoïde','',R`Une tension sinusoïdale varie entre **−5 V** et **+5 V**. Donner Vpp, l’amplitude, la valeur moyenne et la valeur efficace.`,R`Vpp = max − min ; Ueff = A/√2.`,R`√2 ≈ 1,414.`,R`Vpp = 5 − (−5) = **10 V** ; amplitude A = **5 V** ; moyenne = **0 V** ; Ueff = 5 / √2 ≈ **3,54 V**.`,1],
[1,'mW ↔ dBm','',R`Convertir en dBm : 1 mW, 100 mW, 1 W, 0,1 mW. Convertir en mW : 20 dBm, −30 dBm.`,R`P(dBm) = 10·log(P en mW).`,R`Chaque ×10 = +10 dB.`,R`1 mW = **0 dBm** ; 100 mW = **20 dBm** ; 1 W = 1000 mW = **30 dBm** ; 0,1 mW = **−10 dBm**.
20 dBm = 10² = **100 mW** ; −30 dBm = 10⁻³ mW = **1 µW**.`,1],
[1,'Amplification et gain','',R`Un amplificateur reçoit **0,5 V** efficaces et délivre **5 V** efficaces. Calculer l’amplification T et le gain en dB.`,R`T = Us/Ue ; G = 20·log(T).`,R`log(10) = 1.`,R`T = 5 / 0,5 = **10** ; G = 20 × log(10) = **+20 dB** (le système amplifie).`,1],
[1,'PWM et tension moyenne','',R`Une sortie PWM 0/5 V a un rapport cyclique de **25 %**. a) Tension moyenne ? b) Quelle valeur passer à [[analogWrite()]] pour l’obtenir ?`,R`Vmoy = α × Vmax ; analogWrite va de 0 à 255.`,R`0,25 × 255.`,R`a) Vmoy = 0,25 × 5 = **1,25 V**.
b) 0,25 × 255 ≈ **64** → [[analogWrite(9, 64);]] (Vmoy = 5 × 64/255 ≈ 1,25 V) {{cours:Fiche savoir n°3}}.`,1],
/* 🟠 10 */
[2,'Chaîne de gains','',R`Une chaîne audio : préampli **+20 dB**, câble **−6 dB**, filtre **−3 dB**, amplificateur **+12 dB**. Le niveau d’entrée est **−40 dBV**.
a) Gain total ? b) Niveau de sortie en dBV ? c) Valeur efficace de sortie ?`,R`Les gains en dB s’additionnent ; Ns = Ne + G.`,R`U = 10^(N/20) V.`,R`a) G = 20 − 6 − 3 + 12 = **+23 dB**.
b) Ns = −40 + 23 = **−17 dBV**.
c) Ueff = 1 V × 10^(−17/20) = 10^(−0,85) ≈ **0,141 V** (141 mV).`,3],
[2,'Atténuation linéique','',R`a) Un câble cuivre atténue **0,3 dB/m** : perte pour **50 m** ? Quelle fraction de la puissance arrive ? b) Une fibre atténue **0,2 dB/km** : perte pour **20 km** ? Fraction reçue ?`,R`A = α × L ; fraction = 10^(−A/10).`,R`10^(−1,5) ≈ 0,032 ; 10^(−0,4) ≈ 0,40.`,R`a) A = 0,3 × 50 = **15 dB** → 10^(−1,5) ≈ **3,2 %** de la puissance arrive.
b) A = 0,2 × 20 = **4 dB** → 10^(−0,4) ≈ **40 %** arrive.
→ La fibre transporte bien plus loin {{cours:Fibre optique}}.`,2],
[2,'Quantum d’un CAN','',R`CAN **10 bits**, plage **0-5 V**.
a) Nombre de niveaux et quantum ? b) Valeur N pour **2,2 V** ? c) Tension correspondant à **N = 512** ?`,R`q = Vref / 2ⁿ.`,R`2¹⁰ = 1024.`,R`a) 2¹⁰ = **1024** niveaux ; q = 5 / 1024 ≈ **4,88 mV**.
b) N = 2,2 / 0,00488 ≈ 450,6 → **N = 450**.
c) U ≈ 512 × 4,88 mV ≈ **2,50 V** (la moitié de la plage).`,2],
[2,'Débit d’un flux audio','',R`Un capteur sonore est numérisé à **44,1 kHz**, **16 bits**, **stéréo**.
a) Débit binaire ? b) Volume d’une minute en Mo ? c) Ce flux passe-t-il sur une liaison série à 115 200 bit/s ?`,R`D = fe × bits × voies.`,R`1 octet = 8 bits.`,R`a) D = 44 100 × 16 × 2 = **1 411 200 bit/s ≈ 1,41 Mbit/s**.
b) 1 411 200 × 60 / 8 = **10 584 000 octets ≈ 10,6 Mo**.
c) **Non** : 1,41 Mbit/s ≫ 115,2 kbit/s (il faudrait compresser ou réduire la qualité).`,2],
[2,'Capacité de Shannon','',R`Un canal a une bande passante **B = 20 MHz** et un rapport signal/bruit de **30 dB**. Calculer la capacité maximale.`,R`Convertis 30 dB en rapport, puis C = B·log₂(1 + S/N).`,R`30 dB → 1000 ; log₂(1001) ≈ 9,97.`,R`S/N = 10^(30/10) = **1000**.
C = 20·10⁶ × log₂(1 + 1000) ≈ 20·10⁶ × 9,97 ≈ **199 Mbit/s**.`,2],
[2,'Filtre RC','',R`Un filtre RC a **R = 1,6 kΩ** et **C = 100 nF**, la sortie est prise aux bornes du condensateur.
a) Type de filtre ? b) Fréquence de coupure ? c) Gain à fc ?`,R`Le condensateur « court-circuite » les hautes fréquences.`,R`fc = 1/(2πRC).`,R`a) **Passe-bas** (aux hautes fréquences le condensateur se comporte comme un court-circuit : sortie ≈ 0).
b) fc = 1 / (2π × 1600 × 100·10⁻⁹) = 1 / (1,005·10⁻³) ≈ **995 Hz ≈ 1 kHz**.
c) **−3 dB** (|T| = 0,707).`,2],
[2,'Débitmètre à impulsions','',R`Un débitmètre délivre **450 impulsions par litre**.
a) On compte **9000** impulsions : volume ? b) La fréquence des impulsions est **60 Hz** : débit en L/s puis L/min ?`,R`Volume = impulsions / K ; débit = f / K.`,R`60/450 L/s.`,R`a) V = 9000 / 450 = **20 L**.
b) Q = 60 / 450 ≈ **0,133 L/s** = 0,133 × 60 = **8 L/min**.`,2],
[2,'Harmoniques et valeur efficace','',R`u(t) = 4·sin(2π·50·t) + 1,5·sin(2π·250·t) (en volts).
a) Fréquence du fondamental ? Rang de la 2ᵉ composante ? b) Encombrement spectral ? c) Valeur efficace de u ?`,R`Rang = fₙ / f₀.`,R`Ueff = √( Σ (Aₙ/√2)² ).`,R`a) f₀ = **50 Hz** ; 250 / 50 = rang **5** (les harmoniques 2 à 4 sont nulles) {{cours:Représentation fréquentielle}}.
b) Δf = 250 − 50 = **200 Hz**.
c) Ueff = √( (4/√2)² + (1,5/√2)² ) = √(8 + 1,125) = √9,125 ≈ **3,02 V**.`,3],
[2,'Résolution et précision','',R`Humidité réelle : **55 %**. Le capteur A affiche **50,3 %** (pas de 0,1 %) ; le capteur B affiche **54 %** (pas de 1 %).
a) Résolution de chaque capteur ? b) Erreur absolue et relative de chacun ? c) Lequel est le plus précis ? Pourquoi A est-il « dangereux » ?`,R`Résolution = plus petit pas ; précision = proximité avec le réel.`,R`Fiche savoir n°7.`,R`a) A : **0,1 %** ; B : **1 %**.
b) A : 55 − 50,3 = **4,7 %** → 4,7/55 ≈ **8,5 %** relatif ; B : **1 %** → 1/55 ≈ **1,8 %**.
c) **B est plus précis** malgré une résolution plus grossière. A donne une **illusion de fiabilité** (beaucoup de décimales mais valeur fausse) {{cours:Fiche savoir n°7}}.`,2],
[2,'Angle limite d’une fibre','',R`Une fibre a un cœur d’indice **n₁ = 1,48** et une gaine **n₂ = 1,46**.
a) Pourquoi faut-il n₁ > n₂ ? b) Calculer l’angle limite de réflexion totale. c) Monomode ou multimode pour un lien de 30 km ?`,R`sin θc = n₂ / n₁.`,R`arcsin(0,9865).`,R`a) La **réflexion totale interne** n’existe que si la lumière va d’un milieu **plus réfringent** vers un milieu **moins réfringent**.
b) sin θc = 1,46 / 1,48 ≈ 0,9865 → θc ≈ **80,6°** (par rapport à la normale) : les rayons doivent frapper la gaine avec un angle supérieur.
c) **Monomode** (dizaines de km, pas de dispersion modale) {{cours:Fibre optique}}.`,3],
/* 🔴 10 */
[3,'Bilan de liaison LoRa','',R`Un capteur LoRa (868 MHz) émet **14 dBm**, antennes **2 dBi** de chaque côté. La passerelle est à **5 km**. On ajoute **20 dB** de pertes (bâtiments, végétation). Sensibilité de la passerelle : **−123 dBm** (SF7) ou **−137 dBm** (SF12).
a) Pertes en espace libre ? b) Puissance reçue ? c) Marge pour SF7 et SF12. Conclure.`,R`FSPL = 20·log(5) + 20·log(868) + 32,44.`,R`20·log(5) ≈ 13,98 ; 20·log(868) ≈ 58,77.`,R`a) FSPL ≈ 13,98 + 58,77 + 32,44 ≈ **105,2 dB**.
b) Prx = 14 + 2 + 2 − 105,2 − 20 ≈ **−107,2 dBm**.
c) SF7 : −107,2 − (−123) ≈ **15,8 dB** de marge ✓ ; SF12 : ≈ **29,8 dB** ✓. La liaison passe ; SF7 suffit (plus rapide, consomme moins), SF12 en secours.`,5],
[3,'Bilan optique : longueur max','',R`Liaison fibre monomode à 1310 nm : émetteur **−3 dBm**, sensibilité du récepteur **−28 dBm**. Atténuation **0,35 dB/km**, **2 connecteurs** à 0,5 dB, **4 épissures** à 0,1 dB, marge de sécurité **3 dB**.
a) Budget optique ? b) Longueur maximale ? c) Puissance reçue pour 40 km ?`,R`Budget = Pe − sensibilité ; retire les pertes fixes et la marge, divise par α.`,R`Pertes fixes = 1 + 0,4.`,R`a) Budget = −3 − (−28) = **25 dB**.
b) Pertes fixes = 2 × 0,5 + 4 × 0,1 = 1,4 dB ; reste 25 − 1,4 − 3 = **20,6 dB** → L max = 20,6 / 0,35 ≈ **58,9 km**.
c) Pertes = 0,35 × 40 + 1,4 = 15,4 dB → Prx = −3 − 15,4 = **−18,4 dBm** (> −28 dBm ✓, marge 9,6 dB).`,5],
[3,'Capteur LM35 et CAN','',R`Un LM35 délivre **10 mV/°C** (0 V à 0 °C). Il est lu par le CAN **10 bits** d’un Arduino.
a) Résolution en °C avec Vref = **5 V** ? b) Avec la référence interne **1,1 V** ? c) Avec 1,1 V, valeur N pour **23 °C** et température maximale mesurable ? d) Conclure sur le choix de Vref pour une serre (0-45 °C).`,R`Résolution en °C = q / 10 mV.`,R`q(5 V) = 4,88 mV ; q(1,1 V) = 1,074 mV.`,R`a) q = 5 / 1024 ≈ 4,88 mV → **≈ 0,49 °C** par pas.
b) q = 1,1 / 1024 ≈ 1,074 mV → **≈ 0,11 °C** par pas.
c) 23 °C → 0,23 V → N = 0,23 / 0,001074 ≈ **214** ; T max = 1,1 V / 10 mV = **110 °C**.
d) Pour 0-45 °C (0-0,45 V), **Vref = 1,1 V** est meilleure : résolution ≈ 4,5 fois plus fine, plage suffisante.`,5],
[3,'Débitmètre : physique + code','',R`Le débitmètre (450 impulsions/L) est relié à la broche 2 (interruption). On veut afficher chaque seconde le **débit en L/min** et le **volume total**.
a) Exprimer le débit (L/min) en fonction du nombre d’impulsions n comptées en 1 s. b) Écrire le programme Arduino. c) Fréquence max des impulsions à 30 L/min ?`,R`Q = n / 450 L/s → × 60.`,R`ISR courte, variable volatile, copie atomique.`,R`a) Q = n / 450 × 60 = **n / 7,5 L/min**.
b)
~~~cpp
volatile unsigned long impulsions = 0;
unsigned long total = 0;
void compter() { impulsions++; }                 // ISR minimale
void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(2), compter, FALLING);
}
void loop() {
  delay(1000);
  noInterrupts();
  unsigned long n = impulsions;  impulsions = 0;  // lecture atomique
  interrupts();
  total += n;
  float debit = n / 7.5;                          // L/min
  float volume = total / 450.0;                   // L
  Serial.print(debit); Serial.print(" L/min  ");
  Serial.print(volume); Serial.println(" L");
}
~~~
c) 30 L/min = 0,5 L/s → f = 0,5 × 450 = **225 Hz**.`,6],
[3,'Shannon : canal large ou canal propre ?','',R`Un AP Wi-Fi peut utiliser : (1) un canal de **20 MHz** avec un S/N de **25 dB** ; (2) un canal de **40 MHz** avec un S/N de **22 dB** (la puissance est étalée sur plus de bande).
Calculer la capacité de Shannon dans les deux cas et conclure.`,R`Convertis chaque S/N en rapport.`,R`10^2,5 ≈ 316 ; 10^2,2 ≈ 158,5.`,R`(1) S/N = 10^2,5 ≈ 316,2 → C = 20·10⁶ × log₂(317,2) ≈ 20·10⁶ × 8,31 ≈ **166 Mbit/s**.
(2) S/N = 10^2,2 ≈ 158,5 → C = 40·10⁶ × log₂(159,5) ≈ 40·10⁶ × 7,32 ≈ **293 Mbit/s**.
Doubler la bande **compense largement** la baisse de 3 dB du S/N : le débit théorique augmente (B est un facteur **linéaire**, S/N n’intervient qu’en **logarithme**). Mais un canal de 40 MHz en 2,4 GHz occupe trop du spectre (chevauchements) → à réserver au 5 GHz.`,5],
[3,'Adapter un niveau avant un CAN','',R`Un microphone délivre un signal de **−50 dBV** (valeur efficace). Il attaque un CAN qui accepte au maximum **1 V crête**. On dispose d’un ampli réglable.
a) Valeur efficace et valeur crête du signal (supposé sinusoïdal) ? b) Gain maximal (en dB) pour ne pas saturer le CAN ? c) Avec un gain de **+40 dB**, niveau de sortie en dBV et en V crête ?`,R`U = 10^(N/20) ; Ucrête = Ueff × √2.`,R`Ueff max admissible = 1/√2 ≈ 0,707 V → −3 dBV.`,R`a) Ueff = 10^(−50/20) ≈ **3,16 mV** ; Ucrête = 3,16 × 1,414 ≈ **4,47 mV**.
b) Ueff max = 1/√2 ≈ 0,707 V → N max = 20·log(0,707) ≈ **−3 dBV** → G max = −3 − (−50) = **47 dB**.
c) Ns = −50 + 40 = **−10 dBV** → Ueff ≈ 0,316 V → Ucrête ≈ **0,447 V** (< 1 V ✓, il reste ≈ 7 dB de marge).`,4],
[3,'Filtre anti-repliement et échantillonnage','',R`Un capteur de vibrations utile jusqu’à **200 Hz** est échantillonné. Il y a aussi un parasite à **10 kHz**.
a) Fréquence d’échantillonnage minimale ? b) On échantillonne à **1 kHz** avec un filtre passe-bas RC de **fc = 1 kHz** : de combien le parasite est-il atténué (en dB) ? c) Volume de données en 1 h à 1 kHz sur **12 bits** ?`,R`fe ≥ 2 fmax ; |T| = 1/√(1 + (f/fc)²).`,R`f/fc = 10 → |T| = 1/√101.`,R`a) fe ≥ 2 × 200 = **400 Hz**.
b) |T| = 1/√(1 + 10²) = 1/√101 ≈ 0,0995 → G = 20·log(0,0995) ≈ **−20 dB** (atténué d’un facteur ≈ 10). Le parasite à 10 kHz > fe/2 = 500 Hz : sans filtre il se « replierait » dans la bande utile.
c) 1000 × 12 × 3600 = **43,2 Mbit = 5,4 Mo** par heure.`,4],
[3,'PWM : moyenne, efficace, puissance','',R`Une résistance chauffante de **10 Ω** est pilotée en PWM **0/12 V**, **490 Hz**, rapport cyclique **30 %**.
a) Période et durée à l’état haut ? b) Tension moyenne ? c) Tension efficace ? d) Puissance moyenne dissipée ? e) Pourquoi la puissance n’est-elle pas Umoy²/R ?`,R`Ueff = Vmax·√α ; P = Ueff²/R.`,R`√0,3 ≈ 0,548.`,R`a) T = 1/490 ≈ **2,04 ms** ; t_haut = 0,3 × 2,04 ≈ **0,61 ms**.
b) Umoy = 0,3 × 12 = **3,6 V**.
c) Ueff = 12 × √0,3 ≈ **6,57 V**.
d) P = Ueff² / R = 43,2 / 10 = **4,32 W** (= 0,3 × 12²/10 : 30 % du temps à 14,4 W).
e) La puissance dépend du **carré** de la tension : on doit utiliser la **valeur efficace** (Umoy²/R = 1,3 W serait faux).`,4],
[3,'Écrire un résultat de mesure','',R`Cinq mesures de température : **21,2 – 21,5 – 21,4 – 21,3 – 21,6 °C**.
a) Moyenne ? b) Écart-type expérimental ? c) Incertitude-type sur la moyenne ? d) Écrire le résultat. e) Le capteur a une résolution de 0,1 °C : est-ce cohérent ?`,R`s = √( Σ(x − m)² / (n − 1) ) ; u = s/√n.`,R`Écarts : −0,2 ; 0,1 ; 0 ; −0,1 ; 0,2.`,R`a) m = 107 / 5 = **21,40 °C**.
b) Σ(écarts²) = 0,04 + 0,01 + 0 + 0,01 + 0,04 = 0,10 → s = √(0,10/4) ≈ **0,158 °C**.
c) u = 0,158 / √5 ≈ **0,071 °C**.
d) **T = 21,40 ± 0,07 °C** (incertitude-type).
e) Oui : la dispersion (≈ 0,16 °C) est du même ordre que la résolution (0,1 °C) {{cours:Mesures et incertitudes}}.`,4],
[3,'Signal composite et spectre','',R`Un signal est la somme d’une composante continue de **2 V**, d’un fondamental d’amplitude **4 V** à **1 kHz** et d’une harmonique d’amplitude **1 V** à **3 kHz**.
a) Écrire u(t). b) Valeur moyenne et valeur efficace ? c) Après un filtre passe-bas idéal de fc = 2 kHz, que reste-t-il et quelle est la nouvelle valeur efficace ? d) Un multimètre en mode « AC » mesure 2,92 V : qu’a-t-il mesuré ?`,R`Ueff = √( ū² + Σ(Aₙ/√2)² ).`,R`(4/√2)² = 8 ; (1/√2)² = 0,5.`,R`a) u(t) = 2 + 4·sin(2π·1000·t) + 1·sin(2π·3000·t).
b) Moyenne = **2 V** ; Ueff = √(2² + 8 + 0,5) = √12,5 ≈ **3,54 V**.
c) L’harmonique à 3 kHz est supprimée : u = 2 + 4·sin(2π·1000·t) → Ueff = √(4 + 8) = √12 ≈ **3,46 V**.
d) Le mode AC **ignore la composante continue** : √(8 + 0,5) = √8,5 ≈ **2,92 V** = valeur efficace de la seule partie alternative.`,5]
]});
