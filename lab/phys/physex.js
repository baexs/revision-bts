/* =====================================================================
   Exercices guidés de physique (3 par outil), auto-corrigés.
   Chaque exercice : un scénario chiffré, l'outil à utiliser, des questions
   numériques (réponses calculées par le moteur, jamais écrites à la main)
   et parfois un réglage de l'outil à atteindre.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f(require('./engine.js'));
  else root.PhysEx = f(root.PhysEngine);
})(this, function (P) {
  'use strict';
  // lit « 2,5 kHz », « 2500 », « 67.7n », « -3 dB », « 1 V/div »
  function parseQty(s) {
    const t = String(s == null ? '' : s).trim().replace(',', '.').replace(/\s+/g, '');
    const m = t.match(/^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)([GMkmuµnp]?)/i);
    if (!m) return null;
    let v = parseFloat(m[1]);
    const p = m[2]; const after = t.slice(m[0].length);
    // « m » seul après un nombre : milli (sauf « min ») ; « M » : méga
    const mult = { G: 1e9, M: 1e6, k: 1e3, K: 1e3, m: 1e-3, u: 1e-6, µ: 1e-6, n: 1e-9, p: 1e-12 }[p];
    if (p && mult && !(p === 'm' && /^(in|ins)/.test(after))) v *= mult;
    return v;
  }
  const near = (a, b, q) => (q.tolAbs != null ? Math.abs(a - b) <= q.tolAbs : Math.abs(a - b) <= Math.abs(b) * (q.tol || 0.03) + 1e-12);

  const LIST = [
    /* ---------------- oscilloscope ---------------- */
    {
      id: 'osc-mesure', tool: 'oscillo', lvl: 1, title: 'Mesurer un signal inconnu',
      brief: 'Le générateur envoie un **signal inconnu** sur la voie 1. Règle le calibre (V/div), la base de temps (s/div) et le déclenchement pour bien l’afficher, puis mesure-le. Tu peux t’aider des mesures automatiques… mais vérifie-les en comptant les divisions !',
      scenario: { gen: { wave: 'sine', f: 2500, vpp: 4, offset: 1 } }, hideGen: true,
      start: { osc: { ch1: { vdiv: 5, pos: 0, ac: false }, tdiv: 0.01 } },
      qs: [
        { q: 'Tension crête à crête', unit: 'V', ans: (s) => s.gen.vpp, tol: 0.04 },
        { q: 'Valeur moyenne', unit: 'V', ans: (s) => s.gen.offset, tolAbs: 0.1 },
        { q: 'Fréquence', unit: 'Hz', ans: (s) => s.gen.f, tol: 0.03 },
      ],
      hints: ['Commence avec 1 V/div et 100 µs/div : on voit alors une période sur 4 divisions.', 'f = 1 / T : mesure la durée d’une période en divisions × la base de temps.', 'La valeur moyenne d’un sinus décalé est son décalage (offset) : c’est le milieu entre Vmax et Vmin.'],
      explain: 'Un bon réglage montre 2 à 5 périodes et occupe 4 à 8 divisions en hauteur. La tension crête à crête se lit entre le haut et le bas de la courbe ; la valeur moyenne est le milieu pour un signal symétrique ; la fréquence est l’inverse de la période.',
    },
    {
      id: 'osc-pwm', tool: 'oscillo', lvl: 2, title: 'Régler un signal PWM',
      brief: 'Règle le générateur pour produire le signal de commande d’un variateur : **PWM 1 kHz**, **rapport cyclique 25 %**, niveaux **0 V et 5 V**. Vérifie-le à l’oscilloscope, puis calcule sa **valeur moyenne**.',
      scenario: { target: { f: 1000, duty: 0.25, vmin: 0, vmax: 5 } },
      start: { gen: { wave: 'sine', f: 50, vpp: 2, offset: 0, duty: 0.5 }, osc: { ch1: { vdiv: 1, pos: 0, ac: false }, tdiv: 0.005 } },
      checks: [
        ['Forme PWM (créneau à rapport cyclique réglable)', (st) => ({ ok: st.gen.wave === 'pwm', why: 'forme actuelle : ' + st.gen.wave })],
        ['Fréquence 1 kHz', (st) => ({ ok: Math.abs(st.gen.f - 1000) <= 10, why: 'fréquence réglée : ' + P.eng(st.gen.f, 'Hz') })],
        ['Rapport cyclique 25 %', (st) => ({ ok: Math.abs(st.gen.duty - 0.25) <= 0.011, why: 'rapport cyclique : ' + Math.round(st.gen.duty * 100) + ' %' })],
        ['Niveaux 0 V et 5 V', (st) => { const lo = st.gen.offset - st.gen.vpp / 2, hi = st.gen.offset + st.gen.vpp / 2; return { ok: Math.abs(lo) <= 0.05 && Math.abs(hi - 5) <= 0.05, why: 'niveaux actuels : ' + lo.toFixed(2) + ' V et ' + hi.toFixed(2) + ' V (amplitude crête à crête 5 V, décalage 2,5 V)' }; }],
      ],
      qs: [{ q: 'Valeur moyenne du signal', unit: 'V', ans: (s) => s.target.vmax * s.target.duty, tol: 0.03 }],
      hints: ['Niveaux 0 et 5 V : amplitude crête à crête 5 V et décalage (offset) de 2,5 V.', 'Valeur moyenne d’un PWM 0/U : α × U.'],
      explain: 'La valeur moyenne d’un signal PWM vaut α × U (α = rapport cyclique) : c’est ce que « voit » un moteur ou une LED, qui filtrent les variations rapides. C’est ainsi qu’un microcontrôleur fait varier une vitesse ou une luminosité avec une sortie tout-ou-rien.',
    },
    {
      id: 'osc-calibre', tool: 'oscillo', lvl: 1, title: 'Calibres et valeur efficace',
      brief: 'Le générateur délivre un **sinus de 6 V crête à crête, 50 Hz, sans décalage**. L’écran fait **8 divisions** en hauteur et **10** en largeur.\n1. Choisis le **plus petit calibre** (V/div) qui affiche le signal en entier, et règle la voie 1 dessus.\n2. Calcule la **valeur efficace**.\n3. Avec **10 ms/div**, combien de **périodes** voit-on à l’écran ?',
      scenario: { gen: { wave: 'sine', f: 50, vpp: 6, offset: 0 } }, lockGen: true,
      start: { osc: { ch1: { vdiv: 5, pos: 0, ac: false }, tdiv: 0.01 } },
      checks: [['Voie 1 sur le plus petit calibre qui convient', (st) => ({ ok: st.osc.ch1.vdiv === 1, why: 'calibre actuel : ' + P.eng(st.osc.ch1.vdiv, 'V/div') + ' (6 V doivent tenir dans 8 divisions)' })]],
      qs: [
        { q: 'Valeur efficace', unit: 'V', ans: (s) => s.gen.vpp / 2 / Math.SQRT2, tol: 0.02 },
        { q: 'Nombre de périodes affichées à 10 ms/div', unit: '', ans: (s) => 10 * 0.01 * s.gen.f, tolAbs: 0.01 },
      ],
      hints: ['Calibres possibles : 0,5 V/div → 4 V à l’écran (trop petit) ; 1 V/div → 8 V (ça tient).', 'Veff = Vmax / √2 pour un sinus sans décalage (Vmax = 3 V).', '10 divisions × 10 ms = 100 ms ; une période dure 20 ms.'],
      explain: 'Pour un sinus sans composante continue, Veff = Vmax / √2 ≈ 0,707 × Vmax. Un calibre trop grand écrase la courbe (mesure imprécise), un calibre trop petit la coupe : on choisit le plus petit qui garde tout le signal visible.',
    },
    /* ---------------- filtre RC ---------------- */
    {
      id: 'rc-fc', tool: 'rc', lvl: 1, title: 'Fréquence de coupure d’un filtre RC',
      brief: 'Monte un filtre **passe-bas** avec **R = 1 kΩ** et **C = 100 nF**. Règle-le dans l’outil, puis calcule sa **fréquence de coupure** fc = 1 / (2πRC). Vérifie sur le diagramme de Bode : à fc, le gain vaut −3 dB.',
      scenario: { rc: { r: 1000, c: 100e-9, kind: 'lp' } },
      start: { rc: { r: 10000, c: 10e-9, kind: 'hp' } },
      checks: [['Filtre réglé : passe-bas, 1 kΩ, 100 nF', (st) => ({ ok: st.rc.kind === 'lp' && Math.abs(st.rc.r - 1000) <= 10 && Math.abs(st.rc.c - 100e-9) <= 1e-9, why: 'réglage actuel : ' + (st.rc.kind === 'lp' ? 'passe-bas' : 'passe-haut') + ', R = ' + P.eng(st.rc.r, 'Ω') + ', C = ' + P.eng(st.rc.c, 'F') })]],
      qs: [{ q: 'Fréquence de coupure fc', unit: 'Hz', ans: (s) => P.fc(s.rc), tol: 0.02 }],
      hints: ['100 nF = 100 × 10⁻⁹ F.', 'fc = 1 / (2 × π × 1000 × 100·10⁻⁹) ≈ 1,6 kHz.'],
      explain: 'La fréquence de coupure sépare la bande passante (signal transmis) de la bande atténuée. Pour un RC : fc = 1 / (2πRC) ; au-delà, le passe-bas atténue de 20 dB par décade.',
    },
    {
      id: 'rc-bode', tool: 'rc', lvl: 2, title: 'Lire un diagramme de Bode',
      brief: 'Filtre **passe-bas** avec **R = 10 kΩ** et **C = 15,9 nF** (fc ≈ 1 kHz). Avec l’outil (diagramme de Bode et générateur), relève le **gain** et le **déphasage** à **1 kHz** puis à **10 kHz**.',
      scenario: { rc: { r: 10000, c: 15.9e-9, kind: 'lp' } },
      start: { rc: { r: 10000, c: 15.9e-9, kind: 'lp' }, gen: { wave: 'sine', f: 100, vpp: 2, offset: 0 } },
      qs: [
        { q: 'Gain à 1 kHz', unit: 'dB', ans: (s) => P.gainDb(s.rc, 1000), tolAbs: 0.25 },
        { q: 'Déphasage à 1 kHz', unit: '°', ans: (s) => P.H(s.rc, 1000).phase, tolAbs: 1.5 },
        { q: 'Gain à 10 kHz', unit: 'dB', ans: (s) => P.gainDb(s.rc, 10000), tolAbs: 0.3 },
        { q: 'Déphasage à 10 kHz', unit: '°', ans: (s) => P.H(s.rc, 10000).phase, tolAbs: 1.5 },
      ],
      hints: ['À fc : G = −3 dB et φ = −45°.', 'Une décade au-dessus de fc : environ −20 dB, et la phase tend vers −90°.'],
      explain: 'G(dB) = 20 log(Vs/Ve). Pour un 1er ordre : −3 dB et −45° à fc, puis −20 dB par décade ; la phase va de 0° à −90°. Le diagramme de Bode résume tout le comportement du filtre sur une seule figure.',
    },
    {
      id: 'rc-dim', tool: 'rc', lvl: 2, title: 'Dimensionner un filtre anti-repliement',
      brief: 'Avant le CAN d’un capteur, on veut un passe-bas de **fc = 500 Hz**. La résistance est imposée : **R = 4,7 kΩ**. Calcule **C**, puis règle l’outil pour obtenir fc = 500 Hz (à 2 % près).',
      scenario: { rc: { r: 4700, kind: 'lp' }, fc: 500 },
      start: { rc: { r: 4700, c: 220e-9, kind: 'lp' } },
      checks: [['fc réglée à 500 Hz (± 2 %) avec R = 4,7 kΩ en passe-bas', (st) => { const f = P.fc(st.rc); return { ok: st.rc.kind === 'lp' && Math.abs(st.rc.r - 4700) <= 47 && Math.abs(f - 500) <= 10, why: 'fc actuelle : ' + P.eng(f, 'Hz') + ', R = ' + P.eng(st.rc.r, 'Ω') }; }]],
      qs: [{ q: 'Capacité C', unit: 'F', ans: (s) => 1 / (P.TAU * s.rc.r * s.fc), tol: 0.03 }],
      hints: ['C = 1 / (2π × R × fc).', 'Le résultat est de l’ordre de quelques dizaines de nanofarads ; tu peux répondre « 67,7 n » ou « 67.7e-9 ».'],
      explain: 'C = 1 / (2πR fc) ≈ 67,7 nF : on prendrait la valeur normalisée la plus proche (68 nF, série E12), ce qui donne fc ≈ 498 Hz.',
    },
    /* ---------------- bilans de liaison ---------------- */
    {
      id: 'liaison-wifi', tool: 'radio', lvl: 2, title: 'Bilan de liaison Wi-Fi',
      brief: 'Liaison Wi-Fi **2,4 GHz** entre deux bâtiments distants de **100 m** : puissance d’émission **20 dBm**, antennes **2 dBi** de chaque côté, pertes des câbles **1 dB** de chaque côté, sensibilité du récepteur **−82 dBm**. Entre ces valeurs dans le calculateur et réponds.',
      scenario: { radio: { ptx: 20, gtx: 2, grx: 2, ltx: 1, lrx: 1, f: 2400, d: 100, sens: -82 } },
      start: { radio: { ptx: 14, gtx: 0, grx: 0, ltx: 0, lrx: 0, f: 868, d: 1000, sens: -90, margin: 10 } },
      qs: [
        { q: 'Pertes en espace libre', unit: 'dB', ans: (s) => P.radio(s.radio).fspl, tolAbs: 0.3 },
        { q: 'Puissance reçue', unit: 'dBm', ans: (s) => P.radio(s.radio).prx, tolAbs: 0.3 },
        { q: 'Marge de la liaison', unit: 'dB', ans: (s) => P.radio(s.radio).margin, tolAbs: 0.3 },
      ],
      hints: ['FSPL (dB) = 20 log d(km) + 20 log f(MHz) + 32,44.', 'Prx = Ptx + Gtx + Grx − pertes câbles − FSPL.', 'Marge = Prx − sensibilité.'],
      explain: 'Le bilan de liaison additionne les gains et soustrait les pertes, tout en dB. Une marge d’au moins 10 à 20 dB est conseillée : murs, végétation, pluie et interférences ajoutent des pertes que l’espace libre ne compte pas.',
    },
    {
      id: 'liaison-lora', tool: 'radio', lvl: 3, title: 'Portée d’un capteur LoRa',
      brief: 'Un capteur **LoRa 868 MHz** émet à **14 dBm** avec une antenne **2,15 dBi** ; la passerelle a aussi **2,15 dBi**, sans pertes de câble. Sensibilité de la passerelle (SF12) : **−137 dBm**. On garde une **marge de 20 dB** pour les obstacles.',
      scenario: { radio: { ptx: 14, gtx: 2.15, grx: 2.15, ltx: 0, lrx: 0, f: 868, d: 1000, sens: -137, margin: 20 } },
      start: { radio: { ptx: 20, gtx: 2, grx: 2, ltx: 1, lrx: 1, f: 2400, d: 100, sens: -82, margin: 10 } },
      qs: [
        { q: 'Pertes maximales admissibles (sans marge)', unit: 'dB', ans: (s) => P.radio(s.radio).budget, tolAbs: 0.3 },
        { q: 'Portée théorique en espace libre avec 20 dB de marge', unit: 'm', ans: (s) => P.radio(s.radio).dmaxMargin, tol: 0.03 },
      ],
      hints: ['Pertes admissibles = Ptx + Gtx + Grx − sensibilité.', 'On retire la marge puis on inverse la formule de l’espace libre : 20 log d(km) = pertes − 20 log f(MHz) − 32,44.', 'Réponds en mètres ou avec un préfixe : « 160k ».'],
      explain: 'En espace libre, chaque doublement de distance coûte 6 dB. La très grande sensibilité du LoRa explique les portées de plusieurs kilomètres en ville, et de dizaines de kilomètres en vue directe.',
    },
    {
      id: 'liaison-fibre', tool: 'fiber', lvl: 2, title: 'Bilan d’une liaison fibre optique',
      brief: 'Fibre monomode à **1310 nm** (0,35 dB/km) de **12 km** ; émetteur **−3 dBm** ; récepteur **−28 dBm** de sensibilité ; **4 connecteurs** à 0,5 dB et **3 épissures** à 0,1 dB. On impose une **marge de 3 dB**.',
      scenario: { fiber: { ptx: -3, lambda: 1310, att: 0.35, len: 12, nc: 4, lc: 0.5, ns: 3, ls: 0.1, sens: -28, margin: 3 } },
      start: { fiber: { ptx: 0, lambda: 850, att: 3, len: 2, nc: 2, lc: 0.5, ns: 0, ls: 0.1, sens: -20, margin: 3 } },
      qs: [
        { q: 'Pertes totales de la liaison', unit: 'dB', ans: (s) => P.optical(s.fiber).total, tolAbs: 0.1 },
        { q: 'Marge de la liaison', unit: 'dB', ans: (s) => P.optical(s.fiber).margin, tolAbs: 0.1 },
        { q: 'Longueur maximale avec 3 dB de marge', unit: 'm', ans: (s) => P.optical(s.fiber).lmaxMargin * 1000, tol: 0.02 },
      ],
      hints: ['Pertes = 0,35 × 12 + 4 × 0,5 + 3 × 0,1.', 'Marge = (Pe − pertes) − sensibilité.', 'Longueur max : (Pe − sensibilité − marge − connecteurs − épissures) / atténuation. Réponds en mètres ou en km (« 56,3k »).'],
      explain: 'Dans une fibre, l’atténuation linéique dépend de la longueur d’onde (fenêtres 850, 1310 et 1550 nm) ; les connecteurs et épissures pèsent lourd sur les liaisons courtes. On garde toujours une marge pour le vieillissement et les réparations futures.',
    },
  ];
  function grade(ex, state, answers) {
    const res = [];
    for (const [label, fn] of (ex.checks || [])) { let r; try { r = fn(state); } catch (e) { r = { ok: false, why: e.message }; } res.push({ label, ok: r.ok, why: r.ok ? '' : r.why }); }
    ex.qs.forEach((q, i) => {
      const want = q.ans(ex.scenario), got = parseQty(answers && answers[i]);
      res.push({ label: q.q, ok: got != null && near(got, want, q), why: got == null ? 'réponse numérique attendue' + (q.unit ? ' (en ' + q.unit + ')' : '') : '' });
    });
    return { ok: res.every((r) => r.ok), res };
  }
  function model(q, ex) { const v = q.ans(ex.scenario); return q.unit === 'Hz' || q.unit === 'F' || q.unit === 'm' ? P.eng(v, q.unit, 4) : (+v.toFixed(2)).toString().replace('.', ',') + (q.unit ? ' ' + q.unit : ''); }
  // réglage de l'outil qui satisfait les vérifications (pour les tests)
  function solvedState(ex) {
    const st = JSON.parse(JSON.stringify(ex.start || {}));
    if (ex.id === 'osc-pwm') st.gen = { wave: 'pwm', f: 1000, duty: 0.25, vpp: 5, offset: 2.5 };
    if (ex.id === 'osc-calibre') st.osc.ch1.vdiv = 1;
    if (ex.id === 'rc-fc') st.rc = { r: 1000, c: 100e-9, kind: 'lp' };
    if (ex.id === 'rc-dim') st.rc = { r: 4700, c: 67.7e-9, kind: 'lp' };
    return st;
  }
  return { LIST, grade, parseQty, model, solvedState };
});
