/* ===================== U3 : GÉNÉRATEUR DE SUJETS D'ORAL =====================
   Un sujet = une situation technique + deux parties de thèmes différents + une décision
   à plusieurs critères (4 propositions, une seule respecte toutes les conditions).
   Correction en 7 étapes. Situations et valeurs inventées, reproductibles par graine. */
(function () {
  'use strict';
  const { ri, pick, rng } = REV.gen.tools;
  // nombres à la française : texte (12,5 ; −3) et formule (12{,}5)
  const num = (x, d) => { const v = +(+x).toFixed(d == null ? 4 : d); return String(v); };
  const ft = (x, d) => num(x, d).replace('-', '−').replace('.', ',');
  const fm = (x, d) => num(x, d).replace('.', '{,}');
  const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const de = (s) => (/^[aeiouéèêh]/i.test(s) ? 'd’' : 'de ') + s;   // « de lancer », « d’envoyer »

  // ---------------- les parties (une par thème) ----------------
  // kind 'int' : la réponse est un entier (rang, minute, nombre d'envois) ; 'bool' : conforme ou non.
  const B = {};

  B.suiteA = { theme: 'Suites', kind: 'int', make(r) {
    const C = pick(r, [
      { t: (a, b) => `La file d’attente d’un commutateur contient ${a} trames au cycle 0. À chaque cycle, ${b} trames de plus y arrivent.`, u: 'trames', g: 'le nombre de trames dans la file', v: 'cycle', say: (n) => `envoyer l’alerte de saturation au cycle ${n}`, w: 'L’alerte de saturation part au premier cycle où la file contient' },
      { t: (a, b) => `Un serveur de journaux occupe ${a} Go au jour 0 et ajoute ${b} Go chaque jour.`, u: 'Go', g: 'l’espace occupé', v: 'jour', say: (n) => `lancer l’archivage le jour ${n}`, w: 'L’archivage est lancé le premier jour où l’espace occupé atteint' },
      { t: (a, b) => `Un point d’accès compte ${a} clients connectés à l’ouverture (heure 0), puis ${b} de plus chaque heure.`, u: 'clients', g: 'le nombre de clients', v: 'heure', say: (n) => `activer le second point d’accès à l’heure ${n}`, w: 'Le second point d’accès s’active à la première heure où l’on compte' },
    ]);
    const u0 = ri(r, 6, 40), q = ri(r, 3, 12), N = ri(r, 9, 12), n = ri(r, 2, N - 2);
    const S = u0 + q * (n - 1) + ri(r, 1, q), x = (S - u0) / q;
    const u = (k) => u0 + q * k;
    return { p: { u0, r: q, N, S }, ans: n, say: C.say,
      text: `${C.t(u0, q)} ${C.w} **au moins ${S} ${C.u}**. Le ${C.v} est un entier de 0 à ${N}.`,
      ask: `le premier ${C.v} où ${C.g} atteint au moins ${S} ${C.u}`,
      crit: `${cap(C.g)} au moins égal à ${S} ${C.u}, au premier ${C.v} possible (entre 0 et ${N})`,
      nom: R`n : numéro du ${C.v}, **entier** de 0 à ${N} ; \(u_n\) : ${C.g} au ${C.v} n, en ${C.u}.`,
      trad: R`On ajoute toujours ${q} : \(u_0 = ${u0}\), \(u_{n+1} = u_n + ${q}\). Critère : \(u_n \geq ${S}\).`,
      outil: R`Suite **arithmétique** de raison ${q} : formule explicite \(u_n = ${u0} + ${q}n\), puis inéquation et test du rang précédent.`,
      calc: R`\(${u0} + ${q}n \geq ${S} \iff ${q}n \geq ${S - u0} \iff n \geq ${Number.isInteger(x) ? x : R`\dfrac{${S - u0}}{${q}} \approx ${fm(x, 2)}`}\). n est entier : **n = ${n}**.`,
      ctrl: R`\(u_{${n - 1}} = ${u(n - 1)} < ${S}\) et \(u_{${n}} = ${u(n)} \geq ${S}\). La suite est croissante (on ajoute ${q} > 0) : aucun rang avant ${n} ne convient. ${n} est bien entre 0 et ${N}.`,
      res: `premier ${C.v} : ${n}`,
      row: [`${cap(C.g)} ≥ ${S} ${C.u}`, `rang ${n} (u = ${u(n)})`],
      oral: `Pour la première partie, ${C.g} augmente toujours de ${q} : c’est une suite arithmétique. Le premier ${C.v} est ${n}, car au ${C.v} ${n - 1} on n’a que ${u(n - 1)} ${C.u}.` };
  } };

  B.suiteG = { theme: 'Suites', kind: 'int', make(r) {
    const C = pick(r, [
      { t: (a, q) => `La pile d’un capteur sans fil contient ${a} mAh au jour 0. Chaque jour, elle conserve ${ft(q * 100)} % de sa charge de la veille.`, u: 'mAh', g: 'la charge de la pile', v: 'jour', crit: 'au plus', say: (n) => `changer la pile le jour ${n}`, w: 'La pile doit être changée le premier jour où sa charge est' },
      { t: (a, q) => `Une sauvegarde de ${a} Mo passe plusieurs fois dans un compresseur. Chaque passe conserve ${ft(q * 100)} % de la taille précédente.`, u: 'Mo', g: 'la taille du fichier', v: 'nombre de passes', crit: 'au plus', say: (n) => `programmer ${n} passes de compression`, w: 'On veut le plus petit nombre de passes pour lequel la taille est' },
    ]);
    let A0, q, n, S, lo, hi;
    for (let k = 0; k < 50; k++) {
      A0 = pick(r, [80, 100, 120, 160, 200, 250]); q = pick(r, [0.5, 0.6, 0.75, 0.8, 0.9]);
      n = ri(r, 2, q >= 0.8 ? 7 : 5);
      lo = A0 * q ** n; hi = A0 * q ** (n - 1);
      S = Math.round((lo + (hi - lo) * ri(r, 25, 75) / 100) * 10) / 10;
      if (S - lo > 0.05 && hi - S > 0.05) break;
    }
    const N = n + ri(r, 2, 4), u = (k) => A0 * q ** k;
    return { p: { A0, q, N, S }, ans: n, say: C.say,
      text: `${C.t(A0, q)} ${C.w} **au plus ${ft(S, 1)} ${C.u}** (entier n de 0 à ${N}).`,
      ask: `le premier rang n où ${C.g} est au plus ${ft(S, 1)} ${C.u}`,
      crit: `${cap(C.g)} au plus ${ft(S, 1)} ${C.u}, au premier rang possible`,
      nom: R`n : ${C.v}, **entier** de 0 à ${N} ; \(u_n\) : ${C.g}, en ${C.u}.`,
      trad: R`On multiplie toujours par ${ft(q)} : \(u_0 = ${A0}\), \(u_{n+1} = ${fm(q)}\,u_n\). Critère : \(u_n \leq ${fm(S, 1)}\).`,
      outil: R`Suite **géométrique** de raison ${ft(q)} : \(u_n = ${A0} \times ${fm(q)}^n\). Les termes sont positifs et 0 < q < 1, donc la suite **décroît** : une table de valeurs des rangs voisins suffit.`,
      calc: R`\(u_{${n - 1}} = ${A0} \times ${fm(q)}^{${n - 1}} \approx ${fm(hi, 2)}\) et \(u_{${n}} = ${A0} \times ${fm(q)}^{${n}} \approx ${fm(lo, 2)}\). Premier rang : **n = ${n}**.`,
      ctrl: R`\(u_{${n - 1}} \approx ${fm(hi, 2)} > ${fm(S, 1)}\) (échec) et \(u_{${n}} \approx ${fm(lo, 2)} \leq ${fm(S, 1)}\) (succès). La suite décroît : les rangs suivants restent sous le seuil, les précédents sont au-dessus.`,
      res: `premier rang : ${n}`,
      row: [`${cap(C.g)} ≤ ${ft(S, 1)} ${C.u}`, `rang ${n} (≈ ${ft(lo, 2)} ${C.u})`],
      oral: `Pour la première partie, ${C.g} est multipliée par ${ft(q)} à chaque étape : c’est une suite géométrique décroissante. Le premier rang qui convient est ${n}, car au rang ${n - 1} on a encore environ ${ft(hi, 2)} ${C.u}.` };
  } };

  B.affine = { theme: 'Fonctions', kind: 'int', make(r) {
    const C = pick(r, [
      { t: (a, b) => R`Pendant la charge, le niveau d’une batterie (en %) vaut \(f(t) = ${b} + ${a}t\), où t est la durée en minutes.`, u: '%', g: 'le niveau de charge', say: (t) => `débrancher le chargeur à la minute ${t}`, w: 'On débranche à la première minute entière où le niveau atteint' },
      { t: (a, b) => R`Au démarrage d’une liaison, le débit (en Mbit/s) vaut \(f(t) = ${b} + ${a}t\), où t est le temps en secondes.`, u: 'Mbit/s', g: 'le débit', say: (t) => `lancer le test de transfert à la seconde ${t}`, w: 'Le test de transfert démarre à la première seconde entière où le débit atteint' },
    ]);
    const a = ri(r, 3, 9), b = ri(r, 5, 30), T = ri(r, 9, 12), t = ri(r, 2, T - 2);
    const S = b + a * (t - 1) + ri(r, 1, a), x = (S - b) / a;
    return { p: { a, b, T, S }, ans: t, say: C.say,
      text: `${C.t(a, b)} ${C.w} **au moins ${S} ${C.u}**. On ne considère que les valeurs **entières** de t entre 0 et ${T}.`,
      ask: `la première valeur entière de t où ${C.g} atteint au moins ${S} ${C.u}`,
      crit: `${cap(C.g)} au moins ${S} ${C.u}, au premier instant entier (0 à ${T})`,
      nom: R`t : temps, réel de [0 ; ${T}], mais seules les valeurs **entières** sont autorisées ; \(f(t)\) en ${C.u}.`,
      trad: R`Critère : \(${b} + ${a}t \geq ${S}\), avec t entier dans [0 ; ${T}].`,
      outil: R`Fonction **affine** de coefficient ${a} > 0, donc **croissante** : je résous l’inéquation, puis je garde le premier entier du domaine.`,
      calc: R`\(${a}t \geq ${S - b} \iff t \geq ${Number.isInteger(x) ? x : R`\dfrac{${S - b}}{${a}} \approx ${fm(x, 2)}`}\). Solutions réelles : \([${Number.isInteger(x) ? x : fm(x, 2)} \,;\, ${T}]\) ; premier entier : **t = ${t}**.`,
      ctrl: R`\(f(${t - 1}) = ${b + a * (t - 1)} < ${S}\) et \(f(${t}) = ${b + a * t} \geq ${S}\) ; ${t} appartient bien à [0 ; ${T}].`,
      res: `première valeur entière : ${t}`,
      row: [`${cap(C.g)} ≥ ${S} ${C.u}`, `t = ${t} (f = ${b + a * t})`],
      oral: `Pour la première partie, f est affine de coefficient ${a} positif, donc croissante. L’inéquation donne t ≥ ${Number.isInteger(x) ? x : ft(x, 2)} ; le premier entier est ${t}, et je vérifie que f(${t - 1}) est encore trop bas.` };
  } };

  B.proba = { theme: 'Probabilités', kind: 'int', make(r) {
    const C = pick(r, [
      { t: (p) => `Un capteur LoRa envoie la même mesure plusieurs fois. Chaque envoi arrive à la passerelle avec une probabilité de ${ft(p)}, indépendamment des autres.`, v: 'envois', say: (n) => `programmer ${n} envois par mesure`, w: 'On veut la probabilité qu’au moins un envoi arrive' },
      { t: (p) => `Un client Wi-Fi tente de s’associer à un point d’accès. Chaque tentative réussit avec une probabilité de ${ft(p)}, indépendamment des autres.`, v: 'tentatives', say: (n) => `autoriser ${n} tentatives`, w: 'On veut la probabilité qu’au moins une tentative réussisse' },
    ]);
    let p, s, n;
    for (let k = 0; k < 80; k++) {
      p = pick(r, [0.5, 0.6, 0.7, 0.75, 0.8, 0.9]); s = pick(r, [0.9, 0.95, 0.98, 0.99, 0.995, 0.999]);
      n = 0; let tie = false;
      for (let m = 1; m <= 8; m++) { const v = 1 - (1 - p) ** m; if (Math.abs(v - s) < 1e-6) tie = true; if (!n && v >= s) n = m; }
      if (!tie && n >= 2 && n <= 7) break;
    }
    const P = (m) => 1 - (1 - p) ** m, q = +(1 - p).toFixed(2);
    return { p: { p, s }, ans: n, say: C.say,
      text: `${C.t(p)} ${C.w} soit **au moins ${ft(s)}**, avec le plus petit nombre de ${C.v} (entier de 1 à 8).`,
      ask: `le nombre minimal de ${C.v} pour que P(au moins un succès) ≥ ${ft(s)}`,
      crit: `Probabilité d’au moins un succès au moins égale à ${ft(s)}, avec le moins de ${C.v} possible`,
      nom: R`n : nombre de ${C.v}, **entier** de 1 à 8 ; \(p = ${fm(p)}\) : probabilité de succès d’un essai.`,
      trad: R`Événement cherché : « au moins un succès ». Son contraire : « aucun succès ». Critère : \(P_n \geq ${fm(s)}\).`,
      outil: R`Essais **indépendants** : on multiplie. \(P(\text{aucun succès}) = ${fm(q)}^n\), donc \(P_n = 1 - ${fm(q)}^n\).`,
      calc: R`\(P_{${n - 1}} = 1 - ${fm(q)}^{${n - 1}} \approx ${fm(P(n - 1), 4)}\) et \(P_{${n}} = 1 - ${fm(q)}^{${n}} \approx ${fm(P(n), 4)}\). Minimum : **n = ${n}**.`,
      ctrl: R`\(P_{${n - 1}} \approx ${fm(P(n - 1), 4)} < ${fm(s)}\) et \(P_{${n}} \approx ${fm(P(n), 4)} \geq ${fm(s)}\) ; ce sont bien des nombres entre 0 et 1. \(P_n\) augmente avec n (on retire une puissance qui diminue).`,
      res: `${n} ${C.v}`,
      row: [`P(au moins un succès) ≥ ${ft(s)}`, `n = ${n} (P ≈ ${ft(P(n), 4)})`],
      oral: `Pour la première partie, les essais sont indépendants : je passe par le contraire, aucun succès, de probabilité ${ft(q)} puissance n. Avec ${n - 1} essais on n’atteint pas ${ft(s)} ; avec ${n}, on l’atteint.` };
  } };

  B.quad = { theme: 'Fonctions', kind: 'bool', make(r) {
    const C = pick(r, [
      { t: 'Le temps de traitement d’un serveur (en ms) dépend de la charge t (en milliers de requêtes par seconde)', u: 'ms', g: 'le temps de traitement minimal', obj: 'le serveur', say: (ok) => (ok ? 'valider le serveur' : 'refuser le serveur') },
      { t: 'La consommation d’un module radio (en mW) dépend du réglage t de son amplificateur', u: 'mW', g: 'la consommation minimale', obj: 'le module', say: (ok) => (ok ? 'valider le module radio' : 'refuser le module radio') },
    ]);
    const c = pick(r, [1, 1, 2]), h = ri(r, 2, 6), T = h + ri(r, 2, 4), k = ri(r, 3, 15), M = k + pick(r, [-3, -2, -1, 0, 1, 2, 4]);
    const b = 2 * c * h, cst = c * h * h + k, ok = k <= M;
    const g = R`g(t) = ${c === 1 ? '' : c}t^2 - ${b}t + ${cst}`;
    return { p: { c, h, T, k, M }, ans: ok, say: C.say,
      text: R`${C.t} : \(${g}\) pour t dans [0 ; ${T}]. ${cap(C.obj)} est validé si ${C.g} est **au plus ${M} ${C.u}**.`,
      ask: `le minimum de g sur [0 ; ${T}] et sa comparaison à ${M} ${C.u}`,
      crit: `${cap(C.g)} au plus ${M} ${C.u}`,
      nom: R`t : réel de [0 ; ${T}] ; \(g(t)\) en ${C.u}.`,
      trad: R`On cherche \(\min_{[0;${T}]} g\) et on teste : minimum \(\leq ${M}\).`,
      outil: R`Fonction **du second degré** : je l’écris avec un carré (forme canonique), car un carré n’est jamais négatif. Contrôle possible par la dérivée.`,
      calc: R`\(g(t) = ${c === 1 ? '' : c}(t - ${h})^2 + ${k}\) (en développant : \(${c === 1 ? '' : c}(t^2 - ${2 * h}t + ${h * h}) + ${k} = ${c === 1 ? '' : c}t^2 - ${b}t + ${cst}\) ✔). Donc \(g(t) \geq ${k}\), égalité pour t = ${h}. **Minimum : ${k} ${C.u}**.`,
      ctrl: R`t = ${h} appartient à [0 ; ${T}]. Dérivée : \(g'(t) = ${2 * c}t - ${b}\), négative avant ${h} et positive après : c’est bien un minimum. Comparaison : ${k} ${ok ? '≤' : '>'} ${M}.`,
      res: `minimum ${k} ${C.u} → ${ok ? 'conforme' : 'non conforme'}`,
      row: [`${cap(C.g)} ≤ ${M} ${C.u}`, `minimum ${k} ${C.u} (en t = ${h}) ${ok ? '✔' : '✘'}`],
      oral: `Pour la partie fonction, j’ai écrit g avec un carré : g(t) est toujours au moins ${k}, et vaut ${k} en t = ${h}, qui est dans le domaine. Le minimum est donc ${k} ${C.u}, ${ok ? 'ce qui respecte' : 'ce qui dépasse'} la limite de ${M} ${C.u}.` };
  } };

  B.cplx = { theme: 'Nombres complexes', kind: 'bool', make(r) {
    const C = pick(r, [
      { t: 'Un étage de filtrage', obj: 'le convertisseur', say: (ok) => (ok ? 'garder le filtre actuel' : 'ajouter un atténuateur devant le convertisseur') },
      { t: 'Un amplificateur de capteur', obj: 'l’entrée de la carte', say: (ok) => (ok ? 'raccorder le capteur directement' : 'ajouter un pont diviseur avant la carte') },
    ]);
    const [a0, b0, m] = pick(r, [[0.6, 0.8, 1], [0.3, 0.4, 0.5], [1.2, 0.5, 1.3], [0.8, 0.6, 1], [1.5, 2, 2.5], [0.5, 1.2, 1.3], [2.4, 0.7, 2.5], [1.6, 1.2, 2], [0.9, 1.2, 1.5]]);
    const a = a0 * pick(r, [1, -1]), b = b0 * pick(r, [1, -1]);
    const A = pick(r, [2, 3, 4, 5, 6, 8]), out = Math.round(A * m * 100) / 100;
    let V; do { V = Math.round((out + pick(r, [-1.5, -0.8, -0.3, 0, 0.4, 1, 2])) * 10) / 10; } while (V <= 0.5);
    const ok = Math.round(out * 100) <= Math.round(V * 100);
    const z = R`${fm(a)} ${b < 0 ? '-' : '+'} ${fm(Math.abs(b))}j`;
    return { p: { a, b, A, V }, ans: ok, say: C.say,
      text: R`${C.t} a un gain complexe \(z = ${z}\). L’amplitude de sortie vaut l’amplitude d’entrée multipliée par \(|z|\). L’entrée vaut ${ft(A)} V et ${C.obj} accepte **au plus ${ft(V, 1)} V**.`,
      ask: `l’amplitude de sortie, comparée à ${ft(V, 1)} V`,
      crit: `Amplitude de sortie au plus ${ft(V, 1)} V`,
      nom: R`z : gain complexe, partie réelle ${ft(a)}, partie imaginaire ${ft(b)} ; \(A_e = ${A}\) V ; \(A_s\) en V.`,
      trad: R`\(A_s = A_e \times |z|\) ; critère \(A_s \leq ${fm(V, 1)}\).`,
      outil: R`**Module** d’un complexe : \(|a + jb| = \sqrt{a^2 + b^2}\) (un réel positif), puis une multiplication.`,
      calc: R`\(|z| = \sqrt{${fm(a)}^2 + (${fm(b)})^2} = \sqrt{${fm(a * a, 4)} + ${fm(b * b, 4)}} = \sqrt{${fm(m * m, 4)}} = ${fm(m)}\). \(A_s = ${A} \times ${fm(m)} = ${fm(out)}\) V.`,
      ctrl: R`Le module est positif ; il n’est pas égal à |a| + |b| = ${ft(Math.abs(a) + Math.abs(b))}. Unité : volts des deux côtés. ${ft(out)} ${ok ? '≤' : '>'} ${ft(V, 1)}.`,
      res: `${ft(out)} V → ${ok ? 'conforme' : 'trop élevé'}`,
      row: [`Amplitude ≤ ${ft(V, 1)} V`, `${ft(out)} V ${ok ? '✔' : '✘'}`],
      oral: `Pour la partie complexes, le module de z vaut la racine de ${ft(a * a, 4)} plus ${ft(b * b, 4)}, soit ${ft(m)}. La sortie fait donc ${ft(out)} V, ${ok ? 'sous' : 'au-dessus de'} la limite de ${ft(V, 1)} V.` };
  } };

  B.matrice = { theme: 'Matrices', kind: 'bool', make(r) {
    const C = pick(r, [
      { t: 'Deux capteurs envoient des valeurs x et y sur un octet (entiers de 0 à 255). Pour la transmission, la passerelle code le couple par \\(Y = MX\\)', say: (ok) => (ok ? 'accepter la trame' : 'rejeter la trame') },
      { t: 'Un automate envoie deux consignes x et y codées sur un octet (entiers de 0 à 255). Elles sont mélangées par \\(Y = MX\\) avant l’envoi', say: (ok) => (ok ? 'appliquer les consignes' : 'rejeter les consignes') },
    ]);
    let a, b, c, d, det;
    do { a = ri(r, 1, 4); b = ri(r, 0, 3); c = ri(r, 0, 3); d = ri(r, 1, 4); det = a * d - b * c; } while (det < 1 || det > 6 || (b === 0 && c === 0));
    const bad = r() < 0.4, x = bad && r() < 0.5 ? ri(r, 256, 300) : ri(r, 12, 250), y = bad && x <= 255 ? ri(r, 256, 300) : ri(r, 12, 250);
    const y1 = a * x + b * y, y2 = c * x + d * y, ok = x <= 255 && y <= 255;
    const M = R`\begin{pmatrix} ${a} & ${b} \\ ${c} & ${d} \end{pmatrix}`;
    return { p: { a, b, c, d, y1, y2 }, ans: ok, say: C.say,
      text: R`${C.t} avec \(M = ${M}\) et \(X = \begin{pmatrix} x \\ y \end{pmatrix}\). On reçoit \(Y = \begin{pmatrix} ${y1} \\ ${y2} \end{pmatrix}\). La trame n’est acceptée que si x et y sont **tous les deux** des entiers de 0 à 255.`,
      ask: 'les valeurs x et y envoyées, et leur validité',
      crit: 'x et y entiers compris entre 0 et 255',
      nom: R`x, y : valeurs envoyées (entiers) ; \(Y\) : vecteur reçu.`,
      trad: R`\(MX = Y\), soit le système \(${a}x + ${b}y = ${y1}\) et \(${c}x + ${d}y = ${y2}\).`,
      outil: R`**Inverse** de M (si son déterminant n’est pas nul), puis contrôle en remultipliant.`,
      calc: R`\(\det M = ${a} \times ${d} - ${b} \times ${c} = ${det} \neq 0\). \(M^{-1} = ${det === 1 ? '' : R`\dfrac{1}{${det}}`}\begin{pmatrix} ${d} & ${-b} \\ ${-c} & ${a} \end{pmatrix}\), d’où \(x = ${det === 1 ? '' : R`\dfrac{1}{${det}}`}(${d} \times ${y1} - ${b} \times ${y2}) = ${x}\) et \(y = ${det === 1 ? '' : R`\dfrac{1}{${det}}`}(${a} \times ${y2} - ${c} \times ${y1}) = ${y}\).`,
      ctrl: R`\(${a} \times ${x} + ${b} \times ${y} = ${y1}\) ✔ et \(${c} \times ${x} + ${d} \times ${y} = ${y2}\) ✔ (les **deux** sorties). ${ok ? 'x et y sont bien entre 0 et 255.' : `${x > 255 ? 'x = ' + x : 'y = ' + y} dépasse 255 : ce n’est pas un octet.`}`,
      res: `x = ${x}, y = ${y} → ${ok ? 'valides' : 'invalides'}`,
      row: ['x et y entre 0 et 255', `x = ${x}, y = ${y} ${ok ? '✔' : '✘'}`],
      oral: `Pour la partie matrices, le déterminant vaut ${det}, donc M est inversible. Je retrouve x = ${x} et y = ${y}, et je contrôle en remultipliant les deux lignes. ${ok ? 'Les deux valeurs tiennent sur un octet.' : 'Une valeur dépasse 255 : ce n’est pas un octet valide.'}` };
  } };

  B.stats = { theme: 'Statistiques', kind: 'bool', make(r) {
    const C = pick(r, [
      { t: 'tensions d’alimentation mesurées sur une carte', u: 'V', say: (ok) => (ok ? 'accepter l’alimentation' : 'refuser l’alimentation') },
      { t: 'temps de réponse (ping) mesurés vers un serveur', u: 'ms', say: (ok) => (ok ? 'accepter le lien' : 'refuser le lien') },
      { t: 'températures relevées dans une baie réseau', u: '°C', say: (ok) => (ok ? 'garder la ventilation actuelle' : 'renforcer la ventilation') },
    ]);
    let X, N, S, Q, lo, hi, SM, meanOk, sdOk;
    for (let k = 0; k < 200; k++) {
      N = ri(r, 4, 6); const base = ri(r, 30, 120);
      X = Array.from({ length: N }, () => base + pick(r, [-4, -3, -2, -1, 0, 0, 1, 2, 3, 4]));
      S = X.reduce((s, v) => s + v, 0); Q = X.reduce((s, v) => s + v * v, 0);
      const w = ri(r, 2, 4), sh = pick(r, [0, 0, 0, -3, 3, -5, 5]);
      lo = base - w + sh; hi = base + w + sh;                       // en dixièmes
      const sd0 = Math.sqrt(Math.max(0, N * Q - S * S)) / N / 10;
      SM = Math.max(5, Math.round(sd0 * 100 * ri(r, 60, 160) / 100));   // en centièmes, autour de σ
      const num = 100 * (N * Q - S * S), den = N * N * SM * SM;      // σ ≤ SM ⇔ num ≤ den (exact)
      if (Math.abs(Math.sqrt(Math.max(0, N * Q - S * S)) / N / 10 - SM / 100) < 0.006) continue;  // pas de quasi-égalité
      meanOk = S >= lo * N && S <= hi * N; sdOk = num <= den;
      if (Math.abs(S / N - lo) < 0.05 || Math.abs(S / N - hi) < 0.05) continue;
      break;
    }
    const ok = meanOk && sdOk, mean = S / N / 10, sd = Math.sqrt((N * Q - S * S) / (N * N)) / 10;
    const vals = X.map((v) => ft(v / 10, 1)).join(' ; ');
    const dev = X.map((v) => fm(v / 10 - mean, 3)).join(R`\,;\,`);
    return { p: { X, lo, hi, SM }, ans: ok, say: C.say,
      text: `On a relevé ${N} ${C.t} : ${vals} (${C.u}). La série est acceptée si sa **moyenne est dans [${ft(lo / 10, 1)} ; ${ft(hi / 10, 1)}]** et si son **écart type de population est au plus ${ft(SM / 100, 2)}**.`,
      ask: 'la moyenne et l’écart type de population de la série, comparés aux deux limites',
      crit: `Moyenne dans [${ft(lo / 10, 1)} ; ${ft(hi / 10, 1)}] **et** écart type au plus ${ft(SM / 100, 2)}`,
      nom: R`\(x_1, \ldots, x_{${N}}\) : les ${N} mesures (${C.u}) ; N = ${N}.`,
      trad: R`Deux conditions : \(${fm(lo / 10, 1)} \leq \bar{x} \leq ${fm(hi / 10, 1)}\) **et** \(\sigma \leq ${fm(SM / 100, 2)}\).`,
      outil: R`**Moyenne** et **écart type de population** (division par N : touche σx, pas sx).`,
      calc: R`\(\bar{x} = \dfrac{${fm(S / 10, 1)}}{${N}} ${Number.isInteger(S / N) ? '=' : R`\approx`} ${fm(mean, 3)}\). Écarts : \(${dev}\). \(\sigma = \sqrt{\dfrac{\sum (x_i - \bar{x})^2}{${N}}} \approx ${fm(sd, 4)}\).`,
      ctrl: R`Moyenne ${meanOk ? 'dans' : 'hors de'} l’intervalle ; \(\sigma \approx ${fm(sd, 4)} ${sdOk ? R`\leq` : '>'} ${fm(SM / 100, 2)}\). Avec sx (division par ${N - 1}) on trouverait ${ft(sd * Math.sqrt(N / (N - 1)), 4)} : ce n’est pas l’indicateur demandé.`,
      res: `moyenne ≈ ${ft(mean, 3)}, σ ≈ ${ft(sd, 4)} → ${ok ? 'acceptée' : 'refusée'}`,
      row: [`Moyenne dans [${ft(lo / 10, 1)} ; ${ft(hi / 10, 1)}] et σ ≤ ${ft(SM / 100, 2)}`, `x̄ ≈ ${ft(mean, 3)} ${meanOk ? '✔' : '✘'} ; σ ≈ ${ft(sd, 4)} ${sdOk ? '✔' : '✘'}`],
      oral: `Pour la partie statistique, la moyenne vaut environ ${ft(mean, 3)} et l’écart type de population environ ${ft(sd, 4)}. ${ok ? 'Les deux limites sont respectées.' : (meanOk ? 'La moyenne convient mais l’écart type est trop grand.' : (sdOk ? 'L’écart type convient mais la moyenne sort de l’intervalle.' : 'Aucune des deux limites n’est respectée.'))}` };
  } };

  const INT = ['suiteA', 'suiteG', 'affine', 'proba'], BOOL = ['quad', 'cplx', 'matrice', 'stats'];
  const INTRO = [
    'Un technicien prépare la mise en service d’une nouvelle installation. Deux vérifications indépendantes sont nécessaires avant de décider.',
    'Une équipe réseau doit valider un site distant avant de l’ouvrir aux utilisateurs. Le dossier contient deux séries de données.',
    'Avant la livraison d’un système de supervision, le responsable demande deux contrôles chiffrés.',
    'Un atelier de maintenance doit trancher sur une intervention. Il dispose de deux groupes de mesures et de modèles.',
  ];
  const STEPS = ['Lire la décision', 'Nommer les données', 'Traduire', 'Choisir l’outil', 'Calculer', 'Contrôler', 'Décider'];

  const why = (P, L) => (P.kind === 'int' ? `${P.ans} est le premier rang qui respecte le seuil` : (P.ans ? `la partie ${L} respecte sa limite` : `la partie ${L} ne respecte pas sa limite`));
  function make(seed) {
    const r = rng(seed);
    let ka, kb;
    if (r() < 0.75) { ka = pick(r, INT); kb = pick(r, BOOL); }
    else { ka = pick(r, BOOL); do { kb = pick(r, BOOL); } while (kb === ka); }
    if (B[ka].theme === B[kb].theme) kb = BOOL.filter((k) => B[k].theme !== B[ka].theme)[0];
    const A = Object.assign({ type: ka, theme: B[ka].theme, kind: B[ka].kind }, B[ka].make(r));
    const Bb = Object.assign({ type: kb, theme: B[kb].theme, kind: B[kb].kind }, B[kb].make(r));
    // propositions : la bonne + 3 qui se trompent sur au moins un critère
    const alt = (P) => (P.kind === 'int' ? [P.ans - 1, P.ans + 1, P.ans] : [!P.ans, P.ans]);
    const combos = [];
    for (const va of alt(A)) for (const vb of alt(Bb)) if (!(va === A.ans && vb === Bb.ans)) combos.push([va, vb]);
    const wrong = shuffle(r, combos.filter((c) => c[0] === A.ans || c[1] === Bb.ans)).concat(shuffle(r, combos.filter((c) => c[0] !== A.ans && c[1] !== Bb.ans)));
    const opts = shuffle(r, [[A.ans, Bb.ans]].concat(wrong.slice(0, 3))).map(([va, vb]) => ({ va, vb, ok: va === A.ans && vb === Bb.ans, label: cap(A.say(va)) + ' et ' + Bb.say(vb) + '.' }));
    const good = opts.find((o) => o.ok);
    const P = [A, Bb], th = A.theme + ' et ' + Bb.theme.toLowerCase();
    const both = (k) => P.map((x, i) => '**Partie ' + 'AB'[i] + ' (' + x.theme.toLowerCase() + ')** : ' + x[k]).join('\n\n');
    const steps = [
      `**Décision demandée** : choisir la seule proposition qui respecte **toutes** les conditions.\n\nCritères à vérifier :\n- ${A.crit} ;\n- ${Bb.crit}.\n\nDeux thèmes : **${th}**. Les deux parties se traitent séparément, puis se rejoignent dans la décision.`,
      both('nom'), both('trad'), both('outil'), both('calc'), both('ctrl'),
      `| Critère | Résultat |\n|---|---|\n| ${A.row[0]} | ${A.row[1]} |\n| ${Bb.row[0]} | ${Bb.row[1]} |\n\n**Décision** : ${good.label}\n\n++ Phrase de conclusion attendue : « ${cap(A.res)} ; ${Bb.res}. Je décide ${de(A.say(A.ans))} et ${de(Bb.say(Bb.ans))}, car ${why(A, 'A')} et ${why(Bb, 'B')}. »`,
    ];
    return { seed, themes: [A.theme, Bb.theme], parts: P, intro: pick(r, INTRO),
      question: 'Quelle décision prendre ? Une seule proposition respecte toutes les conditions.',
      simple: `Tu dois trouver ${A.ask}, puis ${Bb.ask}. Ensuite, tu compares chaque résultat à sa limite et tu choisis la seule proposition qui respecte tout.`,
      options: opts, answer: opts.indexOf(good), steps, stepNames: STEPS,
      oral: A.oral + ' ' + Bb.oral + ' Je décide donc ' + de(A.say(A.ans)) + ' et ' + de(Bb.say(Bb.ans)) + '.' };
  }

  REV.msujet = { make, branches: B, INT, BOOL, STEPS };
})();
