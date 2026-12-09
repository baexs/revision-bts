/* ===================== U3 : GÉNÉRATEUR INFINI D'EXERCICES DE CALCUL =====================
   Chaque type : make(r) → { q, simple, a (réponse : nombre ou texte), tol, unit, ph, sol }
   r() renvoie un réel dans [0 ; 1[ (graine reproductible : le n° de l'exercice). */
(function () {
  'use strict';
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));            // entier dans [a ; b]
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const nz = (r, a, b) => { let x = 0; while (!x) x = ri(r, a, b); return x; };
  const rnd = (x, d) => Math.round(x * 10 ** d) / 10 ** d;
  // nombres à la française : texte (12,5) et formule (12{,}5)
  const ft = (x, d) => { const s = (d == null ? String(+x) : rnd(x, d).toFixed(d).replace(/\.?0+$/, '')); return s.replace('-', '−').replace('.', ','); };
  const fm = (x, d) => ft(x, d).replace('−', '-').replace(',', '{,}');
  const sg = (x) => (x < 0 ? '- ' + fm(-x) : '+ ' + fm(x));               // terme signé dans une formule
  const poly = (c) => {                                                    // c = [a3, a2, a1, a0] → texte TeX
    const deg = c.length - 1; const parts = [];
    c.forEach((k, i) => { const p = deg - i; if (!k) return; const abs = Math.abs(k); const coef = abs === 1 && p > 0 ? '' : fm(abs); const v = p === 0 ? '' : p === 1 ? 'x' : 'x^{' + p + '}'; parts.push({ s: k < 0 ? '-' : '+', t: coef + v }); });
    if (!parts.length) return '0';
    return parts.map((x, i) => (i === 0 ? (x.s === '-' ? '-' : '') : ' ' + x.s + ' ') + x.t).join('');
  };
  const C = (n, k) => { let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  const T = [];
  /* ---------------- numération et logique ---------------- */
  T.push({ id: 'bin2dec', ch: 'num', lvl: 1, name: 'Binaire → décimal', make(r) {
    const n = ri(r, 1, 255); const b = n.toString(2).padStart(8, '0'); const w = [128, 64, 32, 16, 8, 4, 2, 1].filter((x, i) => b[i] === '1');
    return { q: R`Convertir l’octet **${b.slice(0, 4)} ${b.slice(4)}** en décimal.`, simple: 'Additionne les poids (128, 64, 32, 16, 8, 4, 2, 1) des bits qui valent 1.', a: n, ph: 'ex : 172',
      sol: R`Poids des bits à 1 : ${w.join(' + ')} = **${n}**.` };
  } });
  T.push({ id: 'dec2bin', ch: 'num', lvl: 1, name: 'Décimal → binaire (8 bits)', make(r) {
    const n = ri(r, 1, 255); const b = n.toString(2).padStart(8, '0'); let rest = n; const st = [];
    for (const p of [128, 64, 32, 16, 8, 4, 2, 1]) { if (rest >= p) { st.push(p + ' ✔'); rest -= p; } else st.push(p + ' ✘'); }
    return { q: R`Écrire **${n}** en binaire sur 8 bits.`, simple: 'Prends les puissances de 2 de la plus grande à la plus petite : si elle « rentre », bit 1 et on la retire, sinon bit 0.', a: b, alt: [b.slice(0, 4) + ' ' + b.slice(4)], ph: 'ex : 10101100',
      sol: R`On essaie 128, 64, 32, 16, 8, 4, 2, 1 : ${st.join(' · ')}.
Résultat : **${b.slice(0, 4)} ${b.slice(4)}**.` };
  } });
  T.push({ id: 'hex2dec', ch: 'num', lvl: 1, name: 'Hexadécimal → décimal', make(r) {
    const n = ri(r, 16, 255); const h = n.toString(16).toUpperCase(); const d1 = parseInt(h[0], 16), d2 = parseInt(h[1], 16);
    return { q: R`Convertir **0x${h}** en décimal.`, simple: 'Le chiffre de gauche compte pour 16, celui de droite pour 1 (A = 10 … F = 15).', a: n, ph: 'ex : 47',
      sol: R`\(0x${h} = ${d1} \times 16 + ${d2} = ${d1 * 16} + ${d2} = ${n}\).` };
  } });
  T.push({ id: 'hosts', ch: 'num', lvl: 1, name: 'Nombre d’hôtes d’un réseau', make(r) {
    const n = ri(r, 16, 30); const h = 2 ** (32 - n) - 2;
    return { q: R`Combien d’hôtes peut-on adresser dans un réseau **/${n}** ?`, simple: 'Compte les bits laissés aux machines, calcule 2 puissance ce nombre, puis retire l’adresse réseau et le broadcast.', a: h, ph: 'ex : 254',
      sol: R`Bits d’hôte : \(32 - ${n} = ${32 - n}\). Adresses : \(2^{${32 - n}} = ${2 ** (32 - n)}\). On retire réseau et broadcast : \(${2 ** (32 - n)} - 2 = ${h}\) hôtes.` };
  } });
  T.push({ id: 'boole', ch: 'num', lvl: 2, name: 'Évaluer une expression logique', make(r) {
    const a = ri(r, 0, 1), b = ri(r, 0, 1), c = ri(r, 0, 1);
    const forms = [
      { tex: R`\overline{a \cdot b} + c`, f: () => (1 - (a & b)) | c, step: R`\(a \cdot b = ${a & b}\), \(\overline{a \cdot b} = ${1 - (a & b)}\), puis OU avec \(c = ${c}\)` },
      { tex: R`a \cdot \overline{b} + \overline{a} \cdot c`, f: () => (a & (1 - b)) | ((1 - a) & c), step: R`\(a \cdot \overline{b} = ${a & (1 - b)}\) et \(\overline{a} \cdot c = ${(1 - a) & c}\)` },
      { tex: R`(a + b) \cdot \overline{c}`, f: () => (a | b) & (1 - c), step: R`\(a + b = ${a | b}\) et \(\overline{c} = ${1 - c}\)` },
      { tex: R`a \oplus b \oplus c`, f: () => a ^ b ^ c, step: R`XOR : 1 si le nombre de 1 est impair (ici ${a + b + c} bit(s) à 1)` },
    ];
    const F = pick(r, forms); const v = F.f();
    return { q: R`Calculer \(F = ${F.tex}\) pour \(a = ${a}\), \(b = ${b}\), \(c = ${c}\).`, simple: 'Remplace chaque lettre par sa valeur. NON inverse, ET vaut 1 seulement si tout vaut 1, OU vaut 1 si au moins un vaut 1.', a: v, ph: '0 ou 1',
      sol: R`${F.step} → \(F = ${v}\).` };
  } });
  /* ---------------- suites ---------------- */
  T.push({ id: 'arith', ch: 'suites', lvl: 1, name: 'Suite arithmétique : terme de rang n', make(r) {
    const u0 = ri(r, -20, 50), rr = nz(r, -9, 12), n = ri(r, 5, 40); const v = u0 + n * rr;
    return { q: R`\((u_n)\) est arithmétique de premier terme \(u_0 = ${u0}\) et de raison \(r = ${rr}\). Calculer \(u_{${n}}\).`, simple: 'Une suite arithmétique ajoute r à chaque étape : de u0 à un, on ajoute n fois r.', a: v,
      sol: R`\(u_n = u_0 + nr\), donc \(u_{${n}} = ${u0} + ${n} \times (${rr}) = ${v}\).` };
  } });
  T.push({ id: 'geom', ch: 'suites', lvl: 2, name: 'Suite géométrique : terme de rang n', make(r) {
    const u0 = ri(r, 2, 50) * 10, pct = pick(r, [-25, -20, -10, -5, 3, 5, 8, 10, 12, 15, 20]), q = 1 + pct / 100, n = ri(r, 3, 12); const v = rnd(u0 * q ** n, 2);
    return { q: R`Une grandeur vaut ${u0} au départ et ${pct > 0 ? 'augmente' : 'diminue'} de ${Math.abs(pct)} % à chaque étape. Calculer sa valeur après ${n} étapes (arrondie au centième).`, simple: `${pct > 0 ? 'Augmenter' : 'Baisser'} de ${Math.abs(pct)} %, c’est multiplier par ${ft(q)} : suite géométrique.`, a: v, tol: 0.011,
      sol: R`Raison \(q = 1 ${pct > 0 ? '+' : '-'} ${fm(Math.abs(pct) / 100)} = ${fm(q)}\). \(u_{${n}} = ${u0} \times ${fm(q)}^{${n}} \approx ${fm(v, 2)}\).` };
  } });
  T.push({ id: 'sumarith', ch: 'suites', lvl: 2, name: 'Somme des termes d’une suite arithmétique', make(r) {
    const u0 = ri(r, 1, 30), rr = ri(r, 1, 9), n = ri(r, 8, 30); const last = u0 + n * rr, S = (n + 1) * (u0 + last) / 2;
    return { q: R`Calculer \(S = u_0 + u_1 + \ldots + u_{${n}}\) pour la suite arithmétique \(u_0 = ${u0}\), \(r = ${rr}\).`, simple: R`\(S = \text{nombre de termes} \times \dfrac{\text{premier} + \text{dernier}}{2}\). Attention : de \(u_0\) à \(u_n\), il y a \(n + 1\) termes.`, a: S,
      sol: R`Dernier terme : \(u_{${n}} = ${u0} + ${n} \times ${rr} = ${last}\). Nombre de termes : ${n + 1}.
\(S = ${n + 1} \times \dfrac{${u0} + ${last}}{2} = ${S}\).` };
  } });
  T.push({ id: 'seuil', ch: 'suites', lvl: 3, name: 'Seuil d’une suite géométrique', make(r) {
    const u0 = ri(r, 1, 9) * 100, pct = pick(r, [4, 5, 6, 8, 10, 12, 15, 20]), q = 1 + pct / 100, k = pick(r, [2, 3, 5, 10]); const S = u0 * k; const n = Math.ceil(Math.log(k) / Math.log(q) - 1e-12);
    return { q: R`Le trafic d’un serveur vaut ${u0} requêtes/s et augmente de ${pct} % par mois. Au bout de combien de mois dépasse-t-il ${S} requêtes/s ?`, simple: R`Cherche le plus petit entier n tel que \(${u0} \times ${fm(q)}^{n} \geq ${S}\) (logarithme ou essais à la calculatrice).`, a: n, ph: 'nombre de mois',
      sol: R`On veut \(${u0} \times ${fm(q)}^n \geq ${S}\), soit \(${fm(q)}^n \geq ${k}\), donc \(n \geq \dfrac{\ln ${k}}{\ln ${fm(q)}} \approx ${fm(Math.log(k) / Math.log(q), 2)}\).
Le premier entier qui convient : **${n} mois**.` };
  } });
  /* ---------------- fonctions ---------------- */
  T.push({ id: 'expeq', ch: 'fonc', lvl: 2, name: 'Équation exponentielle', make(r) {
    const a = pick(r, [-3, -2, -1, 2, 3, 4, 5]), k = pick(r, [2, 3, 5, 7, 10, 0.5, 0.2]); const x = rnd(Math.log(k) / a, 3);
    return { q: R`Résoudre \(e^{${a}x} = ${fm(k)}\) (arrondir \(x\) au millième).`, simple: R`Prends le logarithme népérien des deux côtés : \(\ln\left(e^{ax}\right) = ax\).`, a: x, tol: 0.0011,
      sol: R`\(e^{${a}x} = ${fm(k)} \iff ${a}x = \ln ${fm(k)} \iff x = \dfrac{\ln ${fm(k)}}{${a}} \approx ${fm(x, 3)}\).` };
  } });
  T.push({ id: 'rc', ch: 'fonc', lvl: 3, name: 'Charge d’un condensateur', make(r) {
    const E = pick(r, [5, 9, 12, 24]), tau = pick(r, [1, 2, 4.7, 10, 22]), p = pick(r, [0.5, 0.6, 0.7, 0.8, 0.9]); const u = rnd(E * p, 2); const t = rnd(-tau * Math.log(1 - p), 2);
    return { q: R`\(u_C(t) = ${E}(1 - e^{-t/\tau})\) avec \(\tau = ${fm(tau)}\) ms. À quel instant \(u_C = ${fm(u)}\) V ? (en ms, au centième)`, simple: 'Isole l’exponentielle, puis prends le logarithme népérien.', a: t, tol: 0.011, unit: 'ms',
      sol: R`\(${E}(1 - e^{-t/\tau}) = ${fm(u)} \iff e^{-t/\tau} = 1 - ${fm(p)} = ${fm(1 - p, 2)}\)
\(\iff t = -\tau \ln ${fm(1 - p, 2)} = -${fm(tau)} \times (${fm(Math.log(1 - p), 4)}) \approx ${fm(t, 2)}\) ms.` };
  } });
  /* ---------------- dérivation ---------------- */
  T.push({ id: 'derpoly', ch: 'deriv', lvl: 1, name: 'Nombre dérivé d’un polynôme', make(r) {
    const c = [ri(r, -3, 4), ri(r, -6, 6), ri(r, -9, 9), ri(r, -9, 9)]; if (!c[0]) c[0] = 2; const x = ri(r, -3, 3);
    const d = [3 * c[0], 2 * c[1], c[2]]; const v = d[0] * x * x + d[1] * x + d[2];
    return { q: R`\(f(x) = ${poly(c)}\). Calculer \(f'(${x})\).`, simple: 'Dérive terme à terme (x³ → 3x², x² → 2x, x → 1, constante → 0), puis remplace x.', a: v,
      sol: R`\(f'(x) = ${poly(d)}\).
\(f'(${x}) = ${d[0]} \times (${x})^2 ${sg(d[1])} \times (${x}) ${sg(d[2])} = ${v}\).` };
  } });
  T.push({ id: 'derexp', ch: 'deriv', lvl: 2, name: 'Dérivée d’un produit avec exponentielle', make(r) {
    const a = nz(r, -4, 4), b = ri(r, -5, 5), k = pick(r, [-2, -1, 1, 2]), x = pick(r, [0, 0, 1]);
    const v = rnd((a + k * (a * x + b)) * Math.exp(k * x), 3);
    const ek = k === 1 ? 'e^{x}' : k === -1 ? 'e^{-x}' : R`e^{${k}x}`;
    return { q: R`\(f(x) = (${poly([a, b])})${ek}\). Calculer \(f'(${x})\) (arrondi au millième).`, simple: R`Formule du produit \((uv)' = u'v + uv'\) avec \(u = ax + b\) et \(v = e^{kx}\), \(v' = k\,e^{kx}\).`, a: v, tol: 0.0011,
      sol: R`\(u = ${poly([a, b])}\), \(u' = ${a}\) ; \(v = ${ek}\), \(v' = ${k}${ek}\).
\(f'(x) = ${a}${ek} + (${poly([a, b])}) \times ${k}${ek} = (${poly([k * a, a + k * b])})${ek}\).
\(f'(${x}) = (${a + k * b} ${sg(k * a * x)})e^{${k * x}} \approx ${fm(v, 3)}\).` };
  } });
  /* ---------------- intégrales ---------------- */
  T.push({ id: 'intpoly', ch: 'integ', lvl: 2, name: 'Intégrale d’un polynôme', make(r) {
    const c = [ri(r, -3, 3), ri(r, -4, 6), ri(r, -5, 5)]; if (!c[0] && !c[1]) c[1] = 2; const a = ri(r, -2, 1), b = a + ri(r, 1, 3);
    const F = (x) => c[0] * x ** 3 / 3 + c[1] * x ** 2 / 2 + c[2] * x; const v = rnd(F(b) - F(a), 3);
    const prim = [c[0] ? (c[0] === 3 ? 'x^3' : R`\dfrac{${c[0]}}{3}x^3`) : '', c[1] ? (c[1] === 2 ? 'x^2' : R`\dfrac{${c[1]}}{2}x^2`) : '', c[2] ? c[2] + 'x' : ''].filter(Boolean).join(' + ').replace(/\+ -/g, '- ');
    return { q: R`Calculer \(I = \int_{${a}}^{${b}} (${poly(c)})\,dx\) (valeur exacte ou arrondie au millième).`, simple: 'Trouve une primitive (exposant + 1, puis divise par le nouvel exposant), puis calcule F(b) − F(a).', a: v, tol: 0.0011,
      sol: R`Une primitive : \(F(x) = ${prim || '0'}\).
\(I = F(${b}) - F(${a}) = ${fm(F(b), 3)} - (${fm(F(a), 3)}) \approx ${fm(v, 3)}\).` };
  } });
  T.push({ id: 'moyenne', ch: 'integ', lvl: 2, name: 'Valeur moyenne d’une tension', make(r) {
    const A = pick(r, [2, 3, 4, 5, 10]), T0 = pick(r, [2, 4, 5, 10, 20]); const v = A * T0 / 2;
    return { q: R`Une tension en dent de scie vaut \(u(t) = ${A}t\) (V, t en ms) pour \(t \in [0 ; ${T0}]\), puis le motif se répète. Calculer sa valeur moyenne.`, simple: 'Valeur moyenne = (1 / T) × intégrale de u sur une période.', a: v, unit: 'V',
      sol: R`\(\mu = \dfrac{1}{${T0}}\int_0^{${T0}} ${A}t\,dt = \dfrac{1}{${T0}}\Big[\dfrac{${A}}{2}t^2\Big]_0^{${T0}} = \dfrac{1}{${T0}} \times ${fm(A * T0 * T0 / 2)} = ${fm(v)}\) V.` };
  } });
  /* ---------------- complexes ---------------- */
  const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15], [12, 16, 20], [20, 21, 29]];
  T.push({ id: 'module', ch: 'cplx', lvl: 1, name: 'Module d’un nombre complexe', make(r) {
    const [x, y, m] = pick(r, TRIPLES); const a = x * pick(r, [1, -1]), b = y * pick(r, [1, -1]); const sw = r() < 0.5;
    const re = sw ? b : a, im = sw ? a : b;
    return { q: R`Calculer le module de \(z = ${re} ${im < 0 ? '-' : '+'} ${Math.abs(im)}j\).`, simple: R`Le module est la distance à l’origine : \(|z| = \sqrt{a^{2} + b^{2}}\) (a : partie réelle, b : partie imaginaire).`, a: m,
      sol: R`\(|z| = \sqrt{(${re})^2 + (${im})^2} = \sqrt{${re * re} + ${im * im}} = \sqrt{${m * m}} = ${m}\).` };
  } });
  T.push({ id: 'zrc', ch: 'cplx', lvl: 3, name: 'Impédance d’un circuit RC série', make(r) {
    const R0 = pick(r, [100, 220, 470, 1000, 2200]), Cn = pick(r, [10, 47, 100, 220, 470]), f = pick(r, [50, 100, 500, 1000, 5000]);
    const w = 2 * Math.PI * f, Xc = 1 / (Cn * 1e-9 * w); const Z = rnd(Math.sqrt(R0 * R0 + Xc * Xc), 0);
    return { q: R`Un résistor \(R = ${R0}\) Ω et un condensateur \(C = ${Cn}\) nF sont en série, à la fréquence \(f = ${f}\) Hz. Calculer le module de l’impédance \(Z = R + \dfrac{1}{jC\omega}\) (à l’ohm près).`, simple: R`Calcule \(\omega = 2\pi f\), puis la réactance \(\dfrac{1}{C\omega}\) ; le module vaut \(\sqrt{R^{2} + \left(\dfrac{1}{C\omega}\right)^{2}}\).`, a: Z, tol: 1.01, unit: 'Ω',
      sol: R`\(\omega = 2\pi \times ${f} \approx ${fm(w, 1)}\) rad/s ; \(\dfrac{1}{C\omega} = \dfrac{1}{${Cn} \times 10^{-9} \times ${fm(w, 1)}} \approx ${fm(Xc, 0)}\) Ω.
\(Z = ${R0} - ${fm(Xc, 0)}j\) et \(|Z| = \sqrt{${R0}^2 + ${fm(Xc, 0)}^2} \approx ${fm(Z, 0)}\) Ω.` };
  } });
  /* ---------------- probabilités et statistiques ---------------- */
  T.push({ id: 'binom', ch: 'proba', lvl: 2, name: 'Loi binomiale : P(X = k)', make(r) {
    const n = ri(r, 5, 15), p = pick(r, [0.05, 0.1, 0.2, 0.25, 0.3, 0.5]), k = ri(r, 0, Math.min(4, n)); const v = rnd(C(n, k) * p ** k * (1 - p) ** (n - k), 4);
    return { q: R`Chaque paquet est perdu avec la probabilité ${ft(p)}, indépendamment. On envoie ${n} paquets ; \(X\) = nombre de paquets perdus. Calculer \(P(X = ${k})\) (arrondi au dix-millième).`, simple: R`X suit une loi binomiale \(\mathcal{B}(n\,;\,p)\) : \(P(X = k) = \binom{n}{k}\,p^{k}\,(1 - p)^{n - k}\).`, a: v, tol: 0.00011,
      sol: R`\(X \sim \mathcal{B}(${n} ; ${fm(p)})\).
\(P(X = ${k}) = \binom{${n}}{${k}} \times ${fm(p)}^{${k}} \times ${fm(1 - p)}^{${n - k}} = ${C(n, k)} \times ${fm(p ** k, 6)} \times ${fm((1 - p) ** (n - k), 6)} \approx ${fm(v, 4)}\).` };
  } });
  T.push({ id: 'cond', ch: 'proba', lvl: 3, name: 'Arbre et probabilité conditionnelle', make(r) {
    const pA = pick(r, [0.02, 0.05, 0.1, 0.2, 0.3]), pBA = pick(r, [0.8, 0.9, 0.95, 0.99]), pBnA = pick(r, [0.01, 0.02, 0.05, 0.1]);
    const pAB = pA * pBA, pB = pAB + (1 - pA) * pBnA, v = rnd(pAB / pB, 3);
    return { q: R`${ft(pA * 100)} % des disques d’un parc sont défectueux. Un test signale ${ft(pBA * 100)} % des disques défectueux, mais aussi ${ft(pBnA * 100)} % des disques sains. Un disque est signalé : quelle est la probabilité qu’il soit vraiment défectueux ? (au millième)`, simple: 'Construis l’arbre (défectueux ou non, puis signalé ou non) : P(défectueux sachant signalé) = P(défectueux et signalé) / P(signalé).', a: v, tol: 0.0011,
      sol: R`\(P(D \cap S) = ${fm(pA)} \times ${fm(pBA)} = ${fm(pAB, 5)}\).
\(P(S) = ${fm(pAB, 5)} + ${fm(1 - pA)} \times ${fm(pBnA)} = ${fm(pB, 5)}\).
\(P_S(D) = \dfrac{${fm(pAB, 5)}}{${fm(pB, 5)}} \approx ${fm(v, 3)}\).` };
  } });
  T.push({ id: 'stat', ch: 'proba', lvl: 1, name: 'Moyenne d’une série statistique', make(r) {
    const n = ri(r, 4, 6); const xs = Array.from({ length: n }, () => ri(r, 8, 60)); const m = rnd(xs.reduce((s, x) => s + x, 0) / n, 2);
    return { q: R`Latences mesurées (ms) : ${xs.join(' ; ')}. Calculer la moyenne (au centième).`, simple: 'Additionne toutes les valeurs puis divise par leur nombre.', a: m, tol: 0.011, unit: 'ms',
      sol: R`\(\bar{x} = \dfrac{${xs.join(' + ')}}{${n}} = \dfrac{${xs.reduce((s, x) => s + x, 0)}}{${n}} \approx ${fm(m, 2)}\) ms.` };
  } });
  /* ---------------- matrices ---------------- */
  T.push({ id: 'det', ch: 'mat', lvl: 1, name: 'Déterminant d’une matrice 2 × 2', make(r) {
    const a = ri(r, -6, 9), b = ri(r, -6, 9), c = ri(r, -6, 9), d = ri(r, -6, 9); const v = a * d - b * c;
    return { q: R`Calculer le déterminant de \(A = \begin{pmatrix}${a} & ${b}\\ ${c} & ${d}\end{pmatrix}\). La matrice est-elle inversible ?`, simple: 'det = ad − bc (diagonale principale moins l’autre diagonale). Inversible si det ≠ 0.', a: v,
      sol: R`\(\det A = ${a} \times ${d} - ${b} \times (${c}) = ${a * d} - (${b * c}) = ${v}\) : ${v ? 'non nul, donc \\(A\\) est **inversible**.' : 'nul, donc \\(A\\) n’est **pas** inversible.'}` };
  } });
  T.push({ id: 'prodmat', ch: 'mat', lvl: 2, name: 'Coefficient d’un produit de matrices', make(r) {
    const A = [[ri(r, -3, 5), ri(r, -3, 5)], [ri(r, -3, 5), ri(r, -3, 5)]], B = [[ri(r, -3, 5), ri(r, -3, 5)], [ri(r, -3, 5), ri(r, -3, 5)]]; const i = ri(r, 0, 1), j = ri(r, 0, 1);
    const v = A[i][0] * B[0][j] + A[i][1] * B[1][j];
    const m = (M) => R`\begin{pmatrix}${M[0][0]} & ${M[0][1]}\\ ${M[1][0]} & ${M[1][1]}\end{pmatrix}`;
    return { q: R`\(A = ${m(A)}\) et \(B = ${m(B)}\). Calculer le coefficient de la ligne ${i + 1}, colonne ${j + 1} de \(AB\).`, simple: 'Ligne ' + (i + 1) + ' de A × colonne ' + (j + 1) + ' de B : multiplie terme à terme et additionne.', a: v,
      sol: R`Ligne ${i + 1} de \(A\) : (${A[i][0]} ; ${A[i][1]}) ; colonne ${j + 1} de \(B\) : (${B[0][j]} ; ${B[1][j]}).
\((AB)_{${i + 1},${j + 1}} = ${A[i][0]} \times ${B[0][j]} + ${A[i][1]} \times ${B[1][j]} = ${v}\).` };
  } });

  /* ---------------- physique de l'E4 (contexte réseau et informatique) ---------------- */
  const lg = (x) => Math.log10(x);
  const rel = (a, p) => Math.max(Math.abs(a) * p, 1e-9);                   // tolérance relative
  T.push({ id: 'ohm', ch: 'phys', lvl: 1, name: 'Loi d’Ohm et puissance', make(r) {
    const R0 = pick(r, [47, 68, 100, 150, 220, 330, 470, 680, 1000]), U = pick(r, [3.3, 5, 9, 12, 24]);
    const C = pick(r, ['une résistance de tirage sur la carte d’un capteur', 'la résistance de charge d’un module PoE de test', 'un témoin lumineux de baie avec sa résistance']);
    if (r() < 0.5) {
      const I = U / R0 * 1000;
      return { q: R`On applique \(U = ${fm(U)}\,\text{V}\) aux bornes de ${C}, de résistance \(R = ${R0}\,\Omega\). Calculer le courant \(I\) en mA.`, simple: R`Loi d’Ohm : \(I = U / R\), puis conversion en milliampères.`, a: rnd(I, 2), tol: rel(I, 0.01), unit: 'mA', ph: 'ex : 10,6',
        sol: R`\[\begin{aligned}I &= \dfrac{U}{R} = \dfrac{${fm(U)}}{${R0}}\\ &\approx ${fm(I / 1000, 5)}\,\text{A} \approx ${fm(I, 2)}\,\text{mA}\end{aligned}\]` };
    }
    const P = U * U / R0 * 1000;
    return { q: R`On applique \(U = ${fm(U)}\,\text{V}\) aux bornes de ${C}, de résistance \(R = ${R0}\,\Omega\). Quelle puissance dissipe-t-elle, en mW ?`, simple: R`\(P = U \times I\) avec \(I = U/R\), donc \(P = U^{2}/R\).`, a: rnd(P, 1), tol: rel(P, 0.01), unit: 'mW', ph: 'ex : 52,3',
      sol: R`\[\begin{aligned}P &= \dfrac{U^{2}}{R} = \dfrac{${fm(U)}^{2}}{${R0}}\\ &\approx ${fm(P / 1000, 4)}\,\text{W} \approx ${fm(P, 1)}\,\text{mW}\end{aligned}\]` };
  } });
  T.push({ id: 'periode', ch: 'phys', lvl: 1, name: 'Période et fréquence', make(r) {
    if (r() < 0.5) {
      const Tp = pick(r, [1, 2, 4, 5, 8, 10, 20, 25, 40, 50]), f = 1000 / Tp;
      return { q: R`L’horloge d’un bus de communication a une période \(T = ${Tp}\,\mu\text{s}\). Calculer sa fréquence en kHz.`, simple: R`\(f = 1/T\), avec \(T\) en secondes.`, a: rnd(f, 3), tol: rel(f, 0.005), unit: 'kHz', ph: 'ex : 125',
        sol: R`\[\begin{aligned}f &= \dfrac{1}{T} = \dfrac{1}{${Tp} \times 10^{-6}}\\ &= ${fm(f * 1000, 1)}\,\text{Hz} = ${fm(f, 3)}\,\text{kHz}\end{aligned}\]` };
    }
    const B = pick(r, [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200]), t = 1e6 / B;
    return { q: R`Une liaison série fonctionne à ${B} bauds (un bit par symbole). Quelle est la durée d’un bit, en µs ?`, simple: R`La durée d’un bit est l’inverse du débit : \(T_b = 1/D\).`, a: rnd(t, 2), tol: rel(t, 0.005), unit: 'µs', ph: 'ex : 104,17',
      sol: R`\[\begin{aligned}T_b &= \dfrac{1}{${B}}\,\text{s}\\ &\approx ${fm(t, 2)}\,\mu\text{s}\end{aligned}\]` };
  } });
  T.push({ id: 'attenu', ch: 'phys', lvl: 2, name: 'Décibels : atténuation d’un câble ou d’une fibre', make(r) {
    const M = pick(r, [{ n: 'une fibre monomode', a: pick(r, [0.2, 0.25, 0.35]), L: ri(r, 5, 60) }, { n: 'une fibre multimode', a: pick(r, [2.5, 3]), L: ri(r, 1, 4) / 2 }, { n: 'un câble coaxial', a: pick(r, [0.2, 0.3]), L: ri(r, 10, 60) }]);
    const per = M.n === 'un câble coaxial' ? 'dB/m' : 'dB/km', Lu = M.n === 'un câble coaxial' ? 'm' : 'km';
    const Pin = pick(r, [-3, 0, 3, 5]), nc = ri(r, 1, 4), A = M.a * M.L + nc * 0.5;
    if (r() < 0.6) {
      const Pout = Pin - A;
      return { q: R`Un émetteur injecte \(${fm(Pin)}\,\text{dBm}\) dans ${M.n} de ${fm(M.L)} ${Lu} (atténuation linéique ${fm(M.a)} ${per}), avec ${nc} connecteur(s) de 0,5 dB chacun. Calculer la puissance reçue en dBm.`, simple: R`En décibels, les pertes s’**ajoutent** : on retranche l’atténuation totale à la puissance émise.`, a: rnd(Pout, 2), tol: 0.06, unit: 'dBm', ph: 'ex : −8,5',
        sol: R`\[\begin{aligned}A &= ${fm(M.a)} \times ${fm(M.L)} + ${nc} \times 0{,}5 = ${fm(A, 2)}\,\text{dB}\\ P_{\text{rx}} &= ${fm(Pin)} - ${fm(A, 2)} = ${fm(Pout, 2)}\,\text{dBm}\end{aligned}\]` };
    }
    const fr = 100 * 10 ** (-A / 10);
    return { q: R`Une liaison sur ${M.n} de ${fm(M.L)} ${Lu} (atténuation ${fm(M.a)} ${per}) comporte ${nc} connecteur(s) de 0,5 dB. Quel pourcentage de la puissance émise arrive au bout ?`, simple: R`Calcule l’atténuation totale \(A\) en dB, puis la fraction \(10^{-A/10}\).`, a: rnd(fr, 2), tol: Math.max(0.05, fr * 0.01), unit: '%', ph: 'ex : 41,7',
      sol: R`\[\begin{aligned}A &= ${fm(M.a)} \times ${fm(M.L)} + ${nc} \times 0{,}5 = ${fm(A, 2)}\,\text{dB}\\ \dfrac{P_{\text{rx}}}{P_{\text{tx}}} &= 10^{-${fm(A, 2)}/10} \approx ${fm(fr / 100, 4)} = ${fm(fr, 2)}\,\%\end{aligned}\]` };
  } });
  T.push({ id: 'bilanwifi', ch: 'phys', lvl: 3, name: 'Bilan de liaison Wi-Fi', make(r) {
    const Ptx = pick(r, [14, 15, 17, 20]), Gt = pick(r, [2, 3, 5]), Gr = pick(r, [0, 2, 3]), f = pick(r, [2412, 2437, 2462, 5180, 5500]), d = pick(r, [8, 12, 15, 20, 25, 30, 40, 60]), nm = ri(r, 0, 3), Lm = f > 3000 ? 6 : 4;
    const t1 = rnd(20 * lg(d / 1000), 2), t2 = rnd(20 * lg(f), 2), F = rnd(t1 + t2 + 32.44, 2), Prx = rnd(Ptx + Gt + Gr - F - nm * Lm, 2);
    return { q: R`Un point d’accès émet \(${Ptx}\,\text{dBm}\) sur le canal à \(${f}\,\text{MHz}\), avec une antenne de \(${Gt}\,\text{dBi}\). Un poste à \(${d}\,\text{m}\) a une antenne de \(${Gr}\,\text{dBi}\) ; ${nm} mur(s) de ${Lm} dB les séparent. Avec \(\text{FSPL} = 20\log(d_{\text{km}}) + 20\log(f_{\text{MHz}}) + 32{,}44\), calculer la puissance reçue en dBm.`, simple: R`Puissance reçue = puissance émise + gains d’antennes − affaiblissement en espace libre − pertes des murs.`, a: Prx, tol: 0.15, unit: 'dBm', ph: 'ex : −58,4',
      sol: R`\[\begin{aligned}\text{FSPL} &= 20\log(${fm(d / 1000, 3)}) + 20\log(${f}) + 32{,}44\\ &= ${fm(t1, 2)} + ${fm(t2, 2)} + 32{,}44 = ${fm(F, 2)}\,\text{dB}\\ P_{\text{rx}} &= ${Ptx} + ${Gt} + ${Gr} - ${fm(F, 2)} - ${nm} \times ${Lm}\\ &= ${fm(Prx, 2)}\,\text{dBm}\end{aligned}\]` };
  } });
  T.push({ id: 'rapidite', ch: 'phys', lvl: 1, name: 'Débit binaire et rapidité de modulation', make(r) {
    const M = pick(r, [2, 4, 16, 64, 256]), Rb = pick(r, [1, 2, 4, 5, 10, 20]), k = Math.log2(M), D = Rb * k, nm = { 2: 'BPSK', 4: 'QPSK', 16: '16-QAM', 64: '64-QAM', 256: '256-QAM' }[M];
    if (r() < 0.6) return { q: R`Une liaison radio utilise une modulation ${nm} (\(M = ${M}\)) à ${Rb} Mbauds. Calculer le débit binaire en Mbit/s.`, simple: R`Chaque symbole porte \(\log_2 M\) bits : \(D = R \log_2 M\).`, a: D, tol: 0.001, unit: 'Mbit/s', ph: 'ex : 24',
      sol: R`\[\begin{aligned}D &= R\log_2 M = ${Rb} \times 10^{6} \times \log_2 ${M}\\ &= ${Rb} \times 10^{6} \times ${k} = ${D}\,\text{Mbit/s}\end{aligned}\]` };
    return { q: R`On veut transmettre ${D} Mbit/s avec une modulation ${nm} (\(M = ${M}\)). Quelle rapidité de modulation faut-il, en Mbauds ?`, simple: R`\(R = D / \log_2 M\).`, a: Rb, tol: 0.001, unit: 'Mbauds', ph: 'ex : 5',
      sol: R`\[\begin{aligned}R &= \dfrac{D}{\log_2 M} = \dfrac{${D} \times 10^{6}}{\log_2 ${M}}\\ &= \dfrac{${D} \times 10^{6}}{${k}} = ${Rb}\,\text{Mbauds}\end{aligned}\]` };
  } });
  T.push({ id: 'filtrerc', ch: 'phys', lvl: 2, name: 'Filtre passe-bas RC et fréquence de coupure', make(r) {
    const Rk = pick(r, [1, 2.2, 4.7, 10, 22, 47]), Cn = pick(r, [10, 22, 47, 100, 220]), fc = 1 / (2 * Math.PI * Rk * 1e3 * Cn * 1e-9);
    if (r() < 0.5) return { q: R`Un filtre anti-parasites passe-bas utilise \(R = ${fm(Rk)}\,\text{k}\Omega\) et \(C = ${Cn}\,\text{nF}\). Calculer sa fréquence de coupure en Hz (à 1 % près).`, simple: R`\(f_c = \dfrac{1}{2\pi RC}\), avec \(R\) en ohms et \(C\) en farads.`, a: rnd(fc, 1), tol: rel(fc, 0.01), unit: 'Hz', ph: 'ex : 723,4',
      sol: R`\[\begin{aligned}f_c &= \dfrac{1}{2\pi RC} = \dfrac{1}{2\pi \times ${fm(Rk * 1000)} \times ${Cn} \times 10^{-9}}\\ &\approx ${fm(fc, 1)}\,\text{Hz}\end{aligned}\]` };
    const k = pick(r, [2, 3, 5, 10, 20]), f = k * fc, G = -10 * lg(1 + k * k);
    return { q: R`Un passe-bas RC d’ordre 1 a une fréquence de coupure \(f_c = ${fm(fc, 1)}\,\text{Hz}\) (gain statique 0 dB). Quel est son gain en dB à \(f = ${fm(f, 1)}\,\text{Hz}\) ?`, simple: R`\(G = -10\log\left(1 + (f/f_c)^{2}\right)\).`, a: rnd(G, 2), tol: 0.06, unit: 'dB', ph: 'ex : −14,15',
      sol: R`\[\begin{aligned}\dfrac{f}{f_c} &= ${k}\\ G &= -10\log\left(1 + ${k}^{2}\right) = -10\log(${1 + k * k}) \approx ${fm(G, 2)}\,\text{dB}\end{aligned}\]` };
  } });
  T.push({ id: 'shannon', ch: 'phys', lvl: 2, name: 'Échantillonnage et capacité de Shannon', make(r) {
    if (r() < 0.5) {
      const fm2 = pick(r, [3.4, 4, 8, 15, 20, 22.05]), fe = 2 * fm2;
      return { q: R`Un capteur produit un signal dont la plus haute fréquence utile vaut \(${fm(fm2)}\,\text{kHz}\). Quelle fréquence d’échantillonnage minimale faut-il, en kHz ?`, simple: R`Condition de Shannon : \(f_e \geq 2 f_{\max}\).`, a: rnd(fe, 3), tol: 0.001, unit: 'kHz', ph: 'ex : 16',
        sol: R`\[f_e \geq 2 f_{\max} = 2 \times ${fm(fm2)} = ${fm(fe, 2)}\,\text{kHz}\]
En pratique on prend un peu plus et on place un **filtre anti-repliement** avant le CAN.` };
    }
    const B = pick(r, [1, 5, 10, 20, 40]), snr = pick(r, [10, 15, 20, 25, 30, 35]), lin = 10 ** (snr / 10), Cc = B * Math.log2(1 + lin);
    return { q: R`Un canal a une largeur de bande \(B = ${B}\,\text{MHz}\) et un rapport signal sur bruit de \(${snr}\,\text{dB}\). Calculer sa capacité maximale en Mbit/s.`, simple: R`Convertis le S/N en rapport linéaire (\(10^{\text{dB}/10}\)), puis \(C = B\log_2(1 + S/N)\).`, a: rnd(Cc, 2), tol: rel(Cc, 0.01), unit: 'Mbit/s', ph: 'ex : 66,6',
      sol: R`\[\begin{aligned}S/N &= 10^{${snr}/10} \approx ${fm(lin, 1)}\\ C &= B\log_2(1 + S/N) = ${B} \times 10^{6} \times \log_2(${fm(1 + lin, 1)})\\ &\approx ${fm(Cc, 2)}\,\text{Mbit/s}\end{aligned}\]` };
  } });
  T.push({ id: 'quantum', ch: 'phys', lvl: 1, name: 'Conversion analogique-numérique : quantum', make(r) {
    const V = pick(r, [1.1, 2.048, 3.3, 5]), n = pick(r, [8, 10, 12, 16]), q = V / 2 ** n * 1000;
    if (r() < 0.5) return { q: R`Un CAN de \(${n}\) bits a une tension de référence \(V_{\text{réf}} = ${fm(V)}\,\text{V}\). Calculer son quantum en mV.`, simple: R`\(q = V_{\text{réf}} / 2^{n}\).`, a: rnd(q, 4), tol: rel(q, 0.01), unit: 'mV', ph: 'ex : 0,806',
      sol: R`\[\begin{aligned}q &= \dfrac{V_{\text{réf}}}{2^{n}} = \dfrac{${fm(V)}}{2^{${n}}} = \dfrac{${fm(V)}}{${2 ** n}}\\ &\approx ${fm(q / 1000, 7)}\,\text{V} \approx ${fm(q, 4)}\,\text{mV}\end{aligned}\]` };
    let U, N, k = 0; do { U = rnd(V * (0.05 + 0.9 * r()), 4); N = Math.floor(U / (q / 1000)); } while (Math.abs(U / (q / 1000) - N - 0.5) > 0.4 && ++k < 60);
    return { q: R`Un CAN de \(${n}\) bits (\(V_{\text{réf}} = ${fm(V)}\,\text{V}\)) mesure \(U = ${fm(U, 4)}\,\text{V}\). Quelle valeur numérique \(N\) délivre-t-il (partie entière) ?`, simple: R`\(N = \left\lfloor U/q \right\rfloor\) avec \(q = V_{\text{réf}}/2^{n}\).`, a: N, tol: 0, ph: 'ex : 1861',
      sol: R`\[\begin{aligned}q &= \dfrac{${fm(V)}}{${2 ** n}} \approx ${fm(q, 4)}\,\text{mV}\\ \dfrac{U}{q} &= \dfrac{${fm(U, 4)}}{${fm(q / 1000, 7)}} \approx ${fm(U / (q / 1000), 2)}\ \Rightarrow\ N = ${N}\end{aligned}\]` };
  } });
  T.push({ id: 'incert', ch: 'phys', lvl: 2, name: 'Incertitude-type d’une série de mesures', make(r) {
    const base = pick(r, [3.3, 5, 12, 23.5, 48]), n = 5, unit = base > 20 ? '°C' : 'V';
    const X = Array.from({ length: n }, () => rnd(base + (ri(r, -4, 4)) / 100, 2));
    const m = X.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(X.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), u = s / Math.sqrt(n);
    if (s < 1e-6) X[0] = rnd(X[0] + 0.02, 2);
    const m2 = X.reduce((a, b) => a + b, 0) / n, s2 = Math.sqrt(X.reduce((a, b) => a + (b - m2) ** 2, 0) / (n - 1)), u2 = s2 / Math.sqrt(n);
    return { q: R`On mesure ${n} fois la même grandeur sur un équipement réseau : ${X.map((x) => ft(x, 2)).join(' ; ')} (${unit}). Calculer l’incertitude-type sur la moyenne \(u = s/\sqrt{n}\) (\(s\) : écart-type expérimental, avec \(n - 1\)), arrondie au millième.`, simple: R`Moyenne, puis \(s = \sqrt{\dfrac{\sum (x_i - m)^{2}}{n - 1}}\), puis \(u = s/\sqrt{n}\).`, a: rnd(u2, 3), tol: 0.0015, unit: unit, ph: 'ex : 0,012',
      sol: R`\[\begin{aligned}m &= \dfrac{${X.map((x) => fm(x, 2)).join(' + ')}}{${n}} = ${fm(m2, 4)}\\ s &= \sqrt{\dfrac{\sum (x_i - m)^{2}}{${n - 1}}} \approx ${fm(s2, 4)}\\ u &= \dfrac{s}{\sqrt{${n}}} \approx ${fm(u2, 4)}\,\text{${unit === '°C' ? '°C' : 'V'}}\end{aligned}\]
Résultat : \(${fm(m2, 3)} \pm ${fm(u2, 3)}\) ${unit}.` };
  } });
  // graine reproductible → générateur pseudo-aléatoire dans [0 ; 1[
  function rng(seed) { let s = seed >>> 0 || 1; return function () { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // lecture d'une réponse numérique : virgule ou point, espaces, signe −, fraction a/b
  function value(s) { s = String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.'); if (/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return parseFloat(s); const m = s.match(/^(-?\d+)\/(\d+)$/); if (m && +m[2]) return +m[1] / +m[2]; return null; }
  const norm = (s) => String(s).trim().replace(/\s+/g, '').replace(/[−–]/g, '-').toLowerCase();
  // la réponse de l'élève est-elle juste ? (tolérance pour les nombres, variantes pour le texte)
  function check(o, ans) { if (typeof o.a === 'number') { const v = value(ans); return v != null && Math.abs(v - o.a) <= (o.tol != null ? o.tol : 1e-9) + 1e-9; } const x = norm(ans); return x === norm(o.a) || (o.alt || []).some((y) => x === norm(y)); }
  REV.gen = { types: T, chapters: [['num', 'Numération et logique'], ['suites', 'Suites'], ['fonc', 'Fonctions exp et ln'], ['deriv', 'Dérivation'], ['integ', 'Intégrales'], ['cplx', 'Nombres complexes'], ['proba', 'Probabilités et statistiques'], ['mat', 'Matrices'], ['phys', 'Physique de l’E4']], tools: { ri, pick, ft, fm, rng, value, check } };
})();
