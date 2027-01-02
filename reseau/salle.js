/* Le réseau : la salle, construite à partir du plan. Tout est modelé ici, en code.
   De loin, une baie tient en quelques faces. Le détail (poignées, montants arrondis, textes) n'existe que pour la zone où l'on entre. */
import { plan, rang, L, D, H, PAS, MARCHE, GR, LOIN, ECART, BAS, HAUT } from './plan.js';
import * as G from './lumiere.js';
const TAU = Math.PI * 2, RC = 2.7, YC0 = 0.9, YC1 = 8.6, NL = 17;

export function salle(T, secteurs, o) {
  const P = plan(secteurs), F = P.F, NB = P.baies.length, scene = new T.Scene(), R1 = (k) => F[k] + D + 0.05, v = (a, r, y) => new T.Vector3(Math.sin(a) * r, y, -Math.cos(a) * r), lin = (h) => new T.Color(h); // hexadécimal → linéaire
  const val = (x) => ({ value: x }), V3 = (x, y, z) => val(new T.Vector3(x, y, z));
  const U = { uCarte: val(null), uAng: val(null), uEtat: val(null), uAffiche: val(null), uTitres: val(null), uF0: val(F[0]), uT: val(0), uDens: val(0.007), uSel: val(0), uZi: val(-9), uExp: val(1), uTourne: val(0), uVeille: val(0), uAube: val(0), uFoyer: val(0), uVise: val(-1), uFil: val(1), uMini: val(18), uHaut: val(900), uLettres: val(1),
    uCoul: val([lin('#000'), lin('#ff5a36'), lin('#0fe0b4')].map((c) => new T.Vector3(c.r, c.g, c.b))), uCoeur: V3(1.0, 0.27, 0.085), uAmb: V3(0.022, 0.085, 0.075), uBrume: V3(0.004, 0.040, 0.034), uLampes: val(0.7), uVoute: val(0), uOeil: V3(0, 0, 0), uZone: val(new T.Vector2(0, 0.1)) };
  const mat = (vs, fs, x = {}, u = U) => new T.ShaderMaterial({ glslVersion: T.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: u, ...x }), voileAlpha = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor };
  const metal = mat(G.SOMMET, G.METAL, { side: T.DoubleSide }), metalI = mat(G.SOMMET_I, G.METAL), serveurM = mat(G.SOMMET_I, G.SERVEUR), solM = mat(G.SOMMET, G.SOL), coeurM = mat(G.SOMMET, G.COEUR), grilleM = mat(G.SOMMET_I, G.GRILLE), enseigneM = mat(G.ENSEIGNE_V, G.ENSEIGNE_F, { ...voileAlpha, depthTest: false }), solTxtM = mat(G.SOLTXT_V, G.SOLTXT_F, { ...voileAlpha, side: T.DoubleSide }), fibreM = mat(G.SOMMET, G.FIBRE), haloM = mat(G.SOMMET, G.HALO, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor });

  /* ---------- fusion de formes : une seule géométrie par matière ---------- */
  class Lot {
    constructor() { this.g = []; }
    forme(g, c, rug, em, m) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); if (m) g.applyMatrix4(m); const n = g.attributes.position.count, C = new Float32Array(n * 3), M = new Float32Array(n * 2), q = lin(c); for (let i = 0; i < n; i++) { C[i * 3] = q.r; C[i * 3 + 1] = q.g; C[i * 3 + 2] = q.b; M[i * 2] = rug; M[i * 2 + 1] = em; } g.setAttribute('couleur', new T.BufferAttribute(C, 3)); g.setAttribute('mat', new T.BufferAttribute(M, 2)); this.g.push(g); return g; }
    boite(w, h, d, c, x, y, z, { rug = 0.45, em = 0, r = 0, m } = {}) { const g = r ? new T.RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d); g.translate(x, y, z); return this.forme(g, c, rug, em, m); }
    fin() { return T.mergeGeometries(this.g); }
  }
  const pose = (a, r, y) => new T.Matrix4().makeRotationY(-a).setPosition(v(a, r, y)); // repère d'une baie : x à droite, z vers le cœur
  // surface de révolution : bande entre deux profils
  function bande(r0, y0, r1, y1, n, a0 = 0, a1 = TAU) { const p = [], N = []; const nx = -(y1 - y0), ny = r1 - r0, l = Math.hypot(nx, ny) || 1; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, b = a0 + (a1 - a0) * (i + 1) / n, q = [v(a, r0, y0), v(b, r0, y0), v(b, r1, y1), v(a, r0, y0), v(b, r1, y1), v(a, r1, y1)], an = [a, b, b, a, b, a]; q.forEach((w, j) => { p.push(w.x, w.y, w.z); N.push(Math.sin(an[j]) * nx / l, ny / l, -Math.cos(an[j]) * nx / l); }); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); return g; }
  const mesh = (g, m, ordre = 0) => { const x = new T.Mesh(g, m); x.frustumCulled = false; x.renderOrder = ordre; scene.add(x); return x; };
  // objets répétés : n places au plus, remplies par liste
  function instances(g, max, m, ordre = 0, extra = []) { const i = new T.InstancedBufferGeometry(); for (const k of Object.keys(g.attributes)) i.setAttribute(k, g.attributes[k]); if (g.index) i.setIndex(g.index); const att = {}; for (const [n, t] of [['iPos', 4], ['iInfo', 4], ...extra]) { att[n] = new T.InstancedBufferAttribute(new Float32Array(max * t), t); i.setAttribute(n, att[n]); } const x = mesh(i, m, ordre);
    x.remplir = (L0) => { L0.forEach((e, k) => { for (const n in e) att[n].array.set(e[n], k * att[n].itemSize); }); for (const n in att) att[n].needsUpdate = true; i.instanceCount = L0.length; x.visible = L0.length > 0; return x; }; x.att = att; return x; }
  const ACIER = '#2a3635', NOIR = '#141b1b', SOMBRE = '#0c1111', CLAIR = '#4a5b59', TEAL = '#1fb79b', index = new Map(P.zones.map((z, i) => [z.id, i]));

  /* ---------- sols, contremarches, traits de lumière des gradins ---------- */
  { const s = new Lot(), m = new Lot(); s.forme(bande(0.01, 0, R1(0), 0, 120), '#101818', 0.3, 0);
    for (let k = 1; k < GR + LOIN; k++) s.forme(bande(R1(k - 1), k * MARCHE, R1(k), k * MARCHE, 160), '#101818', 0.3, 0);
    for (let k = 0; k < GR + LOIN - 1; k++) { m.forme(bande(R1(k), k * MARCHE, R1(k), (k + 1) * MARCHE, 160), NOIR, 0.5, 0); const f = k < GR ? 1.5 : 0.35; m.forme(bande(R1(k) - 0.004, (k + 1) * MARCHE - 0.045, R1(k) - 0.004, (k + 1) * MARCHE - 0.015, 200), TEAL, 0.4, f); }
    // une ligne au sol entre deux épreuves
    P.secteurs.forEach((s0, i) => { const n = P.secteurs[(i + 1) % P.secteurs.length], a = (s0.a1 + n.a0 + (i + 1 === P.secteurs.length ? TAU : 0)) / 2; m.boite(0.035, 0.012, F[0] - 5.2, TEAL, 0, 0.008, -(F[0] + 5.0) / 2, { em: 0.9, m: pose(a, 0, 0) }); });
    mesh(s.fin(), solM); mesh(m.fin(), metal); }

  /* ---------- une baie : de loin et de près ---------- */
  const carcasse = (ferme, fin) => { const b = new Lot(), w = ECART - 0.03, z = D / 2, r = (x) => (fin ? x : 0);
    b.boite(w, H - 0.06, D - 0.1, NOIR, 0, H / 2 + 0.03, -0.045, { rug: 0.5 });
    if (fin) { for (const x of [-1, 1]) for (const [y, h] of [[0.62, 1.02], [1.7, 1.02]]) b.boite(0.012, h, D - 0.26, ACIER, x * (w / 2 + 0.002), y, -0.05, { rug: 0.4, r: 0.005 }); for (const x of [-1, 1]) for (let i = 0; i < 6; i++) b.boite(0.006, 0.014, D - 0.44, SOMBRE, x * (w / 2 + 0.01), 1.92 + i * 0.045, -0.05); }
    for (const x of [-w / 2 + 0.034, w / 2 - 0.034]) b.boite(0.068, H, 0.11, ACIER, x, H / 2, z - 0.055, { rug: 0.34, r: r(0.012) });
    b.boite(w, 0.05, D, ACIER, 0, H - 0.025, 0, { rug: 0.4, r: r(0.012) });
    if (!ferme) b.boite(w - 0.12, 0.48, 0.05, SOMBRE, 0, H - 0.29, z - 0.05, { rug: 0.3 }); b.boite(w - 0.12, 0.10, 0.04, SOMBRE, 0, 0.07, z - 0.05);
    b.boite(w - 0.2, 0.008, 0.012, TEAL, 0, 0.028, z - 0.022, { em: ferme ? 0.12 : 0.55 });
    if (ferme) { b.boite(w - 0.14, H - 0.36, 0.03, '#111918', 0, H / 2 - 0.02, z - 0.04, { rug: 0.3 }); for (const i of [-3, -1, 1, 3]) b.boite(0.014, H - 0.46, 0.016, '#1d2827', i * 0.14, H / 2 - 0.02, z - 0.022, { rug: 0.35 }); b.boite(w - 0.34, 0.010, 0.012, TEAL, 0, H - 0.012, z - 0.002, { em: 0.62 }); b.boite(0.05, 0.012, 0.01, TEAL, 0.42, H - 0.15, z - 0.02, { em: 1.1 }); }
    return b.fin(); };
  const posee = (b, x = 1) => [b.a, b.r + D / 2, b.y, x], plat = (g) => { const l = new Lot(); l.forme(g, '#000', 0.4, 0); return l.fin(); };
  const loinB = instances(carcasse(false, false), NB, metalI), presB = instances(carcasse(false, true), 40, metalI);
  instances(carcasse(true, false), P.service.length, metalI).remplir(P.service.map((b) => ({ iPos: posee(b), iInfo: [0, -1, 0, 0] })));
  const toits = plat(new T.PlaneGeometry(1.06, 0.8).rotateX(-Math.PI / 2).translate(0, H + 0.006, 0)), dos = plat(new T.PlaneGeometry(1.06, HAUT - BAS).rotateY(Math.PI).translate(0, (HAUT + BAS) / 2, -D / 2 - 0.006));
  instances(toits, NB, grilleM).remplir(P.baies.map((b, i) => ({ iPos: posee(b), iInfo: [i, b.z, 1, 0] }))); instances(dos, NB, grilleM).remplir(P.baies.map((b, i) => ({ iPos: posee(b), iInfo: [i, b.z, 0, 0] })));
  instances(plat(new T.PlaneGeometry(1.14, 0.84).rotateX(-Math.PI / 2).translate(0, H + 0.006, 0)), P.service.length, grilleM).remplir(P.service.map((b, i) => ({ iPos: posee(b), iInfo: [i * 1.7 % 6, -1, 2, b.k < GR ? 1.5 : 1.5 * Math.exp(-(b.k - GR) * 0.35)] })));

  /* ---------- les serveurs : un par exercice, et des obturateurs pour les places libres ---------- */
  const serv = []; P.baies.forEach((b, i) => { const r = rang(b.ex.length); b.rang = r; for (let j = -r.debut; j < r.M - r.debut; j++) serv.push({ b, i, j: j >= 0 && j < b.ex.length ? j : -1, y: b.y + r.y(j), h: r.h * 0.93 }); });
  const facade = (plein, fin) => { const s = new Lot(), g = fin ? new T.RoundedBoxGeometry(1.1, 1, 0.07, 2, 0.012) : new T.BoxGeometry(1.1, 1, 0.07), q = s.forme(g, plein ? '#26312f' : '#131a1a', 0.35, 0), n = q.attributes.normal, M = q.attributes.mat; if (plein) for (let i = 0; i < n.count; i++) if (n.getZ(i) > 0.9) M.setX(i, 2); if (!fin) return s.fin();
    if (plein) for (const x of [-0.508, 0.508]) { s.boite(0.016, 0.56, 0.014, CLAIR, x, 0, 0.066, { rug: 0.28 }); for (const y of [-0.25, 0.25]) s.boite(0.014, 0.05, 0.034, CLAIR, x, y, 0.05, { rug: 0.3 }); }
    else for (let i = -3; i <= 3; i++) s.boite(0.9, 0.035, 0.01, '#0b1010', 0, i * 0.12, 0.034); return s.fin(); };
  const inst = (s, x = 1) => ({ iPos: [s.b.a, s.b.r + 0.085, s.y, s.h * x], iInfo: [s.j < 0 ? 0 : s.i * 32 + s.j + 1, s.b.z, Math.abs(Math.sin(s.i * 12.9 + (s.j + 2) * 78.2) * 43758.5) % 1, s.h] });
  const vrais = serv.filter((s) => s.j >= 0), faux = serv.filter((s) => s.j < 0), loinV = instances(facade(true, false), vrais.length, serveurM), loinF = instances(facade(false, false), faux.length, metalI), presV = instances(facade(true, true), 220, serveurM), presF = instances(facade(false, true), 220, metalI);

  /* ---------- textes : dessinés à la demande, dans une planche ---------- */
  // un dessin en noir et blanc n'a besoin que d'un octet par point : quatre fois moins de mémoire
  function gris(c) { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, q = new Uint8Array(c.width * c.height); for (let i = 0; i < q.length; i++) q[i] = d[i * 4]; const t = new T.DataTexture(q, c.width, c.height, T.RedFormat, T.UnsignedByteType); t.unpackAlignment = 1; t.generateMipmaps = true; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; }
  const planche = (w, h) => { const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = w; c.height = h; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textBaseline = 'middle'; return [c, x]; };
  // le plus grand corps qui tienne dans la case, sans couper un mot
  function ecrire(x, txt, X, Y, W, Hh, { lignes = 3, max = 90, min = 12, centre = false, inter = 1.06 } = {}) {
    const mots = String(txt).replace(/\u202f|\u00a0/g, ' ').split(' '); let z = max, Q;
    for (; z >= min; z -= 1) { x.font = '600 ' + z + 'px ' + o.police; Q = ['']; let ok = true; for (const m of mots) { if (x.measureText(m).width > W) { ok = false; break; } const t = Q[Q.length - 1] ? Q[Q.length - 1] + ' ' + m : m; if (x.measureText(t).width <= W) Q[Q.length - 1] = t; else Q.push(m); } if (ok && Q.length <= lignes && Q.length * z * inter <= Hh) break; }
    if (Q.length > lignes) { Q = Q.slice(0, lignes); Q[lignes - 1] += '…'; }
    x.textAlign = centre ? 'center' : 'left'; Q.forEach((l, i) => x.fillText(l, centre ? X + W / 2 : X, Y + Hh / 2 + (i - (Q.length - 1) / 2) * z * inter + z * 0.04)); return { z, large: Math.max(...Q.map((l) => x.measureText(l).width)), n: Q.length }; }
  const quad = () => new T.PlaneGeometry(1, 1), texteM = (verre) => { const u = { ...U, uPlanche: val(null), uVoir: val(0), uVerre: val(verre) }; return mat(G.TEXTE_V, G.TEXTE_F, voileAlpha, u); };
  const titreM = texteM(0.86), nomM = texteM(1), titres = instances(quad(), 40, titreM, 3, [['iDim', 2]]).remplir([]), noms = instances(quad(), 20, nomM, 3, [['iDim', 2]]).remplir([]);
  let zoneTitres = -1, baieNoms = -1;
  function poserTitres(zi) { if (zoneTitres === zi) return; zoneTitres = zi; const Z = P.zones[zi], co = 4, li = Math.ceil(Z.baies.length / co), W = 640, h = 256, [c, x] = planche(W * co, h * li);
    titres.remplir(Z.baies.map((bi, i) => { const b = P.baies[bi]; ecrire(x, b.court, (i % co) * W + 14, Math.floor(i / co) * h + 8, W - 28, h - 16, { lignes: 3, max: 104 }); return { iPos: [b.a, b.r + 0.018, b.y + H - 0.285, 0], iInfo: [(i % co) / co, Math.floor(i / co) / li, 1 / co, 1 / li], iDim: [1.10, 0.44] }; }));
    if (titreM.uniforms.uPlanche.value) titreM.uniforms.uPlanche.value.dispose(); titreM.uniforms.uPlanche.value = gris(c); }
  function poserNoms(bi) { if (baieNoms === bi) return; baieNoms = bi; const b = P.baies[bi], r = b.rang, lw = 0.93, lh = r.h * 0.66, W = 1024, h = Math.round(W * lh / lw), [c, x] = planche(W, h * b.ex.length);
    noms.remplir(b.ex.map((id, j) => { ecrire(x, o.titre(id), 18, j * h + 7, W - 36, h - 14, { lignes: 2, max: 84, inter: 1.02 }); return { iPos: [b.a, b.r + 0.046, b.y + r.y(j) + r.h * 0.085, 0], iInfo: [0, j / b.ex.length, 1, 1 / b.ex.length], iDim: [lw, lh] }; }));
    if (nomM.uniforms.uPlanche.value) nomM.uniforms.uPlanche.value.dispose(); nomM.uniforms.uPlanche.value = gris(c); }
  // le détail suit la zone où l'on est ; ailleurs, les baies légères
  let zoneFine = -2; function detail(zi) { if (zoneFine === zi) return; zoneFine = zi; loinB.remplir(P.baies.map((b, i) => ({ iPos: posee(b, b.z === zi ? 0 : 1), iInfo: [i + 1, b.z, 0, 0] }))); loinV.remplir(vrais.map((s) => inst(s, s.b.z === zi ? 0 : 1))); loinF.remplir(faux.map((s) => inst(s, s.b.z === zi ? 0 : 1)));
    presB.remplir(zi < 0 ? [] : P.zones[zi].baies.map((i) => ({ iPos: posee(P.baies[i]), iInfo: [i + 1, zi, 0, 0] }))); presV.remplir(vrais.filter((s) => s.b.z === zi).map((s) => inst(s))); presF.remplir(faux.filter((s) => s.b.z === zi).map((s) => inst(s))); if (zi >= 0) poserTitres(zi); }
  detail(-1);

  /* ---------- escaliers entre les zones, chemins de câbles ---------- */
{ const m = new Lot(); for (const p of P.passages) { const M = pose(p.a, F[p.k], p.k * MARCHE); for (let i = 0; i < 7; i++) { const y = (i + 1) * MARCHE / 8, z = -0.015 - i * 0.15; m.boite(0.94, y, 0.15, '#1a2423', 0, y / 2, z, { rug: 0.45, m: M }); m.boite(0.84, 0.014, 0.024, TEAL, 0, y - 0.003, z + 0.066, { em: 0.6, m: M }); }
      for (const x of [-0.5, 0.5]) { const g = new T.CylinderGeometry(0.017, 0.017, 1.704, 5); g.rotateX(-Math.atan2(1.04, MARCHE)); g.translate(x, 0.95 + MARCHE / 2, -0.5); m.forme(g, CLAIR, 0.25, 0, M); for (const [z, h] of [[0.02, 0], [-1.02, MARCHE]]) m.boite(0.026, 0.96, 0.026, CLAIR, x, h + 0.48, z, { rug: 0.3, m: M }); } }
    for (let k = GR - 1; k < GR + 1; k++) { const y = k * MARCHE + H + 1.0, r = F[k] + D / 2; for (const q of [-0.2, 0.2]) { m.forme(bande(r + q, y - 0.03, r + q, y + 0.05, 140), ACIER, 0.35, 0); } const n = Math.round(TAU * r / 1.1); for (let i = 0; i < n; i++) m.boite(0.035, 0.02, 0.4, ACIER, 0, y - 0.02, 0, { m: pose(i / n * TAU, r, 0) });
      for (const [q, e, h, c] of [[-0.13, 0.035, 0.02, '#16302c'], [-0.06, 0.028, 0.015, '#1c2625'], [0.0, 0.04, 0.03, '#122321'], [0.08, 0.03, 0.018, '#1f2b2a'], [0.14, 0.024, 0.012, '#183833']]) { const pts = []; for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU; pts.push(v(a, r + q + Math.sin(a * 23 + q * 40) * 0.02, y + h + Math.sin(a * 31 + q * 9) * 0.01)); } m.forme(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 200, e, 4, true), c, 0.55, 0); } }
    mesh(m.fin(), metal); }

  /* ---------- enseignes des zones, et noms des épreuves au sol ---------- */
  let enseignes, largeurs;
  { const W = 1024, h = 256, textes = P.zones.map((z) => z.nom).concat(P.secteurs.map((s) => s.court)), li = Math.ceil(textes.length / 2), [c, x] = planche(W * 2, h * li), Q = textes.map((t, i) => ecrire(x, t, (i % 2) * W + 20, Math.floor(i / 2) * h + 6, W - 40, h - 12, { lignes: i < P.zones.length && t.length > 12 ? 2 : 1, max: i < P.zones.length ? 112 : 210, centre: true, inter: 1.0 })); U.uTitres.value = gris(c);
    const uv = (i) => [(i % 2) / 2, Math.floor(i / 2) / li, 0.5, 1 / li];
    enseignes = instances(quad(), P.zones.length, enseigneM, 4, [['iDim', 4]]).remplir(P.zones.map((z, i) => ({ iPos: [(z.a0 + z.a1) / 2, F[z.kmax] + 0.1, z.kmax * MARCHE + H + 0.18, i], iInfo: uv(i), iDim: [W / Q[i].z, h / Q[i].z, 0, 0] })));
    largeurs = P.zones.map((z, i) => [Q[i].large / Q[i].z, Q[i].n]);
    // l'E4 occupe la moitié de la salle : son nom revient trois fois
    const n = P.zones.length, L0 = []; P.secteurs.forEach((s, i) => { const k = s.a1 - s.a0 > 2 ? [0.17, 0.5, 0.83] : [0.5]; for (const q of k) L0.push({ iPos: [s.a0 + (s.a1 - s.a0) * q, 7.1, 0, 1], iInfo: uv(n + i), iDim: [7.2, 1.8], l: Q[n + i].large / W * 7.2 }); });
    // deux noms voisins ne se touchent pas : ils rapetissent ensemble si la place manque
    const ech = L0.map((a, i) => Math.min(1, ...[L0.length - 1, 1].map((d) => { const b = L0[(i + d) % L0.length]; return 2 * 7.1 * Math.abs(Math.sin((a.iPos[0] - b.iPos[0]) / 2)) * 0.84 / ((a.l + b.l) / 2); }))); L0.forEach((a, i) => { a.iDim = a.iDim.map((x) => x * ech[i]); delete a.l; }); instances(quad(), 12, solTxtM, 2, [['iDim', 2]]).remplir(L0);
    // rails lumineux au-dessus des baies du haut
    const m = new Lot(); P.zones.forEach((z) => { const r = F[z.kmax] + 0.1, y0 = z.kmax * MARCHE + H + 0.06; m.forme(bande(r, y0, r, y0 + 0.028, 16, z.a0, z.a1), TEAL, 0.4, 1.0); }); mesh(m.fin(), metal); }

  const haut = [];
  /* ---------- le cœur : socle, cage de tubes, couronne ---------- */
  { const m = new Lot(), c = new T.CylinderGeometry(RC, RC, YC1 - YC0, 160, 1, true); c.translate(0, (YC0 + YC1) / 2, 0); const dessus = new T.CircleGeometry(RC, 120); dessus.rotateX(-Math.PI / 2); dessus.translate(0, YC1, 0);
    for (const [r, y, h] of [[4.3, 0, 0.16], [3.75, 0.16, 0.2], [3.2, 0.36, 0.5]]) { const q = new T.CylinderGeometry(r, r + 0.03, h, 120); q.translate(0, y + h / 2, 0); m.forme(q, '#151d1d', 0.3, 0); m.forme(bandeExt(r + 0.034, y + h - 0.035, r + 0.034, y + h - 0.012, 160), '#ff6a3c', 0.3, 1.5); }
    for (const [r, e] of [[RC + 0.07, 0.06]]) for (const y of [YC0 + 0.02, YC1]) { const q = new T.TorusGeometry(r, e, 10, 160); q.rotateX(Math.PI / 2); q.translate(0, y, 0); m.forme(q, CLAIR, 0.25, 0); }
    const gaine = new Lot(); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, q = i % 4 === 1 ? 0.018 : 0.03 + (i * 7 % 5) * 0.012, pts = [v(a, 1.9, YC1), v(a, 1.35, YC1 + 0.9), v(a + 0.2, 1.05, YC1 + 2.4), v(a + 0.4, 1.5, YC1 + 4.2), v(a + 0.5, 3.4, YC1 + 5.75)]; gaine.forme(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 28, q, 6), i % 4 === 1 ? '#ff6a3c' : i % 3 ? '#15211f' : '#20302d', 0.55, i % 4 === 1 ? 1.5 : 0); } const gm = new T.Mesh(gaine.fin(), metal); gm.frustumCulled = false; haut.push(gm);
    mesh(m.fin(), metal); const g = new Lot(); g.forme(c, '#000', 0.3, 0); g.forme(dessus, '#000', 0.3, 0); mesh(g.fin(), coeurM); }
  function bandeExt(r0, y0, r1, y1, n) { const g = bande(r0, y0, r1, y1, n), N = g.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), N.getY(i), -N.getZ(i)); return g; }
  function affiche(n, mot) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 1024; x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 1024); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; let z = 620; x.font = '600 ' + z + 'px ' + o.police; while (x.measureText(n).width > 860) { z -= 10; x.font = '600 ' + z + 'px ' + o.police; } x.fillText(n, 512, 680); x.font = '600 128px ' + o.police; x.fillText(mot, 512, 870); const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; if (U.uAffiche.value) U.uAffiche.value.dispose(); U.uAffiche.value = t; }

  /* ---------- au loin : mur courbe, piliers, et la charpente vue d'en bas ---------- */
  const voute = new T.Group(); scene.add(voute); haut.forEach((h) => voute.add(h));
  { const m = new Lot(), R = F[GR + LOIN - 1] + 7, y = (GR + LOIN - 1) * MARCHE; m.forme(bande(R1(GR + LOIN - 2), y, R, y, 120), NOIR, 0.5, 0); m.forme(bande(R, y, R, y + 9, 160), '#101716', 0.6, 0); for (let i = 0; i < 64; i++) { const M = pose(i / 64 * TAU, R - 0.5, 0); m.boite(0.9, 9, 0.9, '#1a2423', 0, y + 4.5, 0, { rug: 0.5, m: M }); m.boite(0.05, 6.5, 0.02, TEAL, 0, y + 3.6, 0.47, { em: 0.5, m: M }); } mesh(m.fin(), metal);
    const t = new Lot(), Y = 12.5, ferme = (a) => { const M = pose(a, 0, 0); for (const [h, e] of [[0, 0.16], [1.3, 0.13]]) { const g = new T.BoxGeometry(e, e, 34); g.translate(0, Y + h, -25); t.forme(g, '#1b2524', 0.45, 0, M); } for (let z = 9; z < 42; z += 1.5) { const g = new T.BoxGeometry(0.06, 1.95, 0.06); g.rotateX(Math.round(z / 1.5) % 2 ? 0.84 : -0.84); g.translate(0, Y + 0.65, -z); t.forme(g, '#1b2524', 0.45, 0, M); } }; for (let i = 0; i < 48; i++) ferme(i / 48 * TAU);
    for (const r of [8.5, 15, 21, 27, 33]) for (const h of [0, 1.3]) { const g = new T.TorusGeometry(r, 0.09, 6, 160); g.rotateX(Math.PI / 2); g.translate(0, Y + h, 0); t.forme(g, '#22302e', 0.4, 0); } for (const [r, e] of [[18, 0.34], [24, 0.42], [12, 0.26]]) { const g = new T.TorusGeometry(r, e, 10, 160); g.rotateX(Math.PI / 2); g.translate(0, Y - 0.75, 0); t.forme(g, '#1d2a28', 0.3, 0); }
    for (let i = 0; i < 120; i++) t.boite(0.3, 0.05, 0.16, '#bff5e6', 0, Y - 0.16, 0, { em: 3.2, m: pose(i / 120 * TAU, 8.5, 0) }); for (const [r, n] of [[21, 150], [33, 120]]) for (let i = 0; i < n; i++) t.boite(0.5, 0.03, 0.05, TEAL, 0, Y - 0.1, 0, { em: 0.9, m: pose(i / n * TAU, r, 0) });
    const q = new T.Mesh(t.fin(), metal); q.frustumCulled = false; voute.add(q); const pl = new Lot(); pl.forme(bande(44, 14.4, 0.01, 14.4, 100), '#0a100f', 0.8, 0); const w = new T.Mesh(pl.fin(), metal); w.frustumCulled = false; voute.add(w); }

  /* ---------- états lus partout (voyants, toits, reflets), et carte de lumière ---------- */
  const E = new Float32Array(NB * NL * 4), texE = new T.DataTexture(E, NB, NL, T.RGBAFormat, T.FloatType); U.uEtat.value = texE;
  { const W = 4096, A = new Uint8Array(W * GR * 4); P.baies.forEach((b, i) => { const d = L / 2 / b.r, a = ((b.a - d) % TAU + TAU) % TAU / TAU * W, n = d * 2 / TAU * W; for (let q = 0; q <= n; q++) A[((Math.floor(a + q) % W) + b.k * W) * 4] = i + 1; }); const t = new T.DataTexture(A, W, GR, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.wrapS = T.RepeatWrapping; t.needsUpdate = true; U.uAng.value = t;
    P.baies.forEach((b, i) => E.set([b.a, b.rang.M, b.rang.debut, b.ex.length], i * 4)); }
  const LARGE = [0, 0.42, 1]; // barre courte : à revoir ; barre entière : réussi
  function voyant(i, j, e, eclat = 1, large = LARGE[e], jour) { const k = ((j + 1) * NB + i) * 4; E[k] = e; E[k + 1] = eclat; E[k + 2] = large; if (jour !== undefined) E[k + 3] = jour; texE.needsUpdate = true; }
  // tous les voyants d'un coup : etat(id) = 0, 1 ou 2 ; jour = identifiants du fil du jour
  function etats(etat, jour) { let n = 0; P.baies.forEach((b, i) => b.ex.forEach((id, j) => { const e = etat(id); if (e) n++; voyant(i, j, e, 1, LARGE[e], jour.has(id) ? 1 : 0); })); U.uVeille.value = Math.max(0, 1 - n / 160); eclairer(); return n; }
  const Nc = 512, carte = new Float32Array(Nc * Nc * 3), demi = new Uint16Array(Nc * Nc * 4); let texC = null;
  function eclairer() { carte.fill(0); const C = U.uCoul.value, m = 80 / Nc, f = 0.115;
    P.baies.forEach((b, q0) => { let r = 0, g = 0, bl = 0; for (let j = 0; j < b.ex.length; j++) { const e = E[((j + 1) * NB + q0) * 4], c = C[e], k = e === 1 ? 0.6 : 1; r += c.x * k; g += c.y * k; bl += c.z * k; } if (r + g + bl < 0.01) return; const s = Math.sin(b.a), q = Math.cos(b.a), cx = s * (b.r - 0.5), cz = -q * (b.r - 0.5), i0 = Math.round(cx / m + Nc / 2), j0 = Math.round(cz / m + Nc / 2), n = Math.ceil(3.4 / m);
      for (let j = j0 - n; j <= j0 + n; j++) for (let i = i0 - n; i <= i0 + n; i++) { const x = (i + 0.5 - Nc / 2) * m, z = (j + 0.5 - Nc / 2) * m, rr = Math.hypot(x, z); const t = (x * q + z * s); let p = b.r - (x * s - z * q), af = 1; if (rr > b.r + 0.12) { p = -p - D; af = 0.28; if (p < -0.1) continue; p = Math.max(0, p); } const w = Math.exp(-t * t / (2 * (0.5 + p * 0.28) ** 2)) * Math.exp(-p / 1.15) * f * af; if (w < 0.0008) continue; const k = (j * Nc + i) * 3; carte[k] += r * w; carte[k + 1] += g * w; carte[k + 2] += bl * w; } });
    const H5 = T.DataUtils.toHalfFloat; for (let i = 0; i < Nc * Nc; i++) { const a = carte[i * 3], b = carte[i * 3 + 1], c = carte[i * 3 + 2]; demi[i * 4] = a ? H5(a) : 0; demi[i * 4 + 1] = b ? H5(b) : 0; demi[i * 4 + 2] = c ? H5(c) : 0; demi[i * 4 + 3] = 15360; }
    if (!texC) { texC = new T.DataTexture(demi, Nc, Nc, T.RGBAFormat, T.HalfFloatType); texC.magFilter = T.LinearFilter; texC.minFilter = T.LinearMipmapLinearFilter; texC.generateMipmaps = true; U.uCarte.value = texC; } texC.needsUpdate = true; }

  /* ---------- le fil : une fibre de lumière, du cœur aux exercices du jour ---------- */
  let fils = []; function tendre(cibles) { fils.forEach((f) => { scene.remove(f); f.geometry.dispose(); }); fils = [];
    cibles.forEach((c, n0) => { const b = P.baies[c.baie], r = b.rang, pas = P.passages.filter((p) => p.k === b.k).map((p) => p.a).sort((x, y) => Math.abs(x - b.a) - Math.abs(y - b.a))[0], pts = [], e = 0.03, q = ((n0 % 3) - 1) * 0.11, Q = (r0, y0) => v(pas + q / r0, r0, y0); pts.push(Q(4.36, e), Q(F[0] - 0.9, e));
      for (let k = 0; k < b.k; k++) pts.push(Q(F[k] - 0.2, k * MARCHE + e), Q(F[k] + 0.84, (k + 1) * MARCHE + e), Q(F[k] + 1.4, (k + 1) * MARCHE + e));
      // la prise est toujours à gauche du serveur ; le long de la baie, la fibre descend jusqu'au dernier exercice du jour
      const rr = F[b.k] - 0.13 - q * 0.55, bord = b.a - 0.585 / b.r, Y = c.ex.map((j) => b.y + r.y(j)), y = Math.max(...Y), fin = b.a - 0.50 / b.r; pts.push(Q(rr, b.y + e)); const n = Math.max(2, Math.round(Math.abs(bord - pas) * rr / 0.9)); for (let i = 1; i <= n; i++) pts.push(v(pas + q / rr + (bord - pas - q / rr) * i / n, rr, b.y + e));
      pts.push(v(bord, rr, b.y + 0.05), v(bord, b.r - 0.05, b.y + 0.10), v(bord, b.r - 0.05, y), v(fin, b.r - 0.035, y));
      const courbe = new T.CurvePath(); let d = pts[0]; for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], av = p.clone().sub(d), ap = pts[i + 1].clone().sub(p), ray = Math.min(0.30, av.length() * 0.5, ap.length() * 0.5); if (ray < 0.004) continue; const a = p.clone().sub(av.normalize().multiplyScalar(ray)), z = p.clone().add(ap.normalize().multiplyScalar(ray)); courbe.add(new T.LineCurve3(d, a)); courbe.add(new T.QuadraticBezierCurve3(a, p, z)); d = z; } courbe.add(new T.LineCurve3(d, pts[pts.length - 1]));
      const ep = c.e || 0.02, N1 = 420, g1 = new T.TubeGeometry(courbe, N1, ep, 5), l = new Lot(), g = l.forme(g1, '#000', 0.3, 0), C = g.attributes.couleur; for (let i = 0; i < C.count; i++) C.setXYZ(i, Math.min(1, (Math.floor(i / 30) + 0.5) / N1), 0, 0);
      for (const y1 of Y) { const t = new T.TorusGeometry(0.030, 0.009, 6, 16); t.applyMatrix4(pose(fin, b.r - 0.045, y1)); const f = l.forme(t, '#000', 0.3, 0).attributes.couleur; for (let i = 0; i < f.count; i++) f.setXYZ(i, 0.995, 0, 0); if (y1 < y) { const k = new T.BoxGeometry(0.085 + ep, ep * 1.6, ep * 1.6); k.applyMatrix4(pose((bord + fin) / 2, b.r - 0.045, y1)); const h = l.forme(k, '#000', 0.3, 0).attributes.couleur; for (let i = 0; i < h.count; i++) h.setXYZ(i, 0.995, 0, 0); } }
      fils.push(mesh(l.fin(), fibreM));
      const n2 = 260, h = new Lot(), A = []; let avant = null, monte = false; for (let i = 0; i <= n2; i++) { const p = courbe.getPointAt(i / n2), t = courbe.getTangentAt(i / n2), pl = new T.Vector3(t.x, 0, t.z), l1 = pl.length(), bas = l1 < 0.4 ? (monte = true, 0) : 1, w = monte ? 0 : bas * T.MathUtils.smoothstep(l1, 0.45, 0.7); if (l1 > 0.05) avant = pl.normalize(); const c1 = new T.Vector3(avant.z, 0, -avant.x), N = t.clone().cross(c1).multiplyScalar(-1); if (N.y < 0) N.negate(); p.addScaledVector(N, 0.004 - e * 0.55); A.push([p.clone().addScaledVector(c1, -0.29), p.clone().addScaledVector(c1, 0.29), w]); }
      const P3 = [], X = []; for (let i = 0; i < n2; i++) { const [a, z, w0] = A[i], [d2, e2, w1] = A[i + 1]; if (w0 + w1 < 0.02) continue; for (const [w, u, o2] of [[a, -1, w0], [z, 1, w0], [e2, 1, w1], [a, -1, w0], [e2, 1, w1], [d2, -1, w1]]) { P3.push(w.x, w.y, w.z); X.push([u, o2, i / n2]); } } const g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.BufferAttribute(new Float32Array(P3), 3)); g2.setAttribute('normal', new T.BufferAttribute(new Float32Array(P3.length).fill(0), 3)); h.forme(g2, '#000', 0, 0); X.forEach((u, i) => g2.attributes.couleur.setXYZ(i, u[0], u[1], u[2])); fils.push(mesh(g2, haloM, 5)); }); }

  function choisir(zi, f) { if (zi >= 0) { const z = P.zones[zi]; U.uZi.value = zi; U.uZone.value.set((z.part[0] + z.part[1]) / 2, (z.part[1] - z.part[0]) / 2); } U.uSel.value = f; }
  return { T, scene, P, U, outils: { Lot, pose, mesh, metal }, F, voute, affiche, etats, voyant, eclairer, enseignes, largeurs, LARGE, tendre, index, v, detail, poserTitres, poserNoms, titreM, nomM, choisir, detruire() { scene.traverse((q) => { if (q.geometry) q.geometry.dispose(); if (q.material) q.material.dispose(); }); for (const k in U) { const t = U[k].value; if (t && t.isTexture) t.dispose(); } } };
}
