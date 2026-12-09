/* ===================== PHYSIQUE ===================== */
REV.add('phys',{
name:'Physique appliquée (1 h 30)',abbr:'PHY',color:'#a3e635',cov:'part',
desc:'Signaux (période, fréquence, valeurs moyenne et efficace, spectre), débit binaire, dB / dBm, gains en chaîne, bilan de liaison, pertes en espace libre, atténuation des câbles et fibres, CAN (quantum, résolution), filtres, Shannon, PWM, impulsions / débitmètre, incertitudes. Tes cours PhysicSensei + fibre optique + fiches savoir.',
fiche:[
{h:'Caractéristiques d’un signal',cov:'cours',
simple:R`Un signal, c’est **une grandeur qui bouge dans le temps** (une tension qui monte et descend). S’il **se répète** identique, il est **périodique** {{cours:Caractéristiques des signaux}}.
- **Période T** (s) = **durée d’un motif** (le temps d’un tour de manège). **Fréquence \(f = 1/T\)** (Hz) = **nombre de tours par seconde**. **Pulsation ω = 2πf** (rad/s).
- **Valeur crête-à-crête** \(V_{pp} = V_{\max} - V_{\min}\) ; **amplitude** \(A = \dfrac{V_{\max} - V_{\min}}{2}\).
- **Valeur moyenne** = la hauteur d’eau si on « aplatit » les vagues (aire algébrique / T).
- **Valeur efficace** (RMS) = la tension **continue** qui chaufferait autant une résistance. Pour une sinusoïde : **\(U_{\text{eff}} = U_{\max} / \sqrt{2}\)**.
Théorème de **Fourier** : tout signal périodique = sa **valeur moyenne** + une somme de **sinusoïdes** de fréquences **f₀, 2f₀, 3f₀…** (le **fondamental** et les **harmoniques**). Le **spectre** montre l’amplitude de chacune.`,
exam:R`- « **Déterminer** T, f, Umax, Upp, Umoy, Ueff à partir de l’oscillogramme » → lire les divisions × calibres.
- « **Identifier le rang** d’une harmonique » → fₙ / f₀.
- « **Calculer l’encombrement spectral** » → fmax − fmin des raies non nulles.`,
memo:R`| Signal | Valeur moyenne | Valeur efficace |
|---|---|---|
| Sinusoïde d’amplitude A (sans décalage) | 0 | \(A / \sqrt{2} \approx 0{,}707\) A |
| Carré alternatif ±A | 0 | A |
| Carré 0 / \(V_{\max}\), rapport cyclique \(\alpha\) | \(\alpha V_{\max}\) | \(V_{\max}\sqrt{\alpha}\) |
| Triangle d’amplitude A | 0 | \(A / \sqrt{3}\) |
| Signal avec composante continue \(\bar{u}\) | \(\bar{u}\) | \(\sqrt{\bar{u}^{2} + U_{\text{eff,alt}}^{2}}\) |
- Depuis un spectre : **\(U_{\text{eff}} = \sqrt{\bar{u}^{2} + \sum \left(A_n/\sqrt{2}\right)^{2}}\)** (\(A_n\) : amplitudes des harmoniques).
- s(t) = A·sin(2πft + φ) : A amplitude, f fréquence, φ phase.`,
pieges:R`!! Lire la période sur **un motif complet**, pas sur une demi-période.
!! Un multimètre « non TRMS » donne une valeur efficace fausse pour un signal non sinusoïdal.`},
{h:'Décibels : gain, dBV, dBm',cov:'cours',
simple:R`Le **décibel**, c’est **une échelle qui transforme les multiplications en additions** {{cours:Gain d’un système}}. Au lieu de dire « ×1000 », on dit « +30 dB » (en puissance).
- **Gain en tension** : **\(G = 20\log(U_s/U_e)\)**. **Gain en puissance** : **\(G = 10\log(P_s/P_e)\)**.
- G > 0 : amplifie ; G < 0 : atténue ; G = 0 dB : ne change rien.
- **Gains en chaîne → on ADDITIONNE les dB** (G_total = G₁ + G₂ + …).
- **dBm** = puissance comparée à **1 mW** : **\(P_{\text{dBm}} = 10\log\left(\dfrac{P}{1\,\text{mW}}\right)\)**. 1 mW = 0 dBm ; 100 mW = 20 dBm ; 1 W = 30 dBm.
- **dBV** = niveau de tension comparé à 1 V : \(N = 20\log(U_{\text{eff}} / 1 \,\text{V})\). **N_sortie = N_entrée + G**.`,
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
- Inverse : \(P_{\text{mW}} = 10^{P_{\text{dBm}}/10}\) ; \(U = U_{\text{réf}} \times 10^{N/20}\).
- **Atténuation linéique** : A (dB) = α (dB/m ou dB/km) × L. Câble ≈ 0,3 dB/m ; fibre ≈ 0,2 dB/km à 1550 nm {{cours:Les équipements d’interconnexion}}.`,
pieges:R`!! \(20\log\) pour des **tensions**, \(10\log\) pour des **puissances**.
!! On additionne des **dB** (gains) à des **dBm** (niveaux) ; on n’additionne jamais deux dBm entre eux.`},
{h:'Bilan de liaison et pertes en espace libre',cov:'part',
simple:R`Un bilan de liaison, c’est **un compte en banque** : on part de la **puissance émise**, on **ajoute** les gains d’antennes, on **retire** toutes les pertes (distance, murs, câbles, connecteurs). Il faut finir **au-dessus de la sensibilité** du récepteur, avec une **marge**.`,
memo:R`- **Prx (dBm) = Ptx + Gtx + Grx − Pertes**
- **\(\text{FSPL}_{\text{dB}} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44\)**
- Doubler la distance → **+6 dB** de pertes ; ×10 la distance → +20 dB.
- **Marge = Prx − sensibilité** (> 0 obligatoire).
- **Bilan optique** : P_reçue = P_émise \(- (\alpha \times L)\) − pertes connecteurs/épissures ; longueur max = (budget − pertes fixes − marge) / α.
- Fibre {{cours:Fibre optique}} : **monomode** (cœur ≈ 9 µm, 1310/1550 nm, dizaines de km) / **multimode** (50-62,5 µm, 850 nm, centaines de m, dispersion modale). Angle limite : **sin θc = n₂ / n₁** (réflexion totale interne, n₁ cœur > n₂ gaine).`},
{h:'Débit binaire, Shannon, échantillonnage',cov:'part',
simple:R`- **Débit binaire** \(D = \dfrac{\text{quantité de données}}{\text{durée}}\) (bit/s) {{cours:Les équipements d’interconnexion}}. 1 octet = 8 bits.
- **Shannon** : le débit **maximal théorique** d’un canal dépend de sa **largeur de bande B** et de sa **qualité** (rapport signal/bruit S/N) : **\(C = B\log_2(1 + S/N)\)**, avec S/N **en rapport, pas en dB** {{cours:Fibre optique}}. Comme une autoroute : plus elle est **large** (B) et **calme** (peu de bruit), plus on fait passer de voitures.
- **Échantillonnage** (Shannon-Nyquist) : pour numériser un signal sans le déformer, il faut **fe ≥ 2 × fmax** (au moins deux photos par oscillation).`,
memo:R`- \((S/N)_{\text{dB}} = 10\log(S/N)\) donc \(S/N = 10^{(S/N)_{\text{dB}}/10}\). Ex : 30 dB → 1000.
- \(\log_2(x) = \ln(x) / \ln(2) = \log(x) / 0{,}301\).
- Débit d’un son numérisé = fe × nb de bits × nb de voies (CD : 44 100 × 16 × 2 = 1,411 Mbit/s).`},
{h:'Conversion analogique-numérique (CAN)',cov:'part',
simple:R`Un CAN, c’est **un escalier** qui remplace une **rampe** : il découpe la tension en **marches** égales. Avec **n bits**, il y a **\(2^{n}\) marches**. La hauteur d’une marche s’appelle le **quantum q** (ou résolution en tension) : **\(q = V_{\text{réf}} / 2^{n}\)**. Arduino Uno : 10 bits, 5 V → q ≈ **4,88 mV** ; [[analogRead]] renvoie N de **0 à 1023**.
**Résolution ≠ précision** : la résolution est **la plus petite variation affichable** ; la précision est **l’écart avec la vraie valeur** {{cours:Fiche savoir n°7}}.`,
memo:R`- \(q = V_{\text{réf}} / 2^{n}\) (certains énoncés utilisent \(2^{n} - 1\) : suivre l’énoncé).
- \(N = \left\lfloor U / q \right\rfloor\) (partie entière) ; \(U \approx N \times q\).
- Résolution en grandeur physique = q / sensibilité du capteur (ex : 4,88 mV / 10 mV/°C ≈ 0,49 °C).
- Réduire Vref (ex : 1,1 V interne) **affine** la résolution mais **réduit** la plage mesurable.`},
{h:'Filtres, PWM, impulsions',cov:'part',
simple:R`- **Filtre passe-bas** : laisse passer les **graves** (basses fréquences), coupe les **aigus** — comme un mur qui étouffe les sons aigus. **Passe-haut** : l’inverse. **Fréquence de coupure fc** : là où le gain a perdu **3 dB**. RC : **fc = 1 / (2πRC)**. 1ᵉʳ ordre : −20 dB/décade au-delà de fc.
- **PWM** : on allume et éteint très vite ; la **tension moyenne** vaut **α × Vmax** (α = rapport cyclique) {{cours:Fiche savoir n°3}}. [[analogWrite(9, 64)]] → \(\alpha = 64/255 \approx 25 \,\%\).
- **Capteur à impulsions** (débitmètre, compteur) : chaque impulsion = **une quantité fixe** (K impulsions par litre). **\(V = N_{\text{impulsions}} / K\)** ; **\(Q = f / K\)** (en L/s).`,
memo:R`- Passe-bas RC (sortie sur C) : |T| = \(1 / \sqrt{1 + (f/f_c)^{2}}\).
- À f = fc : |T| = 0,707 → −3 dB.
- Pins PWM Uno : 5, 6 (≈ 980 Hz) ; 3, 9, 10, 11 (≈ 490 Hz).
- Loi d’Ohm \(U = R\cdot I\) ; \(P = U\cdot I = R\cdot I^{2} = U^{2}/R\).`},
{h:'Mesures et incertitudes',cov:'cours',
simple:R`Une mesure n’est **jamais exacte** : on donne une **valeur** et une **incertitude** (la « marge d’erreur ») {{cours:Mesures et incertitudes}}. Pour une série de n mesures : valeur = **moyenne** ; incertitude-type \(u = \dfrac{s}{\sqrt{n}}\). On écrit : **résultat = moyenne ± u (unité)**, avec u arrondie à 1 ou 2 chiffres significatifs.`,
memo:R`- Moyenne m = Σxᵢ / n
- Écart-type expérimental \(s = \sqrt{\dfrac{\sum (x_i - m)^{2}}{n - 1}}\)
- Incertitude-type \(u = s / \sqrt{n}\)
- Incertitude relative = u / m (en %).`}
],
docs:{},
ex:[
/* 🟢 5 */
[1,'Période, fréquence, pulsation','',R`Un signal a une période de **20 ms**. Calculer sa fréquence et sa pulsation. Même question pour **T = 104 µs**.`,R`\(f = 1/T\) ; ω = 2πf.`,R`20 ms = 0,020 s.`,R`- T = 20 ms → \(f = 1 / 0{,}020\) = **50 Hz** ; \(\omega = 2\pi \times 50\) ≈ **314 rad/s**.
- T = 104 µs → \(f = 1 / 104\cdot 10^{-6}\) ≈ **9615 Hz** (≈ 9600 : c’est un bit à 9600 bauds) ; ω ≈ **60 400 rad/s**.`,1],
[1,'Lire une sinusoïde','',R`Une tension sinusoïdale varie entre **−5 V** et **+5 V**. Donner Vpp, l’amplitude, la valeur moyenne et la valeur efficace.`,R`\(V_{pp} = V_{\max} - V_{\min}\) ; \(U_{\text{eff}} = A/\sqrt{2}\).`,R`\(\sqrt{2} \approx 1{,}414\).`,R`Vpp = 5 − (−5) = **10 V** ; amplitude A = **5 V** ; moyenne = **0 V** ; \(U_{\text{eff}} = 5 / \sqrt{2}\) ≈ **3,54 V**.`,1],
[1,'mW ↔ dBm','',R`Convertir en dBm : 1 mW, 100 mW, 1 W, 0,1 mW. Convertir en mW : 20 dBm, −30 dBm.`,R`\(P_{\text{dBm}} = 10\log(P_{\text{mW}})\).`,R`Chaque ×10 = +10 dB.`,R`1 mW = **0 dBm** ; 100 mW = **20 dBm** ; 1 W = 1000 mW = **30 dBm** ; 0,1 mW = **−10 dBm**.
\(20 \,\text{dBm} = 10^{2}\) = **100 mW** ; \(-30 \,\text{dBm} = 10^{-3} \,\text{mW}\) = **1 µW**.`,1],
[1,'Amplification et gain','',R`Un amplificateur reçoit **0,5 V** efficaces et délivre **5 V** efficaces. Calculer l’amplification T et le gain en dB.`,R`\(T = U_s/U_e\) ; \(G = 20\log(T)\).`,R`\(\log(10) = 1\).`,R`\(T = 5 / 0{,}5\) = **10** ; \(G = 20 \times \log(10)\) = **+20 dB** (le système amplifie).`,1],
[1,'PWM et tension moyenne','',R`Une sortie PWM 0/5 V a un rapport cyclique de **25 %**. a) Tension moyenne ? b) Quelle valeur passer à [[analogWrite()]] pour l’obtenir ?`,R`Vmoy = α × Vmax ; analogWrite va de 0 à 255.`,R`\(0{,}25 \times 255\).`,R`a) \(V_{\text{moy}} = 0{,}25 \times 5\) = **1,25 V**.
b) \(0{,}25 \times 255\) ≈ **64** → [[analogWrite(9, 64);]] \((V_{\text{moy}} = 5 \times 64/255 \approx 1{,}25 \,\text{V})\) {{cours:Fiche savoir n°3}}.`,1],
/* 🟠 10 */
[2,'Chaîne de gains','',R`Une chaîne audio : préampli **+20 dB**, câble **−6 dB**, filtre **−3 dB**, amplificateur **+12 dB**. Le niveau d’entrée est **−40 dBV**.
a) Gain total ? b) Niveau de sortie en dBV ? c) Valeur efficace de sortie ?`,R`Les gains en dB s’additionnent ; Ns = Ne + G.`,R`\(U = 10^{N/20} \,\text{V}\).`,R`a) G = 20 − 6 − 3 + 12 = **+23 dB**.
b) Ns = −40 + 23 = **−17 dBV**.
c) \(U_{\text{eff}} = 1 \,\text{V} \times 10^{-17/20} = 10^{-0{,}85}\) ≈ **0,141 V** (141 mV).`,3],
[2,'Atténuation linéique','',R`a) Un câble cuivre atténue **0,3 dB/m** : perte pour **50 m** ? Quelle fraction de la puissance arrive ? b) Une fibre atténue **0,2 dB/km** : perte pour **20 km** ? Fraction reçue ?`,R`\(A = \alpha \times L\) ; fraction = \(10^{-A/10}\).`,R`\(10^{-1{,}5} \approx 0{,}032\) ; \(10^{-0{,}4} \approx 0{,}40\).`,R`a) \(A = 0{,}3 \times 50\) = **15 dB** → \(10^{-1{,}5}\) ≈ **3,2 %** de la puissance arrive.
b) \(A = 0{,}2 \times 20\) = **4 dB** → \(10^{-0{,}4}\) ≈ **40 %** arrive.
→ La fibre transporte bien plus loin {{cours:Fibre optique}}.`,2],
[2,'Quantum d’un CAN','',R`CAN **10 bits**, plage **0-5 V**.
a) Nombre de niveaux et quantum ? b) Valeur N pour **2,2 V** ? c) Tension correspondant à **N = 512** ?`,R`\(q = V_{\text{réf}} / 2^{n}\).`,R`\(2^{10} = 1024\).`,R`a) \(2^{10}\) = **1024** niveaux ; \(q = 5 / 1024\) ≈ **4,88 mV**.
b) \(N = 2{,}2 / 0{,}00488 \approx 450{,}6\) → **N = 450**.
c) \(U \approx 512 \times 4{,}88 \,\text{mV}\) ≈ **2,50 V** (la moitié de la plage).`,2],
[2,'Débit d’un flux audio','',R`Un capteur sonore est numérisé à **44,1 kHz**, **16 bits**, **stéréo**.
a) Débit binaire ? b) Volume d’une minute en Mo ? c) Ce flux passe-t-il sur une liaison série à 115 200 bit/s ?`,R`\(D = f_e \times n_{\text{bits}} \times n_{\text{voies}}\).`,R`1 octet = 8 bits.`,R`a) \(D = 44\,100 \times 16 \times 2\) = **\(1\,411\,200 \,\text{bit/s} \approx 1{,}41 \,\text{Mbit/s}\)**.
b) \(1\,411\,200 \times 60 / 8\) = **10 584 000 octets ≈ 10,6 Mo**.
c) **Non** : 1,41 Mbit/s ≫ 115,2 kbit/s (il faudrait compresser ou réduire la qualité).`,2],
[2,'Capacité de Shannon','',R`Un canal a une bande passante **B = 20 MHz** et un rapport signal/bruit de **30 dB**. Calculer la capacité maximale.`,R`Convertis 30 dB en rapport, puis \(C = B\log_2(1 + S/N)\).`,R`30 dB → 1000 ; \(\log_2(1001) \approx 9{,}97\).`,R`\(S/N = 10^{30/10} = 1000\).
\(C = 20\cdot 10^{6} \times \log_2(1 + 1000) \approx 20\cdot 10^{6} \times 9{,}97\) ≈ **199 Mbit/s**.`,2],
[2,'Filtre RC','',R`Un filtre RC a **R = 1,6 kΩ** et **C = 100 nF**, la sortie est prise aux bornes du condensateur.
a) Type de filtre ? b) Fréquence de coupure ? c) Gain à fc ?`,R`Le condensateur « court-circuite » les hautes fréquences.`,R`\(f_c = \dfrac{1}{2\pi RC}\).`,R`a) **Passe-bas** (aux hautes fréquences le condensateur se comporte comme un court-circuit : sortie ≈ 0).
b) \(f_c = 1 / (2\pi \times 1600 \times 100\cdot 10^{-9}) = 1 / (1{,}005\cdot 10^{-3})\) ≈ **995 Hz ≈ 1 kHz**.
c) **−3 dB** (|T| = 0,707).`,2],
[2,'Débitmètre à impulsions','',R`Un débitmètre délivre **450 impulsions par litre**.
a) On compte **9000** impulsions : volume ? b) La fréquence des impulsions est **60 Hz** : débit en L/s puis L/min ?`,R`\(V = N / K\) ; \(Q = f / K\).`,R`60/450 L/s.`,R`a) \(V = 9000 / 450\) = **20 L**.
b) \(Q = 60 / 450\) ≈ **0,133 L/s** = \(0{,}133 \times 60\) = **8 L/min**.`,2],
[2,'Harmoniques et valeur efficace','',R`u(t) = 4·sin(2π·50·t) + 1,5·sin(2π·250·t) (en volts).
a) Fréquence du fondamental ? Rang de la 2ᵉ composante ? b) Encombrement spectral ? c) Valeur efficace de u ?`,R`Rang = fₙ / f₀.`,R`\(U_{\text{eff}} = \sqrt{\sum \left(A_n/\sqrt{2}\right)^{2}}\).`,R`a) f₀ = **50 Hz** ; 250 / 50 = rang **5** (les harmoniques 2 à 4 sont nulles) {{cours:Représentation fréquentielle}}.
b) Δf = 250 − 50 = **200 Hz**.
c) \(U_{\text{eff}} = \sqrt{(4/\sqrt{2})^{2} + (1{,}5/\sqrt{2})^{2}} = \sqrt{8 + 1{,}125} = \sqrt{9{,}125}\) ≈ **3,02 V**.`,3],
[2,'Résolution et précision','',R`Humidité réelle : **55 %**. Le capteur A affiche **50,3 %** (pas de 0,1 %) ; le capteur B affiche **54 %** (pas de 1 %).
a) Résolution de chaque capteur ? b) Erreur absolue et relative de chacun ? c) Lequel est le plus précis ? Pourquoi A est-il « dangereux » ?`,R`Résolution = plus petit pas ; précision = proximité avec le réel.`,R`Fiche savoir n°7.`,R`a) A : **0,1 %** ; B : **1 %**.
b) A : 55 − 50,3 = **4,7 %** → 4,7/55 ≈ **8,5 %** relatif ; B : **1 %** → 1/55 ≈ **1,8 %**.
c) **B est plus précis** malgré une résolution plus grossière. A donne une **illusion de fiabilité** (beaucoup de décimales mais valeur fausse) {{cours:Fiche savoir n°7}}.`,2],
[2,'Angle limite d’une fibre','',R`Une fibre a un cœur d’indice **n₁ = 1,48** et une gaine **n₂ = 1,46**.
a) Pourquoi faut-il n₁ > n₂ ? b) Calculer l’angle limite de réflexion totale. c) Monomode ou multimode pour un lien de 30 km ?`,R`sin θc = n₂ / n₁.`,R`arcsin(0,9865).`,R`a) La **réflexion totale interne** n’existe que si la lumière va d’un milieu **plus réfringent** vers un milieu **moins réfringent**.
b) \(\sin \theta_c = 1{,}46 / 1{,}48 \approx 0{,}9865\) → θc ≈ **80,6°** (par rapport à la normale) : les rayons doivent frapper la gaine avec un angle supérieur.
c) **Monomode** (dizaines de km, pas de dispersion modale) {{cours:Fibre optique}}.`,3],
/* 🔴 10 */
[3,'Bilan de liaison LoRa','',R`Un capteur LoRa (868 MHz) émet **14 dBm**, antennes **2 dBi** de chaque côté. La passerelle est à **5 km**. On ajoute **20 dB** de pertes (bâtiments, végétation). Sensibilité de la passerelle : **−123 dBm** (SF7) ou **−137 dBm** (SF12).
a) Pertes en espace libre ? b) Puissance reçue ? c) Marge pour SF7 et SF12. Conclure.`,R`\(\text{FSPL} = 20\log(5) + 20\log(868) + 32{,}44\).`,R`\(20\log(5) \approx 13{,}98\) ; \(20\log(868) \approx 58{,}77\).`,R`a) FSPL ≈ 13,98 + 58,77 + 32,44 ≈ **105,2 dB**.
b) Prx = 14 + 2 + 2 − 105,2 − 20 ≈ **−107,2 dBm**.
c) SF7 : −107,2 − (−123) ≈ **15,8 dB** de marge ✓ ; SF12 : ≈ **29,8 dB** ✓. La liaison passe ; SF7 suffit (plus rapide, consomme moins), SF12 en secours.`,5],
[3,'Bilan optique : longueur max','',R`Liaison fibre monomode à 1310 nm : émetteur **−3 dBm**, sensibilité du récepteur **−28 dBm**. Atténuation **0,35 dB/km**, **2 connecteurs** à 0,5 dB, **4 épissures** à 0,1 dB, marge de sécurité **3 dB**.
a) Budget optique ? b) Longueur maximale ? c) Puissance reçue pour 40 km ?`,R`Budget = Pe − sensibilité ; retire les pertes fixes et la marge, divise par α.`,R`Pertes fixes = 1 + 0,4.`,R`a) Budget = −3 − (−28) = **25 dB**.
b) Pertes fixes = \(2 \times 0{,}5 + 4 \times 0{,}1 = 1{,}4 \,\text{dB}\) ; reste \(25 - 1{,}4 - 3 = 20{,}6\,\text{dB}\) → \(L_{\max} = 20{,}6 / 0{,}35 \approx 58{,}9\,\text{km}\).
c) Pertes = \(0{,}35 \times 40 + 1{,}4 = 15{,}4 \,\text{dB}\) → Prx = −3 − 15,4 = **−18,4 dBm** (> −28 dBm ✓, marge 9,6 dB).`,5],
[3,'Capteur LM35 et CAN','',R`Un LM35 délivre **10 mV/°C** (0 V à 0 °C). Il est lu par le CAN **10 bits** d’un Arduino.
a) Résolution en °C avec Vref = **5 V** ? b) Avec la référence interne **1,1 V** ? c) Avec 1,1 V, valeur N pour **23 °C** et température maximale mesurable ? d) Conclure sur le choix de Vref pour une serre (0-45 °C).`,R`Résolution en °C = q / 10 mV.`,R`q(5 V) = 4,88 mV ; q(1,1 V) = 1,074 mV.`,R`a) \(q = 5 / 1024 \approx 4{,}88 \,\text{mV}\) → **≈ 0,49 °C** par pas.
b) \(q = 1{,}1 / 1024 \approx 1{,}074 \,\text{mV}\) → **≈ 0,11 °C** par pas.
c) 23 °C → 0,23 V → \(N = 0{,}23 / 0{,}001074\) ≈ **214** ; \(T_{\max} = 1{,}1\,\text{V} / 10\,\text{mV} = 110\) °C.
d) Pour 0-45 °C (0-0,45 V), **Vref = 1,1 V** est meilleure : résolution ≈ 4,5 fois plus fine, plage suffisante.`,5],
[3,'Débitmètre : physique + code','',R`Le débitmètre (450 impulsions/L) est relié à la broche 2 (interruption). On veut afficher chaque seconde le **débit en L/min** et le **volume total**.
a) Exprimer le débit (L/min) en fonction du nombre d’impulsions n comptées en 1 s. b) Écrire le programme Arduino. c) Fréquence max des impulsions à 30 L/min ?`,R`\(Q = n / 450 \,\text{L/s}\) → × 60.`,R`ISR courte, variable volatile, copie atomique.`,R`a) \(Q = n / 450 \times 60\) = **n / 7,5 L/min**.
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
c) \(30 \,\text{L/min} = 0{,}5 \,\text{L/s}\) → \(f = 0{,}5 \times 450\) = **225 Hz**.`,6],
[3,'Shannon : canal large ou canal propre ?','',R`Un AP Wi-Fi peut utiliser : (1) un canal de **20 MHz** avec un S/N de **25 dB** ; (2) un canal de **40 MHz** avec un S/N de **22 dB** (la puissance est étalée sur plus de bande).
Calculer la capacité de Shannon dans les deux cas et conclure.`,R`Convertis chaque S/N en rapport.`,R`\(10^{2{,}5} \approx 316\) ; \(10^{2{,}2} \approx 158{,}5\).`,R`(1) \(S/N = 10^{2{,}5} \approx 316{,}2\) → \(C = 20\cdot 10^{6} \times \log_2(317{,}2) \approx 20\cdot 10^{6} \times 8{,}31\) ≈ **166 Mbit/s**.
(2) \(S/N = 10^{2{,}2} \approx 158{,}5\) → \(C = 40\cdot 10^{6} \times \log_2(159{,}5) \approx 40\cdot 10^{6} \times 7{,}32\) ≈ **293 Mbit/s**.
Doubler la bande **compense largement** la baisse de 3 dB du S/N : le débit théorique augmente (B est un facteur **linéaire**, S/N n’intervient qu’en **logarithme**). Mais un canal de 40 MHz en 2,4 GHz occupe trop du spectre (chevauchements) → à réserver au 5 GHz.`,5],
[3,'Adapter un niveau avant un CAN','',R`Un microphone délivre un signal de **−50 dBV** (valeur efficace). Il attaque un CAN qui accepte au maximum **1 V crête**. On dispose d’un ampli réglable.
a) Valeur efficace et valeur crête du signal (supposé sinusoïdal) ? b) Gain maximal (en dB) pour ne pas saturer le CAN ? c) Avec un gain de **+40 dB**, niveau de sortie en dBV et en V crête ?`,R`\(U = 10^{N/20}\) ; \(U_{\text{crête}} = U_{\text{eff}} \times \sqrt{2}\).`,R`Ueff max admissible = \(1/\sqrt{2} \approx 0{,}707 \,\text{V}\) → −3 dBV.`,R`a) \(U_{\text{eff}} = 10^{-50/20}\) ≈ **3,16 mV** ; \(U_{\text{crête}} = 3{,}16 \times 1{,}414\) ≈ **4,47 mV**.
b) Ueff max = \(1/\sqrt{2} \approx 0{,}707 \,\text{V}\) → N max = \(20\log(0{,}707)\) ≈ **−3 dBV** → G max = −3 − (−50) = **47 dB**.
c) Ns = −50 + 40 = **−10 dBV** → Ueff ≈ 0,316 V → Ucrête ≈ **0,447 V** (< 1 V ✓, il reste ≈ 7 dB de marge).`,4],
[3,'Filtre anti-repliement et échantillonnage','',R`Un capteur de vibrations utile jusqu’à **200 Hz** est échantillonné. Il y a aussi un parasite à **10 kHz**.
a) Fréquence d’échantillonnage minimale ? b) On échantillonne à **1 kHz** avec un filtre passe-bas RC de **fc = 1 kHz** : de combien le parasite est-il atténué (en dB) ? c) Volume de données en 1 h à 1 kHz sur **12 bits** ?`,R`fe ≥ 2 fmax ; |T| = \(1/\sqrt{1 + (f/f_c)^{2}}\).`,R`\(f/f_c = 10\) → |T| = \(1/\sqrt{101}\).`,R`a) \(f_e \geq 2 \times 200\) = **400 Hz**.
b) |T| = \(1/\sqrt{1 + 10^{2}} = 1/\sqrt{101} \approx 0{,}0995\) → \(G = 20\log(0{,}0995)\) ≈ **−20 dB** (atténué d’un facteur ≈ 10). Le parasite à \(10 \,\text{kHz} > f_e/2 = 500 \,\text{Hz}\) : sans filtre il se « replierait » dans la bande utile.
c) \(1000 \times 12 \times 3600\) = **43,2 Mbit = 5,4 Mo** par heure.`,4],
[3,'PWM : moyenne, efficace, puissance','',R`Une résistance chauffante de **10 Ω** est pilotée en PWM **0/12 V**, **490 Hz**, rapport cyclique **30 %**.
a) Période et durée à l’état haut ? b) Tension moyenne ? c) Tension efficace ? d) Puissance moyenne dissipée ? e) Pourquoi la puissance n’est-elle pas \(U_{\text{moy}}^{2}/R\) ?`,R`\(U_{\text{eff}} = V_{\max}\sqrt{\alpha}\) ; \(P = U_{\text{eff}}^{2}/R\).`,R`\(\sqrt{0{,}3} \approx 0{,}548\).`,R`a) \(T = 1/490\) ≈ **2,04 ms** ; \(t_{\text{haut}} = 0{,}3 \times 2{,}04\) ≈ **0,61 ms**.
b) \(U_{\text{moy}} = 0{,}3 \times 12\) = **3,6 V**.
c) \(U_{\text{eff}} = 12 \times \sqrt{0{,}3}\) ≈ **6,57 V**.
d) \(P = U_{\text{eff}}^{2} / R = 43{,}2 / 10\) = **4,32 W** (= 0,3 × 12²/10 : 30 % du temps à 14,4 W).
e) La puissance dépend du **carré** de la tension : on doit utiliser la **valeur efficace** (Umoy²/R = 1,3 W serait faux).`,4],
[3,'Écrire un résultat de mesure','',R`Cinq mesures de température : **21,2 – 21,5 – 21,4 – 21,3 – 21,6 °C**.
a) Moyenne ? b) Écart-type expérimental ? c) Incertitude-type sur la moyenne ? d) Écrire le résultat. e) Le capteur a une résolution de 0,1 °C : est-ce cohérent ?`,R`\(s = \sqrt{\dfrac{\sum (x_i - m)^{2}}{n - 1}}\) ; \(u = s/\sqrt{n}\).`,R`Écarts : −0,2 ; 0,1 ; 0 ; −0,1 ; 0,2.`,R`a) \(m = 107 / 5\) = **21,40 °C**.
b) Σ(écarts²) = 0,04 + 0,01 + 0 + 0,01 + 0,04 = 0,10 → \(s = \sqrt{0{,}10/4}\) ≈ **0,158 °C**.
c) \(u = 0{,}158 / \sqrt{5}\) ≈ **0,071 °C**.
d) **T = 21,40 ± 0,07 °C** (incertitude-type).
e) Oui : la dispersion (≈ 0,16 °C) est du même ordre que la résolution (0,1 °C) {{cours:Mesures et incertitudes}}.`,4],
[3,'Signal composite et spectre','',R`Un signal est la somme d’une composante continue de **2 V**, d’un fondamental d’amplitude **4 V** à **1 kHz** et d’une harmonique d’amplitude **1 V** à **3 kHz**.
a) Écrire u(t). b) Valeur moyenne et valeur efficace ? c) Après un filtre passe-bas idéal de fc = 2 kHz, que reste-t-il et quelle est la nouvelle valeur efficace ? d) Un multimètre en mode « AC » mesure 2,92 V : qu’a-t-il mesuré ?`,R`\(U_{\text{eff}} = \sqrt{\bar{u}^{2} + \sum \left(A_n/\sqrt{2}\right)^{2}}\).`,R`\((4/\sqrt{2})^{2} = 8\) ; \((1/\sqrt{2})^{2} = 0{,}5\).`,R`a) \(u(t) = 2 + 4\sin(2\pi\cdot 1000\cdot t) + 1\sin(2\pi\cdot 3000\cdot t)\).
b) Moyenne = **2 V** ; \(U_{\text{eff}} = \sqrt{2^{2} + 8 + 0{,}5} = \sqrt{12{,}5}\) ≈ **3,54 V**.
c) L’harmonique à 3 kHz est supprimée : \(u = 2 + 4\sin(2\pi\cdot 1000\cdot t)\) → \(U_{\text{eff}} = \sqrt{4 + 8} = \sqrt{12}\) ≈ **3,46 V**.
d) Le mode AC **ignore la composante continue** : \(\sqrt{8 + 0{,}5} = \sqrt{8{,}5}\) ≈ **2,92 V** = valeur efficace de la seule partie alternative.`,5]
]});
