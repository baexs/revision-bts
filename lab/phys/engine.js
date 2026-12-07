/* =====================================================================
   Physique appliquée — moteur de calcul (sans interface, testé sous Node)
   - générateur : sinus, carré, triangle, PWM (rapport cyclique), bruit ;
   - filtre RC passe-bas / passe-haut : réponse temporelle (simulation
     exacte du 1er ordre) et fréquentielle (gain, phase, Bode) ;
   - mesures d'oscilloscope : Vpp, Vmax, Vmin, Vmoy, Veff, f, T, rapport
     cyclique, déphasage entre deux voies ;
   - bilans de liaison : radio (espace libre, formule de Friis) et fibre optique.
   ===================================================================== */
(function (root, f) {
  if (typeof module === 'object' && module.exports) module.exports = f();
  else root.PhysEngine = f();
})(this, function () {
  'use strict';
  const TAU = 2 * Math.PI;
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /* ---------------- générateur ---------------- */
  // g : { wave: 'sine'|'square'|'triangle'|'pwm'|'noise', f (Hz), vpp (V), offset (V), duty (0…1), phase (rad) }
  function sample(g, t) {
    const A = g.vpp / 2, o = g.offset || 0, ph = ((t * g.f + (g.phase || 0) / TAU) % 1 + 1) % 1;
    switch (g.wave) {
      case 'sine': return o + A * Math.sin(TAU * ph);
      case 'square': return o + (ph < 0.5 ? A : -A);
      case 'pwm': return o + (ph < (g.duty == null ? 0.5 : g.duty) ? A : -A);
      case 'triangle': return o + A * (ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph);
      case 'noise': { const r = g._r || (g._r = rng(g.seed || 7)); return o + A * (2 * r() - 1); }
    }
    return o;
  }
  // tableau d'échantillons [t0, t0 + dur], n points
  function samples(g, t0, dur, n) { const out = new Float64Array(n); for (let i = 0; i < n; i++) out[i] = sample(g, t0 + dur * i / (n - 1)); return out; }

  /* ---------------- filtre RC ---------------- */
  // rc : { r (Ω), c (F), kind: 'lp'|'hp' }
  const fc = (rc) => 1 / (TAU * rc.r * rc.c);
  const tau = (rc) => rc.r * rc.c;
  function H(rc, f) {                              // fonction de transfert complexe → module, phase
    const x = f / fc(rc);
    if (rc.kind === 'hp') return { mod: x / Math.sqrt(1 + x * x), phase: 90 - Math.atan(x) * 180 / Math.PI };
    return { mod: 1 / Math.sqrt(1 + x * x), phase: -Math.atan(x) * 180 / Math.PI };
  }
  const gainDb = (rc, f) => 20 * Math.log10(H(rc, f).mod);
  // réponse temporelle : intégration exacte du 1er ordre entre deux échantillons (entrée supposée constante sur le pas)
  function filterSig(rc, g, t0, dur, n, settle) {
    const T = tau(rc), dt = dur / (n - 1);
    // régime établi : on simule d'abord quelques constantes de temps (ou périodes) avant la fenêtre affichée
    const pre = settle != null ? settle : Math.min(2, Math.max(8 * T, 20 / (g.f || 1)));
    const steps = Math.min(200000, Math.ceil(pre / dt));
    let vc = rc.kind === 'hp' ? 0 : (g.offset || 0), prevIn = sample(g, t0 - steps * dt);
    if (rc.kind === 'hp') vc = prevIn - 0;          // condensateur chargé à l'entrée initiale
    const a = Math.exp(-dt / T);
    for (let k = steps - 1; k >= 0; k--) { const vin = sample(g, t0 - k * dt); vc = vin + (vc - vin) * a; prevIn = vin; }
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const vin = sample(g, t0 + i * dt);
      if (i > 0) vc = vin + (vc - vin) * a;
      out[i] = rc.kind === 'hp' ? vin - vc : vc;
    }
    void prevIn;
    return out;
  }

  /* ---------------- mesures automatiques ---------------- */
  function measure(v, dur) {
    const n = v.length; let mx = -Infinity, mn = Infinity, s = 0, s2 = 0;
    for (let i = 0; i < n; i++) { const x = v[i]; if (x > mx) mx = x; if (x < mn) mn = x; s += x; s2 += x * x; }
    const mid = (mx + mn) / 2, hyst = (mx - mn) * 0.05;
    // fronts montants (avec hystérésis) pour la période
    const rise = []; let state = v[0] > mid;
    for (let i = 1; i < n; i++) {
      if (!state && v[i] > mid + hyst) { state = true; rise.push(i - 1 + (mid - v[i - 1]) / ((v[i] - v[i - 1]) || 1)); }
      else if (state && v[i] < mid - hyst) state = false;
    }
    let period = null, freq = null, duty = null, mean = s / n, rms = Math.sqrt(s2 / n);
    if (rise.length >= 2 && mx - mn > 1e-6) {
      const span = rise[rise.length - 1] - rise[0], per = span / (rise.length - 1);
      period = per * dur / (n - 1); freq = 1 / period;
      // moyenne et efficace sur un nombre entier de périodes (comme un oscilloscope)
      const a = Math.round(rise[0]), b = Math.round(rise[rise.length - 1]);
      let m = 0, q = 0, hi = 0; for (let i = a; i < b; i++) { m += v[i]; q += v[i] * v[i]; if (v[i] > mid) hi++; }
      mean = m / (b - a); rms = Math.sqrt(q / (b - a)); duty = hi / (b - a);
    }
    return { vmax: mx, vmin: mn, vpp: mx - mn, mean, rms, period, freq, duty };
  }
  // déphasage de b par rapport à a (en degrés, de -180 à 180) à partir des passages par la valeur moyenne
  function phaseShift(a, b, dur, f) {
    const cross = (v) => { const m = measure(v, dur); const mid = (m.vmax + m.vmin) / 2; for (let i = 1; i < v.length; i++) if (v[i - 1] <= mid && v[i] > mid) return (i - 1 + (mid - v[i - 1]) / ((v[i] - v[i - 1]) || 1)) * dur / (v.length - 1); return null; };
    const ta = cross(a), tb = cross(b); if (ta == null || tb == null || !f) return null;
    let d = ((tb - ta) * f * 360) % 360; if (d > 180) d -= 360; if (d < -180) d += 360;
    return { dt: tb - ta, deg: -d };                 // retard de b → déphasage négatif
  }

  /* ---------------- bilans de liaison ---------------- */
  // radio : pertes en espace libre (d en km, f en MHz) → dB
  const fspl = (dKm, fMHz) => 20 * Math.log10(dKm) + 20 * Math.log10(fMHz) + 32.44;
  function radio(p) {
    // p : { ptx dBm, gtx dBi, grx dBi, ltx dB, lrx dB, f MHz, d m, sens dBm, margin dB }
    const L = fspl(p.d / 1000, p.f);
    const prx = p.ptx + p.gtx + p.grx - (p.ltx || 0) - (p.lrx || 0) - L;
    const budget = p.ptx + p.gtx + p.grx - (p.ltx || 0) - (p.lrx || 0) - p.sens;        // pertes maximales admissibles
    const dmax = (m) => 1000 * Math.pow(10, (budget - (m || 0) - 32.44 - 20 * Math.log10(p.f)) / 20);
    return { fspl: L, prx, margin: prx - p.sens, budget, dmax: dmax(0), dmaxMargin: dmax(p.margin || 0), eirp: p.ptx + p.gtx - (p.ltx || 0) };
  }
  const FIBER = { 850: 3.0, 1310: 0.35, 1550: 0.25 };
  function optical(p) {
    // p : { ptx dBm, lambda nm, att dB/km, len km, nc connecteurs, lc dB, ns épissures, ls dB, sens dBm, margin dB }
    const att = p.att != null ? p.att : FIBER[p.lambda] || 0.35;
    const fiber = att * p.len, conn = p.nc * p.lc, spl = p.ns * p.ls, total = fiber + conn + spl;
    const prx = p.ptx - total;
    const lmax = (m) => Math.max(0, (p.ptx - p.sens - (m || 0) - conn - spl) / att);
    return { att, fiber, conn, splices: spl, total, prx, margin: prx - p.sens, lmax: lmax(0), lmaxMargin: lmax(p.margin || 0) };
  }
  const dbm2mw = (d) => Math.pow(10, d / 10), mw2dbm = (m) => 10 * Math.log10(m);

  /* ---------------- affichage des grandeurs ---------------- */
  function eng(v, unit, digits) {
    if (v == null || !isFinite(v)) return '—';
    const P = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
    const a = Math.abs(v); const p = P.find((x) => a >= x[0] * 0.9995) || P[P.length - 1];
    const x = v / p[0]; const d = digits == null ? 3 : digits;
    return (+x.toPrecision(d)).toString().replace('.', ',') + ' ' + p[1] + unit;
  }
  // suite 1-2-5 des calibres
  function seq125(lo, hi) { const out = []; for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const m of [1, 2, 5]) { const v = m * Math.pow(10, e); if (v >= lo * 0.999 && v <= hi * 1.001) out.push(+v.toPrecision(3)); } return out; }

  return { sample, samples, fc, tau, H, gainDb, filterSig, measure, phaseShift, fspl, radio, optical, FIBER, dbm2mw, mw2dbm, eng, seq125, TAU };
});
